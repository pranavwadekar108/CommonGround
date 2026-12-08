/**
 * CommonGround Safe Database Seed Script
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SEED_USER_PASSWORD=... npx tsx scripts/seed.ts
 *
 * Never hardcodes passwords or embeds service-role keys in frontend code.
 * Creates real Supabase Auth accounts and seeds GreenView Residency + Innovate College Club.
 */
import 'dotenv/config';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const seedPassword = process.env.SEED_USER_PASSWORD;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  process.exit(1);
}

const effectivePassword =
  seedPassword && seedPassword.length >= 8
    ? seedPassword
    : crypto.randomBytes(16).toString('base64url');

if (!seedPassword) {
  console.log(
    `[Seed] No SEED_USER_PASSWORD provided. Generated temporary local password for seeded accounts: ${effectivePassword}`
  );
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface DemoUserSpec {
  key: string;
  email: string;
  full_name: string;
}

const DEMO_USERS: DemoUserSpec[] = [
  { key: 'ananya', email: 'ananya.sharma@greenview.example', full_name: 'Ananya Sharma' },
  { key: 'neha', email: 'neha.joshi@greenview.example', full_name: 'Neha Joshi' },
  { key: 'rohan', email: 'rohan.patil@greenview.example', full_name: 'Rohan Patil' },
  { key: 'aarav', email: 'aarav.mehta@community.example', full_name: 'Aarav Mehta' },
  { key: 'priya', email: 'priya.kulkarni@community.example', full_name: 'Priya Kulkarni' },
  { key: 'aditya', email: 'aditya.deshmukh@innovate.example', full_name: 'Aditya Deshmukh' },
  { key: 'sneha', email: 'sneha.shah@innovate.example', full_name: 'Sneha Shah' },
];

async function ensureUser(spec: DemoUserSpec): Promise<string> {
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) throw listErr;

  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === spec.email.toLowerCase()
  );
  if (existing) return existing.id;

  const { data, error } = await admin.auth.admin.createUser({
    email: spec.email,
    password: effectivePassword,
    email_confirm: true,
    user_metadata: { full_name: spec.full_name },
  });
  if (error || !data.user) {
    throw error ?? new Error(`Failed creating user ${spec.email}`);
  }
  return data.user.id;
}

async function run() {
  console.log('[Seed] Provisioning Supabase Auth demo accounts...');
  const uids: Record<string, string> = {};
  for (const user of DEMO_USERS) {
    uids[user.key] = await ensureUser(user);
  }

  // 1. Create GreenView Residency
  const { data: gvOrg, error: gvErr } = await admin
    .from('organizations')
    .upsert(
      {
        name: 'GreenView Residency',
        slug: 'greenview-residency',
        community_type: 'residential_society',
        location: 'Kothrud, Pune, India',
        description:
          'Residential society managing building maintenance, safety, resident notices, and sustainability drives.',
        issue_seq: 6,
        task_seq: 3,
        created_by: uids.ananya,
      },
      { onConflict: 'slug' }
    )
    .select('*')
    .single();
  if (gvErr) throw gvErr;

  // 2. Create Innovate College Club
  const { data: icOrg, error: icErr } = await admin
    .from('organizations')
    .upsert(
      {
        name: 'Innovate College Club',
        slug: 'innovate-college-club',
        community_type: 'college_club',
        location: 'Pune Campus',
        description:
          'Student engineering collective running technical festivals, hardware workshops, and volunteer initiatives.',
        issue_seq: 2,
        task_seq: 2,
        created_by: uids.aditya,
      },
      { onConflict: 'slug' }
    )
    .select('*')
    .single();
  if (icErr) throw icErr;

  await admin.from('organization_settings').upsert([
    { organization_id: gvOrg.id },
    { organization_id: icOrg.id },
  ]);

  // 3. Memberships (Priya and Aarav belong to BOTH organizations with different roles)
  await admin.from('organization_members').upsert(
    [
      { organization_id: gvOrg.id, user_id: uids.ananya, role: 'owner', title: 'Society President' },
      { organization_id: gvOrg.id, user_id: uids.neha, role: 'admin', title: 'Operations Admin' },
      { organization_id: gvOrg.id, user_id: uids.rohan, role: 'manager', title: 'Facility Manager' },
      { organization_id: gvOrg.id, user_id: uids.aarav, role: 'member', title: 'Block B Resident' },
      { organization_id: gvOrg.id, user_id: uids.priya, role: 'member', title: 'Block A Resident' },
      { organization_id: icOrg.id, user_id: uids.aditya, role: 'owner', title: 'Club President' },
      { organization_id: icOrg.id, user_id: uids.priya, role: 'admin', title: 'Club Administrator' },
      { organization_id: icOrg.id, user_id: uids.sneha, role: 'manager', title: 'Workshop Manager' },
      { organization_id: icOrg.id, user_id: uids.aarav, role: 'member', title: 'Student Volunteer' },
    ],
    { onConflict: 'organization_id,user_id' }
  );

  // 4. Categories
  const { data: gvCats } = await admin
    .from('issue_categories')
    .upsert(
      [
        { organization_id: gvOrg.id, name: 'Plumbing & Water', color: '#2563EB' },
        { organization_id: gvOrg.id, name: 'Elevators & Electrical', color: '#D97706' },
        { organization_id: gvOrg.id, name: 'Sanitation & Grounds', color: '#16A34A' },
        { organization_id: gvOrg.id, name: 'Safety & Security', color: '#DC2626' },
      ],
      { onConflict: 'organization_id,name' }
    )
    .select('*');

  const { data: icCats } = await admin
    .from('issue_categories')
    .upsert(
      [
        { organization_id: icOrg.id, name: 'AV & Lab Equipment', color: '#2563EB' },
        { organization_id: icOrg.id, name: 'Event Logistics', color: '#D97706' },
      ],
      { onConflict: 'organization_id,name' }
    )
    .select('*');

  const gvCat = (name: string) => gvCats?.find((c) => c.name === name)?.id ?? null;
  const icCat = (name: string) => icCats?.find((c) => c.name === name)?.id ?? null;

  // 5. Issues
  const { data: gvIssues } = await admin
    .from('issues')
    .upsert(
      [
        {
          organization_id: gvOrg.id,
          reference_code: 'ISS-001',
          title: 'Water leakage in Block B',
          description: 'Steady ceiling seepage near the 3rd-floor Block B riser shaft.',
          category_id: gvCat('Plumbing & Water'),
          priority: 'urgent',
          status: 'in_progress',
          location_detail: 'Block B, 3rd Floor',
          reported_by: uids.aarav,
          assigned_to: uids.rohan,
        },
        {
          organization_id: gvOrg.id,
          reference_code: 'ISS-002',
          title: 'Lift malfunction',
          description: 'Tower A service elevator pauses between floors 4 and 5.',
          category_id: gvCat('Elevators & Electrical'),
          priority: 'high',
          status: 'under_review',
          location_detail: 'Tower A Service Lift',
          reported_by: uids.priya,
          assigned_to: uids.rohan,
        },
        {
          organization_id: gvOrg.id,
          reference_code: 'ISS-003',
          title: 'Parking lights not working',
          description: 'Four LED fixtures along Basement P2 bays remain dark after 7 PM.',
          category_id: gvCat('Elevators & Electrical'),
          priority: 'medium',
          status: 'open',
          location_detail: 'Basement P2',
          reported_by: uids.aarav,
        },
        {
          organization_id: gvOrg.id,
          reference_code: 'ISS-004',
          title: 'Waste collection delay',
          description: 'Morning dry-waste pickup in Wing C ran four hours behind schedule.',
          category_id: gvCat('Sanitation & Grounds'),
          priority: 'medium',
          status: 'resolved',
          location_detail: 'Wing C Utility Bay',
          reported_by: uids.priya,
          assigned_to: uids.neha,
          resolution_notes: 'Confirmed 07:30 AM contractor pickup schedule.',
          resolved_by: uids.rohan,
          resolved_at: new Date().toISOString(),
        },
        {
          organization_id: gvOrg.id,
          reference_code: 'ISS-005',
          title: 'Garden maintenance',
          description: 'Overgrown hedges near courtyard play lawn require trimming.',
          category_id: gvCat('Sanitation & Grounds'),
          priority: 'low',
          status: 'in_progress',
          location_detail: 'Central Courtyard Lawn',
          reported_by: uids.priya,
          assigned_to: uids.rohan,
        },
        {
          organization_id: gvOrg.id,
          reference_code: 'ISS-006',
          title: 'Security camera failure',
          description: 'North pedestrian gate CCTV feed offline after power fluctuation.',
          category_id: gvCat('Safety & Security'),
          priority: 'high',
          status: 'resolved',
          location_detail: 'North Gate',
          reported_by: uids.rohan,
          assigned_to: uids.rohan,
          resolution_notes: 'Replaced PoE injector and verified NVR recording.',
          resolved_by: uids.ananya,
          resolved_at: new Date().toISOString(),
        },
      ],
      { onConflict: 'organization_id,reference_code' }
    )
    .select('*');

  await admin.from('issues').upsert(
    [
      {
        organization_id: icOrg.id,
        reference_code: 'ISS-001',
        title: 'Auditorium projector overheating',
        description: 'HDMI input drops after 25 minutes during evening tech talks.',
        category_id: icCat('AV & Lab Equipment'),
        priority: 'high',
        status: 'in_progress',
        location_detail: 'Auditorium Hall 2',
        reported_by: uids.aarav,
        assigned_to: uids.sneha,
      },
      {
        organization_id: icOrg.id,
        reference_code: 'ISS-002',
        title: 'Festival registration desk Wi-Fi deadzone',
        description: 'Weak signal at South Atrium check-in tables.',
        category_id: icCat('Event Logistics'),
        priority: 'medium',
        status: 'open',
        location_detail: 'South Atrium',
        reported_by: uids.priya,
      },
    ],
    { onConflict: 'organization_id,reference_code' }
  );

  // 6. Initiatives & Tasks
  const { data: gvInit } = await admin
    .from('initiatives')
    .insert({
      organization_id: gvOrg.id,
      title: 'Society Cleanliness & Composting Drive',
      description: 'Waste segregation training and aerobic composter setup behind Wing D.',
      category: 'Sustainability',
      status: 'active',
      coordinator_id: uids.rohan,
      created_by: uids.ananya,
    })
    .select('*')
    .single();

  const { data: icInit } = await admin
    .from('initiatives')
    .insert({
      organization_id: icOrg.id,
      title: 'TechVista Annual Technical Festival',
      description: 'Coordinate hackathon judging, hardware booths, and student volunteers.',
      category: 'Technical Festival',
      status: 'active',
      coordinator_id: uids.sneha,
      created_by: uids.aditya,
    })
    .select('*')
    .single();

  if (gvInit && gvIssues?.[0]) {
    await admin.from('tasks').upsert(
      [
        {
          organization_id: gvOrg.id,
          reference_code: 'TASK-001',
          title: 'Inspect Block B vertical riser valve & seal joint',
          status: 'in_progress',
          priority: 'urgent',
          issue_id: gvIssues[0].id,
          assigned_to: uids.rohan,
          created_by: uids.ananya,
        },
        {
          organization_id: gvOrg.id,
          reference_code: 'TASK-002',
          title: 'Install compost bin signage in Wing A & B',
          status: 'completed',
          priority: 'medium',
          initiative_id: gvInit.id,
          assigned_to: uids.priya,
          created_by: uids.rohan,
          approved_by: uids.rohan,
          completed_at: new Date().toISOString(),
        },
      ],
      { onConflict: 'organization_id,reference_code' }
    );
  }

  if (icInit) {
    await admin.from('tasks').upsert(
      [
        {
          organization_id: icOrg.id,
          reference_code: 'TASK-001',
          title: 'Finalize hackathon judging rubric',
          status: 'completed',
          priority: 'high',
          initiative_id: icInit.id,
          assigned_to: uids.priya,
          created_by: uids.aditya,
          approved_by: uids.aditya,
          completed_at: new Date().toISOString(),
        },
        {
          organization_id: icOrg.id,
          reference_code: 'TASK-002',
          title: 'Assign volunteer shift schedule for TechVista',
          status: 'in_review',
          priority: 'medium',
          initiative_id: icInit.id,
          assigned_to: uids.aarav,
          created_by: uids.sneha,
        },
      ],
      { onConflict: 'organization_id,reference_code' }
    );
  }

  // 7. Announcements
  await admin.from('announcements').insert([
    {
      organization_id: gvOrg.id,
      title: 'Scheduled Water Line Isolation in Block B',
      content: 'Block B main riser valves will be isolated for 90 minutes to finalize ISS-001 repair.',
      status: 'published',
      is_pinned: true,
      author_id: uids.ananya,
      published_by: uids.ananya,
      published_at: new Date().toISOString(),
    },
    {
      organization_id: icOrg.id,
      title: 'TechVista Volunteer Briefing',
      content: 'All registered student volunteers please meet in Seminar Hall 1 on Friday at 4:30 PM.',
      status: 'published',
      is_pinned: true,
      author_id: uids.priya,
      published_by: uids.priya,
      published_at: new Date().toISOString(),
    },
  ]);

  console.log('[Seed] Completed GreenView Residency and Innovate College Club seeding.');
}

run().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
