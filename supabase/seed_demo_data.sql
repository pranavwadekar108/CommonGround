-- ============================================================================
-- CommonGround — Optional Demo Data SQL Script
--
-- Prerequisites:
--   1. Execute supabase/commonground_complete_setup.sql first.
--   2. Create the 7 demo user accounts in Supabase Authentication -> Users
--      (with "Auto Confirm User" enabled) BEFORE running this SQL script:
--        - ananya.sharma@greenview.example
--        - neha.joshi@greenview.example
--        - rohan.patil@greenview.example
--        - aarav.mehta@community.example
--        - priya.kulkarni@community.example
--        - aditya.deshmukh@innovate.example
--        - sneha.shah@innovate.example
--      (Alternatively, run `scripts/seed.ts` locally, which provisions the
--       Auth accounts via Supabase Admin API and inserts demo data together.)
--
-- Non-destructive: Does NOT reset tables, disable RLS, or hardcode passwords.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_ananya uuid;
  v_neha   uuid;
  v_rohan  uuid;
  v_aarav  uuid;
  v_priya  uuid;
  v_aditya uuid;
  v_sneha  uuid;

  v_gv_id uuid;
  v_ic_id uuid;

  v_gv_cat_plumbing   uuid;
  v_gv_cat_electrical uuid;
  v_gv_cat_sanitation uuid;
  v_gv_cat_safety     uuid;
  v_ic_cat_av         uuid;
  v_ic_cat_events     uuid;

  v_gv_iss1 uuid;
  v_gv_iss2 uuid;
  v_gv_iss3 uuid;
  v_gv_iss4 uuid;
  v_gv_iss5 uuid;
  v_gv_iss6 uuid;
  v_ic_iss1 uuid;
  v_ic_iss2 uuid;

  v_gv_init1 uuid;
  v_ic_init1 uuid;
BEGIN
  -- 1. Resolve profile IDs created by on_auth_user_created trigger
  SELECT id INTO v_ananya FROM public.profiles WHERE lower(email) = 'ananya.sharma@greenview.example';
  SELECT id INTO v_neha   FROM public.profiles WHERE lower(email) = 'neha.joshi@greenview.example';
  SELECT id INTO v_rohan  FROM public.profiles WHERE lower(email) = 'rohan.patil@greenview.example';
  SELECT id INTO v_aarav  FROM public.profiles WHERE lower(email) = 'aarav.mehta@community.example';
  SELECT id INTO v_priya  FROM public.profiles WHERE lower(email) = 'priya.kulkarni@community.example';
  SELECT id INTO v_aditya FROM public.profiles WHERE lower(email) = 'aditya.deshmukh@innovate.example';
  SELECT id INTO v_sneha  FROM public.profiles WHERE lower(email) = 'sneha.shah@innovate.example';

  IF v_ananya IS NULL OR v_neha IS NULL OR v_rohan IS NULL OR v_aarav IS NULL
     OR v_priya IS NULL OR v_aditya IS NULL OR v_sneha IS NULL THEN
    RAISE EXCEPTION 'Missing one or more demo auth accounts in public.profiles. Create all 7 accounts in Supabase Authentication -> Users first (or run scripts/seed.ts).';
  END IF;

  -- 2. Organizations
  INSERT INTO public.organizations (name, slug, community_type, location, description, issue_seq, task_seq, created_by)
  VALUES (
    'GreenView Residency',
    'greenview-residency',
    'residential_society',
    'Kothrud, Pune, India',
    'Residential society managing building maintenance, safety, resident notices, and sustainability drives.',
    6,
    3,
    v_ananya
  )
  ON CONFLICT (slug) DO UPDATE
    SET name = EXCLUDED.name,
        location = EXCLUDED.location,
        description = EXCLUDED.description
  RETURNING id INTO v_gv_id;

  INSERT INTO public.organizations (name, slug, community_type, location, description, issue_seq, task_seq, created_by)
  VALUES (
    'Innovate College Club',
    'innovate-college-club',
    'college_club',
    'Pune Campus',
    'Student engineering collective running technical festivals, hardware workshops, and volunteer initiatives.',
    2,
    2,
    v_aditya
  )
  ON CONFLICT (slug) DO UPDATE
    SET name = EXCLUDED.name,
        location = EXCLUDED.location,
        description = EXCLUDED.description
  RETURNING id INTO v_ic_id;

  -- 3. Organization Settings
  INSERT INTO public.organization_settings (organization_id)
  VALUES (v_gv_id), (v_ic_id)
  ON CONFLICT (organization_id) DO NOTHING;

  -- 4. Multi-Tenant Memberships (Priya & Aarav belong to both organizations with different roles)
  INSERT INTO public.organization_members (organization_id, user_id, role, status, title)
  VALUES
    (v_gv_id, v_ananya, 'owner',   'active', 'Society President'),
    (v_gv_id, v_neha,   'admin',   'active', 'Operations Admin'),
    (v_gv_id, v_rohan,  'manager', 'active', 'Facility Manager'),
    (v_gv_id, v_aarav,  'member',  'active', 'Block B Resident'),
    (v_gv_id, v_priya,  'member',  'active', 'Block A Resident'),
    (v_ic_id, v_aditya, 'owner',   'active', 'Club President'),
    (v_ic_id, v_priya,  'admin',   'active', 'Club Administrator'),
    (v_ic_id, v_sneha,  'manager', 'active', 'Workshop Manager'),
    (v_ic_id, v_aarav,  'member',  'active', 'Student Volunteer')
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  -- 5. Issue Categories
  INSERT INTO public.issue_categories (organization_id, name, color)
  VALUES
    (v_gv_id, 'Plumbing & Water', '#2563EB'),
    (v_gv_id, 'Elevators & Electrical', '#D97706'),
    (v_gv_id, 'Sanitation & Grounds', '#16A34A'),
    (v_gv_id, 'Safety & Security', '#DC2626'),
    (v_ic_id, 'AV & Lab Equipment', '#2563EB'),
    (v_ic_id, 'Event Logistics', '#D97706')
  ON CONFLICT (organization_id, name) DO NOTHING;

  SELECT id INTO v_gv_cat_plumbing   FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Plumbing & Water';
  SELECT id INTO v_gv_cat_electrical FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Elevators & Electrical';
  SELECT id INTO v_gv_cat_sanitation FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Sanitation & Grounds';
  SELECT id INTO v_gv_cat_safety     FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Safety & Security';
  SELECT id INTO v_ic_cat_av         FROM public.issue_categories WHERE organization_id = v_ic_id AND name = 'AV & Lab Equipment';
  SELECT id INTO v_ic_cat_events     FROM public.issue_categories WHERE organization_id = v_ic_id AND name = 'Event Logistics';

  -- 6. Issues (GreenView Residency + Innovate College Club)
  INSERT INTO public.issues (organization_id, reference_code, title, description, category_id, priority, status, location_detail, reported_by, assigned_to, resolution_notes, resolved_by, resolved_at)
  VALUES
    (v_gv_id, 'ISS-001', 'Water leakage in Block B', 'Steady ceiling seepage near the 3rd-floor Block B riser shaft.', v_gv_cat_plumbing, 'urgent', 'in_progress', 'Block B, 3rd Floor', v_aarav, v_rohan, NULL, NULL, NULL),
    (v_gv_id, 'ISS-002', 'Lift malfunction', 'Tower A service elevator pauses between floors 4 and 5.', v_gv_cat_electrical, 'high', 'under_review', 'Tower A Service Lift', v_priya, v_rohan, NULL, NULL, NULL),
    (v_gv_id, 'ISS-003', 'Parking lights not working', 'Four LED fixtures along Basement P2 bays remain dark after 7 PM.', v_gv_cat_electrical, 'medium', 'open', 'Basement P2', v_aarav, NULL, NULL, NULL, NULL),
    (v_gv_id, 'ISS-004', 'Waste collection delay', 'Morning dry-waste pickup in Wing C ran four hours behind schedule.', v_gv_cat_sanitation, 'medium', 'resolved', 'Wing C Utility Bay', v_priya, v_neha, 'Confirmed 07:30 AM contractor pickup schedule.', v_rohan, now()),
    (v_gv_id, 'ISS-005', 'Garden maintenance', 'Overgrown hedges near courtyard play lawn require trimming.', v_gv_cat_sanitation, 'low', 'in_progress', 'Central Courtyard Lawn', v_priya, v_rohan, NULL, NULL, NULL),
    (v_gv_id, 'ISS-006', 'Security camera failure', 'North pedestrian gate CCTV feed offline after power fluctuation.', v_gv_cat_safety, 'high', 'resolved', 'North Gate', v_rohan, v_rohan, 'Replaced PoE injector and verified NVR recording.', v_ananya, now()),
    (v_ic_id, 'ISS-001', 'Auditorium projector overheating', 'HDMI input drops after 25 minutes during evening tech talks.', v_ic_cat_av, 'high', 'in_progress', 'Auditorium Hall 2', v_aarav, v_sneha, NULL, NULL, NULL),
    (v_ic_id, 'ISS-002', 'Festival registration desk Wi-Fi deadzone', 'Weak signal at South Atrium check-in tables.', v_ic_cat_events, 'medium', 'open', 'South Atrium', v_priya, NULL, NULL, NULL, NULL)
  ON CONFLICT (organization_id, reference_code) DO NOTHING;

  SELECT id INTO v_gv_iss1 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-001';
  SELECT id INTO v_gv_iss2 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-002';
  SELECT id INTO v_gv_iss3 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-003';
  SELECT id INTO v_gv_iss4 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-004';
  SELECT id INTO v_gv_iss5 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-005';
  SELECT id INTO v_gv_iss6 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-006';
  SELECT id INTO v_ic_iss1 FROM public.issues WHERE organization_id = v_ic_id AND reference_code = 'ISS-001';
  SELECT id INTO v_ic_iss2 FROM public.issues WHERE organization_id = v_ic_id AND reference_code = 'ISS-002';

  -- 7. Initiatives
  SELECT id INTO v_gv_init1 FROM public.initiatives WHERE organization_id = v_gv_id AND title = 'Society Cleanliness & Composting Drive' LIMIT 1;
  IF v_gv_init1 IS NULL THEN
    INSERT INTO public.initiatives (organization_id, title, description, category, status, coordinator_id, created_by, start_date, target_date, allow_self_join, max_participants)
    VALUES (
      v_gv_id,
      'Society Cleanliness & Composting Drive',
      'Waste segregation training and aerobic composter setup behind Wing D.',
      'Sustainability',
      'active',
      v_rohan,
      v_ananya,
      current_date - interval '5 days',
      current_date + interval '20 days',
      true,
      25
    )
    RETURNING id INTO v_gv_init1;
  END IF;

  SELECT id INTO v_ic_init1 FROM public.initiatives WHERE organization_id = v_ic_id AND title = 'TechVista Annual Technical Festival' LIMIT 1;
  IF v_ic_init1 IS NULL THEN
    INSERT INTO public.initiatives (organization_id, title, description, category, status, coordinator_id, created_by, start_date, target_date, allow_self_join, max_participants)
    VALUES (
      v_ic_id,
      'TechVista Annual Technical Festival',
      'Coordinate hackathon judging, hardware booths, and student volunteers.',
      'Technical Festival',
      'active',
      v_sneha,
      v_aditya,
      current_date - interval '3 days',
      current_date + interval '18 days',
      true,
      40
    )
    RETURNING id INTO v_ic_init1;
  END IF;

  INSERT INTO public.initiative_members (organization_id, initiative_id, user_id, role)
  VALUES
    (v_gv_id, v_gv_init1, v_rohan, 'coordinator'),
    (v_gv_id, v_gv_init1, v_priya, 'participant'),
    (v_gv_id, v_gv_init1, v_aarav, 'participant'),
    (v_ic_id, v_ic_init1, v_sneha, 'coordinator'),
    (v_ic_id, v_ic_init1, v_priya, 'participant'),
    (v_ic_id, v_ic_init1, v_aarav, 'participant')
  ON CONFLICT (initiative_id, user_id) DO NOTHING;

  -- 8. Tasks
  INSERT INTO public.tasks (organization_id, reference_code, title, description, status, priority, issue_id, initiative_id, assigned_to, created_by, approved_by, due_date, completed_at)
  VALUES
    (v_gv_id, 'TASK-001', 'Inspect Block B vertical riser valve & seal joint', 'Shut off Block B riser branch and replace deteriorated flange gasket.', 'in_progress', 'urgent', v_gv_iss1, NULL, v_rohan, v_ananya, NULL, current_date + interval '2 days', NULL),
    (v_gv_id, 'TASK-002', 'Install compost bin signage in Wing A & B', 'Mount weatherproof segregation guides near utility enclosures.', 'completed', 'medium', NULL, v_gv_init1, v_priya, v_rohan, v_rohan, current_date - interval '2 days', now()),
    (v_gv_id, 'TASK-003', 'Replace Basement P2 LED drivers', 'Install four 40W IP65 drivers along P2 bay fixtures.', 'todo', 'medium', v_gv_iss3, NULL, v_rohan, v_neha, NULL, current_date - interval '1 day', NULL),
    (v_ic_id, 'TASK-001', 'Finalize hackathon judging rubric', 'Publish scoring weights for hardware and software tracks.', 'completed', 'high', NULL, v_ic_init1, v_priya, v_aditya, v_aditya, current_date - interval '3 days', now()),
    (v_ic_id, 'TASK-002', 'Assign volunteer shift schedule for TechVista', 'Coordinate 20 student volunteers across registration and lab rooms.', 'in_review', 'medium', NULL, v_ic_init1, v_aarav, v_sneha, NULL, current_date + interval '4 days', NULL)
  ON CONFLICT (organization_id, reference_code) DO NOTHING;

  -- 9. Announcements
  IF NOT EXISTS (SELECT 1 FROM public.announcements WHERE organization_id = v_gv_id AND title = 'Scheduled Water Line Isolation in Block B') THEN
    INSERT INTO public.announcements (organization_id, title, content, status, is_pinned, author_id, published_by, published_at)
    VALUES (
      v_gv_id,
      'Scheduled Water Line Isolation in Block B',
      'Block B main riser valves will be isolated for 90 minutes to finalize ISS-001 repair. Please store water in advance.',
      'published',
      true,
      v_ananya,
      v_ananya,
      now()
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.announcements WHERE organization_id = v_ic_id AND title = 'TechVista Volunteer Briefing') THEN
    INSERT INTO public.announcements (organization_id, title, content, status, is_pinned, author_id, published_by, published_at)
    VALUES (
      v_ic_id,
      'TechVista Volunteer Briefing',
      'All registered student volunteers please meet in Seminar Hall 1 on Friday at 4:30 PM.',
      'published',
      true,
      v_priya,
      v_priya,
      now()
    );
  END IF;

  -- 10. Comments, Notifications & Activity Logs (inserted once when empty for demo orgs)
  IF NOT EXISTS (SELECT 1 FROM public.comments WHERE organization_id = v_gv_id) THEN
    INSERT INTO public.comments (organization_id, issue_id, author_id, body)
    VALUES
      (v_gv_id, v_gv_iss1, v_rohan, 'Plumber confirmed riser gasket replacement is scheduled for tomorrow morning.'),
      (v_gv_id, v_gv_iss2, v_priya, 'Noticed a brief jerk between floor 4 and 5 again around 8:15 AM.');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE organization_id = v_gv_id) THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
    VALUES
      (v_gv_id, v_priya, 'announcement_published', 'New Announcement', 'Scheduled Water Line Isolation in Block B', 'issue', v_gv_iss1),
      (v_ic_id, v_priya, 'task_submitted', 'Task Ready for Review', 'TASK-002 submitted for verification', 'initiative', v_ic_init1);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.activity_logs WHERE organization_id = v_gv_id) THEN
    INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
    VALUES
      (v_gv_id, v_ananya, 'organization_created', 'organization', v_gv_id, 'Initialized GreenView Residency workspace'),
      (v_gv_id, v_rohan, 'issue_updated', 'issue', v_gv_iss1, 'Updated ISS-001 (in progress)'),
      (v_ic_id, v_aditya, 'organization_created', 'organization', v_ic_id, 'Initialized Innovate College Club workspace');
  END IF;

  RAISE NOTICE 'Demo data seeded successfully for GreenView Residency (%) and Innovate College Club (%).', v_gv_id, v_ic_id;
END $$;

COMMIT;
