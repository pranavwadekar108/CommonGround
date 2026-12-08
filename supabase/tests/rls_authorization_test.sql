-- CommonGround PostgreSQL RLS & Authorization Verification Suite
-- Run inside a rolled-back transaction in Supabase SQL Editor or psql against a seeded database.

BEGIN;

DO $$
DECLARE
  v_gv_id uuid;
  v_ic_id uuid;
  v_priya_id uuid;
  v_aarav_id uuid;
  v_ananya_id uuid;
  v_count integer;
  v_failed boolean := false;
BEGIN
  SELECT id INTO v_gv_id FROM public.organizations WHERE slug = 'greenview-residency';
  SELECT id INTO v_ic_id FROM public.organizations WHERE slug = 'innovate-college-club';
  SELECT id INTO v_priya_id FROM public.profiles WHERE email = 'priya.kulkarni@community.example';
  SELECT id INTO v_aarav_id FROM public.profiles WHERE email = 'aarav.mehta@community.example';
  SELECT id INTO v_ananya_id FROM public.profiles WHERE email = 'ananya.sharma@greenview.example';

  IF v_gv_id IS NULL OR v_ic_id IS NULL OR v_ananya_id IS NULL THEN
    RAISE NOTICE 'Seed organizations not found; skipping live data assertions.';
    RETURN;
  END IF;

  -- Test 1: Cross-organization isolation (Ananya is ONLY in GreenView, must see 0 Innovate issues)
  PERFORM set_config('request.jwt.claim.sub', v_ananya_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_count FROM public.issues WHERE organization_id = v_ic_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: Cross-organization issue leak detected (%)', v_count;
  END IF;

  -- Test 2: Role escalation prevention (Aarav is Member in GreenView, cannot change roles)
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_aarav_id::text, true);
  SET LOCAL ROLE authenticated;

  BEGIN
    PERFORM public.change_member_role(v_gv_id, v_aarav_id, 'admin');
    v_failed := false;
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: Member was able to escalate own role';
  END IF;

  -- Test 3: Ordinary member cannot publish announcements
  BEGIN
    PERFORM public.save_announcement(v_gv_id, NULL, 'Unauthorized', 'Should fail', false, true, false);
    v_failed := false;
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: Member was able to publish announcement';
  END IF;

  -- Test 4: Priya is Admin in Innovate College Club but Member in GreenView
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_priya_id::text, true);
  SET LOCAL ROLE authenticated;

  IF public.get_org_role(v_gv_id, v_priya_id) <> 'member' THEN
    RAISE EXCEPTION 'FAIL: Expected Priya to be member in GreenView';
  END IF;
  IF public.get_org_role(v_ic_id, v_priya_id) <> 'admin' THEN
    RAISE EXCEPTION 'FAIL: Expected Priya to be admin in Innovate College Club';
  END IF;

  RAISE NOTICE 'PASS: All PostgreSQL RLS & authorization checks succeeded.';
END $$;

ROLLBACK;
