-- ============================================================================
-- CommonGround — 04: Optional Realistic Demonstration Data
-- ============================================================================
-- Prerequisites:
--   1. Run 01_complete_database_setup.sql, 02_storage_setup.sql, and
--      03_analytics_setup.sql first.
--   2. BEFORE executing this script, create these 7 user accounts in
--      Supabase Dashboard -> Authentication -> Users -> Add user
--      (with "Auto Confirm User" enabled):
--        1) ananya.sharma@greenview.example   (GreenView Residency Owner)
--        2) neha.joshi@greenview.example      (GreenView Residency Admin)
--        3) rohan.patil@greenview.example     (GreenView Residency Manager)
--        4) aarav.mehta@community.example     (Member in BOTH organizations)
--        5) priya.kulkarni@community.example  (Member in GreenView, Admin in Innovate)
--        6) aditya.deshmukh@innovate.example  (Innovate College Club Owner)
--        7) sneha.shah@innovate.example       (Innovate College Club Manager)
--
--   Note: Creating those Auth users triggers `on_auth_user_created`, which
--         automatically populates `public.profiles`. Set a strong password of
--         your choice for each account in the Supabase Auth dashboard.
--
-- Safe & Idempotent: Uses ON CONFLICT DO NOTHING / IF NOT EXISTS checks and
--   relative timestamps so 7d/30d/90d charts, SLA metrics, and activity
--   heatmaps render realistically whenever you run this script.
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
  v_ic_cat_safety     uuid;

  v_gv_iss1  uuid;
  v_gv_iss2  uuid;
  v_gv_iss3  uuid;
  v_gv_iss4  uuid;
  v_gv_iss5  uuid;
  v_gv_iss6  uuid;
  v_gv_iss7  uuid;
  v_ic_iss1  uuid;
  v_ic_iss2  uuid;
  v_ic_iss3  uuid;

  v_gv_init1 uuid;
  v_gv_init2 uuid;
  v_ic_init1 uuid;
  v_ic_init2 uuid;

  v_gv_task2 uuid;
  v_gv_ann1  uuid;
  v_ic_task3 uuid;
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
    RAISE EXCEPTION 'Missing one or more demo auth accounts in public.profiles. Create all 7 accounts in Supabase Authentication -> Users (with Auto Confirm enabled) before running 04_demo_data.sql.';
  END IF;

  -- Enrich profile details cleanly without altering emails
  UPDATE public.profiles SET full_name = 'Ananya Sharma',  phone = '+91 98201 11001', bio = 'Society President overseeing infrastructure and governance at GreenView Residency.' WHERE id = v_ananya;
  UPDATE public.profiles SET full_name = 'Neha Joshi',     phone = '+91 98201 11002', bio = 'Operations Administrator handling member onboarding and vendor coordination.' WHERE id = v_neha;
  UPDATE public.profiles SET full_name = 'Rohan Patil',    phone = '+91 98201 11003', bio = 'Facility Manager coordinating maintenance and security inspections.' WHERE id = v_rohan;
  UPDATE public.profiles SET full_name = 'Aarav Mehta',    phone = '+91 98201 11004', bio = 'Block B resident and engineering student volunteer.' WHERE id = v_aarav;
  UPDATE public.profiles SET full_name = 'Priya Kulkarni', phone = '+91 98201 11005', bio = 'GreenView resident and Club Administrator at Innovate College Club.' WHERE id = v_priya;
  UPDATE public.profiles SET full_name = 'Aditya Deshmukh',phone = '+91 98201 11006', bio = 'Faculty Lead and Founder of Innovate College Club.' WHERE id = v_aditya;
  UPDATE public.profiles SET full_name = 'Sneha Shah',     phone = '+91 98201 11007', bio = 'Events & Workshop Manager coordinating lab equipment and festival logistics.' WHERE id = v_sneha;

  -- 2. Organizations
  INSERT INTO public.organizations (name, slug, community_type, location, description, issue_seq, task_seq, created_by, created_at)
  VALUES (
    'GreenView Residency',
    'greenview-residency',
    'residential_society',
    'Kothrud, Pune, India',
    'A 240-apartment residential society managing building maintenance, safety, resident notices, and sustainability drives.',
    11,
    11,
    v_ananya,
    now() - interval '95 days'
  )
  ON CONFLICT (slug) DO UPDATE
    SET name = EXCLUDED.name,
        location = EXCLUDED.location,
        description = EXCLUDED.description
  RETURNING id INTO v_gv_id;

  INSERT INTO public.organizations (name, slug, community_type, location, description, issue_seq, task_seq, created_by, created_at)
  VALUES (
    'Innovate College Club',
    'innovate-college-club',
    'college_club',
    'Pune Campus',
    'Student engineering and design collective running technical festivals, hardware workshops, and campus volunteer initiatives.',
    3,
    4,
    v_aditya,
    now() - interval '75 days'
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

  -- 4. Multi-Tenant Memberships (Priya & Aarav belong to both organizations with distinct roles)
  INSERT INTO public.organization_members (organization_id, user_id, role, status, title, joined_at)
  VALUES
    (v_gv_id, v_ananya, 'owner',   'active', 'Society President',        now() - interval '95 days'),
    (v_gv_id, v_neha,   'admin',   'active', 'Operations Administrator', now() - interval '92 days'),
    (v_gv_id, v_rohan,  'manager', 'active', 'Facility Manager',         now() - interval '88 days'),
    (v_gv_id, v_aarav,  'member',  'active', 'Block B Resident',         now() - interval '80 days'),
    (v_gv_id, v_priya,  'member',  'active', 'Block A Resident',         now() - interval '72 days'),
    (v_ic_id, v_aditya, 'owner',   'active', 'Club President',           now() - interval '75 days'),
    (v_ic_id, v_priya,  'admin',   'active', 'Club Administrator',       now() - interval '70 days'),
    (v_ic_id, v_sneha,  'manager', 'active', 'Workshop & Ops Manager',   now() - interval '64 days'),
    (v_ic_id, v_aarav,  'member',  'active', 'Student Volunteer',        now() - interval '55 days')
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  -- 5. Issue Categories
  INSERT INTO public.issue_categories (organization_id, name, description, color)
  VALUES
    (v_gv_id, 'Plumbing & Water',       'Water supply, pipelines, and leakage complaints', '#2563EB'),
    (v_gv_id, 'Elevators & Electrical', 'Lifts, basement lighting, and backup power',      '#D97706'),
    (v_gv_id, 'Sanitation & Grounds',   'Waste collection, landscaping, and common areas', '#16A34A'),
    (v_gv_id, 'Safety & Security',      'CCTV cameras, gates, and visitor access',         '#DC2626'),
    (v_ic_id, 'AV & Lab Equipment',     'Projectors, sound systems, and hardware kits',    '#2563EB'),
    (v_ic_id, 'Event Logistics',        'Auditorium bookings, seating, and check-in desks','#D97706'),
    (v_ic_id, 'Campus Safety',          'Electrical safety and lab access compliance',     '#DC2626')
  ON CONFLICT (organization_id, name) DO NOTHING;

  SELECT id INTO v_gv_cat_plumbing   FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Plumbing & Water';
  SELECT id INTO v_gv_cat_electrical FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Elevators & Electrical';
  SELECT id INTO v_gv_cat_sanitation FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Sanitation & Grounds';
  SELECT id INTO v_gv_cat_safety     FROM public.issue_categories WHERE organization_id = v_gv_id AND name = 'Safety & Security';
  SELECT id INTO v_ic_cat_av         FROM public.issue_categories WHERE organization_id = v_ic_id AND name = 'AV & Lab Equipment';
  SELECT id INTO v_ic_cat_events     FROM public.issue_categories WHERE organization_id = v_ic_id AND name = 'Event Logistics';
  SELECT id INTO v_ic_cat_safety     FROM public.issue_categories WHERE organization_id = v_ic_id AND name = 'Campus Safety';

  -- 6. Issues (rich history across weeks/months with resolved_at for analytics)
  INSERT INTO public.issues (
    organization_id, reference_code, title, description, category_id, priority, status,
    location_detail, reported_by, assigned_to, resolution_notes, resolved_by, resolved_at, created_at
  )
  VALUES
    -- GreenView Residency (11 issues)
    (v_gv_id, 'ISS-001', 'Water leakage in Block B', 'Steady ceiling seepage near the 3rd-floor Block B riser shaft causing dampness along the corridor.', v_gv_cat_plumbing, 'urgent', 'in_progress', 'Block B, 3rd Floor Shaft', v_aarav, v_rohan, NULL, NULL, NULL, now() - interval '6 days'),
    (v_gv_id, 'ISS-002', 'Lift malfunction', 'Service elevator in Tower A pauses between floors 4 and 5 with intermittent door sensor chimes.', v_gv_cat_electrical, 'high', 'under_review', 'Tower A Service Lift', v_priya, v_rohan, NULL, NULL, NULL, now() - interval '5 days'),
    (v_gv_id, 'ISS-003', 'Parking lights not working', 'Four LED fixtures along the basement P2 visitor bay remain dark after 7 PM.', v_gv_cat_electrical, 'medium', 'open', 'Basement P2 Bays 14-22', v_aarav, NULL, NULL, NULL, NULL, now() - interval '3 days'),
    (v_gv_id, 'ISS-004', 'Waste collection delay', 'Morning dry-waste pickup in Wing C ran four hours behind schedule.', v_gv_cat_sanitation, 'medium', 'resolved', 'Wing C Utility Bay', v_priya, v_neha, 'Updated municipal contractor pickup slot to 07:30 AM and verified completion logs.', v_rohan, now() - interval '9 days', now() - interval '13 days'),
    (v_gv_id, 'ISS-005', 'Garden maintenance', 'Overgrown hedges near the children play lawn require trimming and drip-line check.', v_gv_cat_sanitation, 'low', 'in_progress', 'Central Courtyard Lawn', v_priya, v_rohan, NULL, NULL, NULL, now() - interval '19 days'),
    (v_gv_id, 'ISS-006', 'Security camera failure', 'North pedestrian gate camera feed went offline after power fluctuation.', v_gv_cat_safety, 'high', 'resolved', 'North Pedestrian Gate', v_rohan, v_rohan, 'Replaced PoE injector and confirmed continuous NVR recording.', v_ananya, now() - interval '44 days', now() - interval '46 days'),
    (v_gv_id, 'ISS-007', 'Booster pump pressure valve vibration', 'Basement utility room pressure regulator emits loud rattle during morning peak demand.', v_gv_cat_plumbing, 'high', 'resolved', 'Pump Room Wing A', v_neha, v_rohan, 'Tightened mounting flange and replaced worn check-valve spring.', v_ananya, now() - interval '22 days', now() - interval '24 days'),
    (v_gv_id, 'ISS-008', 'Visitor intercom keypad unresponsive at Main Gate', 'Digits 4 and 7 fail intermittently on the main security booth dialpad.', v_gv_cat_safety, 'urgent', 'resolved', 'Main Entry Gate', v_aarav, v_rohan, 'Installed weatherproof replacement keypad module and verified all intercom lines.', v_neha, now() - interval '28 days', now() - interval '29 days'),
    (v_gv_id, 'ISS-009', 'Solar walkway bollard lamp flickering', 'East jogging track bollard #6 flickers after dusk due to degraded battery cell.', v_gv_cat_electrical, 'low', 'resolved', 'East Perimeter Path', v_priya, v_rohan, 'Swapped LiFePO4 battery pack under warranty.', v_rohan, now() - interval '55 days', now() - interval '59 days'),
    (v_gv_id, 'ISS-010', 'Storm drain grate loose near Wing D', 'Vehicle passage rattles the cast-iron grate cover near Wing D ramp.', v_gv_cat_sanitation, 'high', 'resolved', 'Wing D Ramp', v_aarav, v_neha, 'Re-seated frame with rubber damping strip and anchored bolts.', v_ananya, now() - interval '74 days', now() - interval '77 days'),
    (v_gv_id, 'ISS-011', 'Duplicate report: Basement light timer drift', 'Covered by scheduled electrical panel calibration.', v_gv_cat_electrical, 'low', 'rejected', 'Basement P1', v_aarav, v_neha, 'Consolidated into preventive maintenance schedule.', v_neha, now() - interval '20 days', now() - interval '21 days'),
    -- Innovate College Club (3 issues)
    (v_ic_id, 'ISS-001', 'Main auditorium projector overheating', 'HDMI input drops after 25 minutes during evening tech talks due to dust-clogged intake fan.', v_ic_cat_av, 'high', 'in_progress', 'Auditorium Hall 2', v_aarav, v_sneha, NULL, NULL, NULL, now() - interval '6 days'),
    (v_ic_id, 'ISS-002', 'Robotics lab power strip overload', 'Workbench B tripped twice while charging LiPo battery packs for festival demos.', v_ic_cat_safety, 'urgent', 'open', 'Robotics Workbench B', v_priya, NULL, NULL, NULL, NULL, now() - interval '2 days'),
    (v_ic_id, 'ISS-003', 'Festival registration desk Wi-Fi deadzone', 'Weak signal at the South Atrium registration tables needs a dedicated access point.', v_ic_cat_events, 'medium', 'resolved', 'South Atrium', v_sneha, v_priya, 'Campus IT provisioned temporary dual-band AP on channel 36.', v_aditya, now() - interval '8 days', now() - interval '12 days')
  ON CONFLICT (organization_id, reference_code) DO NOTHING;

  SELECT id INTO v_gv_iss1 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-001';
  SELECT id INTO v_gv_iss2 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-002';
  SELECT id INTO v_gv_iss3 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-003';
  SELECT id INTO v_gv_iss4 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-004';
  SELECT id INTO v_gv_iss5 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-005';
  SELECT id INTO v_gv_iss6 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-006';
  SELECT id INTO v_gv_iss7 FROM public.issues WHERE organization_id = v_gv_id AND reference_code = 'ISS-007';
  SELECT id INTO v_ic_iss1 FROM public.issues WHERE organization_id = v_ic_id AND reference_code = 'ISS-001';
  SELECT id INTO v_ic_iss2 FROM public.issues WHERE organization_id = v_ic_id AND reference_code = 'ISS-002';
  SELECT id INTO v_ic_iss3 FROM public.issues WHERE organization_id = v_ic_id AND reference_code = 'ISS-003';

  -- 7. Initiatives
  SELECT id INTO v_gv_init1 FROM public.initiatives WHERE organization_id = v_gv_id AND title = 'Society Cleanliness & Composting Drive' LIMIT 1;
  IF v_gv_init1 IS NULL THEN
    INSERT INTO public.initiatives (organization_id, title, description, category, status, coordinator_id, created_by, start_date, target_date, allow_self_join, max_participants, created_at)
    VALUES (
      v_gv_id,
      'Society Cleanliness & Composting Drive',
      'Organize dry/wet waste segregation training, set up two aerobic composters behind Wing D, and audit weekly participation.',
      'Sustainability',
      'active',
      v_rohan,
      v_ananya,
      current_date - 22,
      current_date + 14,
      true,
      25,
      now() - interval '25 days'
    )
    RETURNING id INTO v_gv_init1;
  END IF;

  SELECT id INTO v_gv_init2 FROM public.initiatives WHERE organization_id = v_gv_id AND title = 'Central Garden & Drip Irrigation Renovation' LIMIT 1;
  IF v_gv_init2 IS NULL THEN
    INSERT INTO public.initiatives (organization_id, title, description, category, status, coordinator_id, created_by, start_date, target_date, allow_self_join, max_participants, created_at)
    VALUES (
      v_gv_id,
      'Central Garden & Drip Irrigation Renovation',
      'Upgrade courtyard drip lines, replant native shrubs, and label botanical beds for residents.',
      'Infrastructure',
      'active',
      v_neha,
      v_ananya,
      current_date - 12,
      current_date + 28,
      true,
      15,
      now() - interval '15 days'
    )
    RETURNING id INTO v_gv_init2;
  END IF;

  SELECT id INTO v_ic_init1 FROM public.initiatives WHERE organization_id = v_ic_id AND title = 'TechVista Annual Technical Festival' LIMIT 1;
  IF v_ic_init1 IS NULL THEN
    INSERT INTO public.initiatives (organization_id, title, description, category, status, coordinator_id, created_by, start_date, target_date, allow_self_join, max_participants, created_at)
    VALUES (
      v_ic_id,
      'TechVista Annual Technical Festival',
      'Coordinate hackathon judging panels, hardware showcase booths, sponsor logistics, and student volunteers.',
      'Technical Festival',
      'active',
      v_sneha,
      v_aditya,
      current_date - 25,
      current_date + 16,
      true,
      40,
      now() - interval '30 days'
    )
    RETURNING id INTO v_ic_init1;
  END IF;

  SELECT id INTO v_ic_init2 FROM public.initiatives WHERE organization_id = v_ic_id AND title = 'Open-Source Web & Embedded Workshop Series' LIMIT 1;
  IF v_ic_init2 IS NULL THEN
    INSERT INTO public.initiatives (organization_id, title, description, category, status, coordinator_id, created_by, start_date, target_date, allow_self_join, max_participants, created_at)
    VALUES (
      v_ic_id,
      'Open-Source Web & Embedded Workshop Series',
      'Bi-weekly hands-on workshops for first-year students covering Git workflows, TypeScript, and microcontroller prototyping.',
      'Workshops',
      'planned',
      v_priya,
      v_aditya,
      current_date + 15,
      current_date + 60,
      true,
      30,
      now() - interval '6 days'
    )
    RETURNING id INTO v_ic_init2;
  END IF;

  -- Initiative Members
  INSERT INTO public.initiative_members (organization_id, initiative_id, user_id, role, joined_at)
  VALUES
    (v_gv_id, v_gv_init1, v_rohan, 'coordinator', now() - interval '25 days'),
    (v_gv_id, v_gv_init1, v_priya, 'participant', now() - interval '23 days'),
    (v_gv_id, v_gv_init1, v_aarav, 'participant', now() - interval '21 days'),
    (v_gv_id, v_gv_init2, v_neha,  'coordinator', now() - interval '15 days'),
    (v_ic_id, v_ic_init1, v_sneha, 'coordinator', now() - interval '30 days'),
    (v_ic_id, v_ic_init1, v_priya, 'participant', now() - interval '28 days'),
    (v_ic_id, v_ic_init1, v_aarav, 'participant', now() - interval '26 days')
  ON CONFLICT (initiative_id, user_id) DO NOTHING;

  -- 8. Tasks (covers on-time, late, overdue, in-review, and cancelled for deadline analytics)
  INSERT INTO public.tasks (
    organization_id, reference_code, title, description, status, priority,
    issue_id, initiative_id, assigned_to, created_by, approved_by,
    due_date, submitted_for_review_at, completed_at, review_notes, created_at
  )
  VALUES
    -- GreenView Residency (11 tasks)
    (v_gv_id, 'TASK-001', 'Inspect Block B vertical riser valve & seal joint', 'Shut off Wing B branch line for 90 minutes and pressure-test replacement gasket.', 'in_progress', 'urgent', v_gv_iss1, NULL, v_rohan, v_ananya, NULL, current_date + 2, NULL, NULL, NULL, now() - interval '5 days'),
    (v_gv_id, 'TASK-002', 'Coordinate AMC lift technician diagnostics', 'Verify door optical sensor alignment and get signed inspection report.', 'in_review', 'high', v_gv_iss2, NULL, v_aarav, v_rohan, NULL, current_date + 1, now() - interval '1 day', NULL, NULL, now() - interval '4 days'),
    (v_gv_id, 'TASK-003', 'Replace Basement P2 LED drivers', 'Test circuit breaker B4 and swap four faulty 24W drivers.', 'todo', 'medium', v_gv_iss3, NULL, v_rohan, v_neha, NULL, current_date - 2, NULL, NULL, NULL, now() - interval '6 days'),
    (v_gv_id, 'TASK-004', 'Install compost bin signage in Wing A & B', 'Mount laminated sorting instructions near chute lobbies.', 'completed', 'medium', NULL, v_gv_init1, v_priya, v_rohan, v_rohan, current_date - 5, now() - interval '7 days', now() - interval '6 days', 'Verified installation across all floors.', now() - interval '18 days'),
    (v_gv_id, 'TASK-005', 'Distribute green waste kitchen caddies', 'Coordinate Saturday morning pickup desk for 60 households.', 'in_progress', 'medium', NULL, v_gv_init1, v_aarav, v_neha, NULL, current_date + 5, NULL, NULL, NULL, now() - interval '11 days'),
    (v_gv_id, 'TASK-006', 'Audit courtyard drip-line pressure valves', 'Walk Zones 1-4 with gardener and note clogged emitters.', 'completed', 'low', NULL, v_gv_init2, v_neha, v_ananya, v_ananya, current_date - 3, now() - interval '5 days', now() - interval '4 days', 'Valve report uploaded.', now() - interval '10 days'),
    (v_gv_id, 'TASK-007', 'Inspect Wing A pump room pressure gauge', 'Verify steady 4.2 bar line pressure after check-valve spring replacement.', 'completed', 'high', v_gv_iss7, NULL, v_rohan, v_ananya, v_ananya, current_date - 21, now() - interval '22 days', now() - interval '22 days', 'Pressure nominal.', now() - interval '24 days'),
    (v_gv_id, 'TASK-008', 'Label dry and wet waste chute doors across Wing C', 'Apply color-coded directional signage on floors 1-8.', 'completed', 'medium', NULL, v_gv_init1, v_aarav, v_rohan, v_rohan, current_date - 14, now() - interval '13 days', now() - interval '12 days', 'Completed after weekend signage reprint.', now() - interval '20 days'),
    (v_gv_id, 'TASK-009', 'Test NVR backup battery runtime at North Gate', 'Confirm 45-minute UPS holdover during generator transfer test.', 'completed', 'high', v_gv_iss6, NULL, v_rohan, v_ananya, v_ananya, current_date - 42, now() - interval '44 days', now() - interval '44 days', 'Passed load test.', now() - interval '46 days'),
    (v_gv_id, 'TASK-010', 'Prepare AGM financial slide deck & audit summary', 'Compile Q4 maintenance vendor invoices for General Body review.', 'in_progress', 'medium', NULL, NULL, v_neha, v_ananya, NULL, current_date + 9, NULL, NULL, NULL, now() - interval '3 days'),
    (v_gv_id, 'TASK-011', 'Collect temporary halogen worklight from East Gate', 'Superseded by permanent solar bollard battery swap.', 'cancelled', 'low', NULL, v_gv_init2, v_priya, v_neha, NULL, current_date - 50, NULL, NULL, 'Cancelled — replaced by permanent battery swap.', now() - interval '56 days'),
    -- Innovate College Club (4 tasks)
    (v_ic_id, 'TASK-001', 'Clean auditorium projector filter & test HDMI', 'Run 45-minute thermal stress test ahead of keynote rehearsal.', 'in_progress', 'high', v_ic_iss1, NULL, v_sneha, v_priya, NULL, current_date + 2, NULL, NULL, NULL, now() - interval '5 days'),
    (v_ic_id, 'TASK-002', 'Finalize hackathon judging rubric & scorecards', 'Publish evaluation criteria for hardware and software tracks.', 'completed', 'high', NULL, v_ic_init1, v_priya, v_aditya, v_aditya, current_date - 4, now() - interval '6 days', now() - interval '5 days', 'Approved by faculty advisor.', now() - interval '20 days'),
    (v_ic_id, 'TASK-003', 'Assign volunteer shift schedule for TechVista', 'Cover registration, stage AV, and mentor lounge rotations.', 'in_review', 'medium', NULL, v_ic_init1, v_aarav, v_sneha, NULL, current_date + 3, now() - interval '1 day', NULL, NULL, now() - interval '8 days'),
    (v_ic_id, 'TASK-004', 'Reserve Soldering & ESP32 kits for workshop', 'Verify 25 kits are inventoried and tested before semester start.', 'todo', 'medium', NULL, v_ic_init1, v_aarav, v_priya, NULL, current_date + 8, NULL, NULL, NULL, now() - interval '3 days')
  ON CONFLICT (organization_id, reference_code) DO NOTHING;

  SELECT id INTO v_gv_task2 FROM public.tasks WHERE organization_id = v_gv_id AND reference_code = 'TASK-002';
  SELECT id INTO v_ic_task3 FROM public.tasks WHERE organization_id = v_ic_id AND reference_code = 'TASK-003';

  -- 9. Announcements (published, pinned, and internal draft)
  SELECT id INTO v_gv_ann1 FROM public.announcements WHERE organization_id = v_gv_id AND title = 'Scheduled Water Line Isolation in Block B' LIMIT 1;
  IF v_gv_ann1 IS NULL THEN
    INSERT INTO public.announcements (organization_id, title, content, status, is_pinned, author_id, published_by, published_at, created_at)
    VALUES (
      v_gv_id,
      'Scheduled Water Line Isolation in Block B',
      'To resolve ISS-001 permanently, Block B main riser valves will be isolated between 10:00 AM and 11:30 AM tomorrow. Please store drinking water in advance.',
      'published',
      true,
      v_ananya,
      v_ananya,
      now() - interval '2 days',
      now() - interval '2 days'
    )
    RETURNING id INTO v_gv_ann1;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.announcements WHERE organization_id = v_gv_id AND title = 'Annual General Body Meeting & Budget Review') THEN
    INSERT INTO public.announcements (organization_id, title, content, status, is_pinned, author_id, published_by, published_at, created_at)
    VALUES (
      v_gv_id,
      'Annual General Body Meeting & Budget Review',
      'The Q4 General Body Meeting will convene in the Clubhouse Hall on Sunday at 10:30 AM. Agenda includes solar backup estimates and garden maintenance.',
      'published',
      false,
      v_neha,
      v_neha,
      now() - interval '5 days',
      now() - interval '6 days'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.announcements WHERE organization_id = v_gv_id AND title = 'Draft: Monsoon Roof Waterproofing Vendor Quote Summary') THEN
    INSERT INTO public.announcements (organization_id, title, content, status, is_pinned, author_id, published_by, published_at, created_at)
    VALUES (
      v_gv_id,
      'Draft: Monsoon Roof Waterproofing Vendor Quote Summary',
      'Internal committee draft summarizing three vendor bids for Terrace A and B waterproofing inspection.',
      'draft',
      false,
      v_rohan,
      NULL,
      NULL,
      now() - interval '1 day'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.announcements WHERE organization_id = v_ic_id AND title = 'TechVista Volunteer Briefing & Booth Allocations') THEN
    INSERT INTO public.announcements (organization_id, title, content, status, is_pinned, author_id, published_by, published_at, created_at)
    VALUES (
      v_ic_id,
      'TechVista Volunteer Briefing & Booth Allocations',
      'All registered volunteers must attend the 30-minute logistics briefing in Seminar Hall 1 this Friday at 4:30 PM. Team leads will receive badge kits.',
      'published',
      true,
      v_priya,
      v_priya,
      now() - interval '3 days',
      now() - interval '3 days'
    );
  END IF;

  -- 10. Comments, Notifications & Activity Logs (inserted once when empty for demo orgs)
  IF NOT EXISTS (SELECT 1 FROM public.comments WHERE organization_id = v_gv_id) THEN
    INSERT INTO public.comments (organization_id, issue_id, task_id, initiative_id, author_id, body, created_at)
    VALUES
      (v_gv_id, v_gv_iss1, NULL, NULL, v_rohan, 'Plumber traced the drip to the 3rd-floor flange coupling. Replacement gasket is ordered for tomorrow isolation.', now() - interval '4 days'),
      (v_gv_id, v_gv_iss1, NULL, NULL, v_aarav, 'Thanks Rohan — placed a temporary catch tray near apartment B-302 so the hallway stays dry.', now() - interval '3 days'),
      (v_gv_id, NULL, v_gv_task2, NULL, v_aarav, 'Technician confirmed infrared door curtain needed recalibration. Submitted signed service slip for manager verification.', now() - interval '1 day');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.comments WHERE organization_id = v_ic_id) THEN
    INSERT INTO public.comments (organization_id, issue_id, task_id, initiative_id, author_id, body, created_at)
    VALUES
      (v_ic_id, NULL, NULL, v_ic_init1, v_priya, 'All 14 project booths now have finalized power drop allocations from Campus Facilities.', now() - interval '3 days');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE organization_id = v_gv_id) THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id, created_at)
    VALUES
      (v_gv_id, v_priya,  'announcement_published', 'New Announcement', 'Scheduled Water Line Isolation in Block B', 'announcement', v_gv_ann1, now() - interval '2 days'),
      (v_gv_id, v_rohan,  'task_submitted',         'Task Ready for Review', 'TASK-002 submitted for verification by Aarav Mehta', 'task', v_gv_task2, now() - interval '1 day'),
      (v_gv_id, v_ananya, 'issue_status_changed',   'New Issue Reported', 'ISS-003 — Parking lights not working', 'issue', v_gv_iss3, now() - interval '3 days');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE organization_id = v_ic_id) THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id, created_at)
    VALUES
      (v_ic_id, v_priya, 'task_submitted', 'Task Ready for Review', 'TASK-003 volunteer shift schedule ready for approval', 'task', v_ic_task3, now() - interval '1 day');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.activity_logs WHERE organization_id = v_gv_id) THEN
    INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary, created_at)
    VALUES
      (v_gv_id, v_aarav,  'task_status_changed',   'task',         v_gv_task2, 'TASK-002 moved to in review', now() - interval '1 day'),
      (v_gv_id, v_ananya, 'announcement_published','announcement', v_gv_ann1,  'Published announcement "Scheduled Water Line Isolation in Block B"', now() - interval '2 days'),
      (v_gv_id, v_aarav,  'issue_created',         'issue',        v_gv_iss3,  'Reported ISS-003: Parking lights not working', now() - interval '3 days'),
      (v_gv_id, v_rohan,  'issue_updated',         'issue',        v_gv_iss1,  'Updated ISS-001 (in progress)', now() - interval '4 days'),
      (v_gv_id, v_ananya, 'organization_created',  'organization', v_gv_id,    'Initialized GreenView Residency workspace', now() - interval '95 days');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.activity_logs WHERE organization_id = v_ic_id) THEN
    INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary, created_at)
    VALUES
      (v_ic_id, v_aarav,  'task_status_changed',  'task',         v_ic_task3, 'TASK-003 moved to in review', now() - interval '1 day'),
      (v_ic_id, v_aditya, 'organization_created', 'organization', v_ic_id,    'Initialized Innovate College Club workspace', now() - interval '75 days');
  END IF;

  RAISE NOTICE 'Demo data seeded successfully for GreenView Residency (%) and Innovate College Club (%).', v_gv_id, v_ic_id;
END $$;

COMMIT;
