-- CommonGround PostgreSQL Migration 0005 (Additive)
-- Analytics Aggregation RPC and Supporting Composite Indexes
-- Safe to run on existing databases; preserves all tables, records, and RLS rules.

CREATE INDEX IF NOT EXISTS idx_issues_org_resolved_at
  ON public.issues (organization_id, resolved_at)
  WHERE resolved_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_org_completed_at
  ON public.tasks (organization_id, completed_at)
  WHERE completed_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_comments_org_created
  ON public.comments (organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_initiative_members_org_joined
  ON public.initiative_members (organization_id, joined_at DESC);

CREATE INDEX IF NOT EXISTS idx_org_members_org_joined
  ON public.organization_members (organization_id, joined_at);

CREATE OR REPLACE FUNCTION public.get_organization_analytics(
  p_org_id uuid,
  p_start_date date DEFAULT NULL,
  p_end_date date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_can_view_drafts boolean;
  v_start_ts timestamptz;
  v_end_ts timestamptz;
  v_today date := current_date;
  v_total_issues integer;
  v_open_issues integer;
  v_resolved_issues integer;
  v_urgent_unresolved integer;
  v_active_tasks integer;
  v_overdue_tasks integer;
  v_completed_tasks integer;
  v_in_review_tasks integer;
  v_active_initiatives integer;
  v_active_members integer;
  v_avg_res_hours numeric;
  v_median_res_hours numeric;
  v_res_sample_count integer;
  v_heatmap jsonb;
  v_role_dist jsonb;
  v_task_deadlines jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_org_member(p_org_id) THEN
    RAISE EXCEPTION 'Access denied: active organization membership required';
  END IF;

  v_can_view_drafts := public.has_org_role(p_org_id, ARRAY['owner', 'admin', 'manager']);
  v_start_ts := CASE WHEN p_start_date IS NOT NULL THEN p_start_date::timestamptz ELSE NULL END;
  v_end_ts := CASE WHEN p_end_date IS NOT NULL THEN (p_end_date::timestamptz + interval '1 day' - interval '1 microsecond') ELSE NULL END;

  SELECT
    count(*)::integer,
    count(*) FILTER (WHERE status IN ('open', 'under_review', 'in_progress'))::integer,
    count(*) FILTER (WHERE status = 'resolved')::integer,
    count(*) FILTER (WHERE priority = 'urgent' AND status IN ('open', 'under_review', 'in_progress'))::integer
  INTO v_total_issues, v_open_issues, v_resolved_issues, v_urgent_unresolved
  FROM public.issues
  WHERE organization_id = p_org_id
    AND (v_start_ts IS NULL OR created_at >= v_start_ts)
    AND (v_end_ts IS NULL OR created_at <= v_end_ts);

  SELECT
    round((avg(extract(epoch FROM (resolved_at - created_at)) / 3600.0))::numeric, 2),
    round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM (resolved_at - created_at)) / 3600.0))::numeric, 2),
    count(*)::integer
  INTO v_avg_res_hours, v_median_res_hours, v_res_sample_count
  FROM public.issues
  WHERE organization_id = p_org_id
    AND status = 'resolved'
    AND resolved_at IS NOT NULL
    AND resolved_at >= created_at
    AND (v_start_ts IS NULL OR created_at >= v_start_ts)
    AND (v_end_ts IS NULL OR created_at <= v_end_ts);

  SELECT
    count(*) FILTER (WHERE status IN ('todo', 'in_progress', 'in_review'))::integer,
    count(*) FILTER (WHERE due_date IS NOT NULL AND due_date < v_today AND status NOT IN ('completed', 'cancelled'))::integer,
    count(*) FILTER (WHERE status = 'completed')::integer,
    count(*) FILTER (WHERE status = 'in_review')::integer
  INTO v_active_tasks, v_overdue_tasks, v_completed_tasks, v_in_review_tasks
  FROM public.tasks
  WHERE organization_id = p_org_id
    AND (v_start_ts IS NULL OR created_at >= v_start_ts)
    AND (v_end_ts IS NULL OR created_at <= v_end_ts);

  SELECT jsonb_build_object(
    'completed_on_time', count(*) FILTER (WHERE status = 'completed' AND due_date IS NOT NULL AND completed_at IS NOT NULL AND (completed_at::date <= due_date))::integer,
    'completed_late', count(*) FILTER (WHERE status = 'completed' AND due_date IS NOT NULL AND completed_at IS NOT NULL AND (completed_at::date > due_date))::integer,
    'currently_overdue', count(*) FILTER (WHERE due_date IS NOT NULL AND due_date < v_today AND status NOT IN ('completed', 'cancelled'))::integer,
    'upcoming_on_track', count(*) FILTER (WHERE due_date IS NOT NULL AND due_date >= v_today AND status NOT IN ('completed', 'cancelled'))::integer,
    'no_due_date', count(*) FILTER (WHERE due_date IS NULL AND status <> 'cancelled')::integer
  )
  INTO v_task_deadlines
  FROM public.tasks
  WHERE organization_id = p_org_id
    AND (v_start_ts IS NULL OR created_at >= v_start_ts)
    AND (v_end_ts IS NULL OR created_at <= v_end_ts);

  SELECT count(*)::integer
  INTO v_active_initiatives
  FROM public.initiatives
  WHERE organization_id = p_org_id
    AND status = 'active';

  SELECT count(*)::integer
  INTO v_active_members
  FROM public.organization_members
  WHERE organization_id = p_org_id
    AND status = 'active';

  SELECT COALESCE(jsonb_agg(jsonb_build_object('role', role, 'count', cnt) ORDER BY role), '[]'::jsonb)
  INTO v_role_dist
  FROM (
    SELECT role, count(*)::integer AS cnt
    FROM public.organization_members
    WHERE organization_id = p_org_id
      AND status = 'active'
    GROUP BY role
  ) r;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('date', day::text, 'count', total_events) ORDER BY day), '[]'::jsonb)
  INTO v_heatmap
  FROM (
    SELECT day, sum(cnt)::integer AS total_events
    FROM (
      SELECT created_at::date AS day, count(*)::integer AS cnt
      FROM public.issues
      WHERE organization_id = p_org_id
        AND created_at >= COALESCE(v_start_ts, (v_today - interval '180 days')::timestamptz)
        AND (v_end_ts IS NULL OR created_at <= v_end_ts)
      GROUP BY 1
      UNION ALL
      SELECT created_at::date AS day, count(*)::integer AS cnt
      FROM public.tasks
      WHERE organization_id = p_org_id
        AND created_at >= COALESCE(v_start_ts, (v_today - interval '180 days')::timestamptz)
        AND (v_end_ts IS NULL OR created_at <= v_end_ts)
      GROUP BY 1
      UNION ALL
      SELECT created_at::date AS day, count(*)::integer AS cnt
      FROM public.comments
      WHERE organization_id = p_org_id
        AND created_at >= COALESCE(v_start_ts, (v_today - interval '180 days')::timestamptz)
        AND (v_end_ts IS NULL OR created_at <= v_end_ts)
      GROUP BY 1
      UNION ALL
      SELECT COALESCE(published_at, created_at)::date AS day, count(*)::integer AS cnt
      FROM public.announcements
      WHERE organization_id = p_org_id
        AND (status = 'published' OR v_can_view_drafts)
        AND COALESCE(published_at, created_at) >= COALESCE(v_start_ts, (v_today - interval '180 days')::timestamptz)
        AND (v_end_ts IS NULL OR COALESCE(published_at, created_at) <= v_end_ts)
      GROUP BY 1
      UNION ALL
      SELECT joined_at::date AS day, count(*)::integer AS cnt
      FROM public.initiative_members
      WHERE organization_id = p_org_id
        AND joined_at >= COALESCE(v_start_ts, (v_today - interval '180 days')::timestamptz)
        AND (v_end_ts IS NULL OR joined_at <= v_end_ts)
      GROUP BY 1
    ) events
    GROUP BY day
  ) daily;

  RETURN jsonb_build_object(
    'kpis', jsonb_build_object(
      'total_issues', v_total_issues,
      'open_issues', v_open_issues,
      'resolved_issues', v_resolved_issues,
      'urgent_unresolved', v_urgent_unresolved,
      'active_tasks', v_active_tasks,
      'overdue_tasks', v_overdue_tasks,
      'completed_tasks', v_completed_tasks,
      'in_review_tasks', v_in_review_tasks,
      'active_initiatives', v_active_initiatives,
      'active_members', v_active_members
    ),
    'resolution', jsonb_build_object(
      'avg_hours', v_avg_res_hours,
      'median_hours', v_median_res_hours,
      'sample_count', v_res_sample_count
    ),
    'task_deadlines', v_task_deadlines,
    'role_distribution', v_role_dist,
    'activity_heatmap', v_heatmap
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_organization_analytics(uuid, date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_organization_analytics(uuid, date, date) TO authenticated;
