// Demo data for guest/preview mode — mirrors real Supabase schema
export const DEMO_PARTICIPANTS = [
  {
    id: 'demo-p1',
    full_name: 'Liam Nguyen',
    display_name: 'Liam',
    user_type: 'participant',
    status: 'active',
    disability_type: 'Autism Spectrum Disorder',
    ndis_number: '430112987',
    age: 12,
    communication_level: 'AAC Level 2',
    email: 'liam.nguyen@demo.com',
    phone: '+61 412 345 678',
    dob: '2012-03-14',
    guardian_name: 'Mai Nguyen',
    guardian_phone: '+61 412 999 111',
    notes: 'Responds well to visual schedules. Prefers routine. Uses TapTalk for AAC.',
    avatar_color: 'from-violet-500 to-purple-600',
  },
  {
    id: 'demo-p2',
    full_name: 'Sophie Williams',
    display_name: 'Sophie',
    user_type: 'participant',
    status: 'active',
    disability_type: 'Cerebral Palsy',
    ndis_number: '430229841',
    age: 24,
    communication_level: 'AAC Level 3',
    email: 'sophie.w@demo.com',
    phone: '+61 413 567 890',
    dob: '2000-07-22',
    guardian_name: 'James Williams',
    guardian_phone: '+61 413 111 222',
    notes: 'Uses switch access. High-tech AAC user. Excellent communicator with support.',
    avatar_color: 'from-pink-500 to-rose-600',
  },
  {
    id: 'demo-p3',
    full_name: 'Ethan Torres',
    display_name: 'Ethan',
    user_type: 'participant',
    status: 'active',
    disability_type: 'Down Syndrome',
    ndis_number: '430334512',
    age: 18,
    communication_level: 'AAC Level 1',
    email: 'ethan.t@demo.com',
    phone: '+61 414 678 901',
    dob: '2006-11-05',
    guardian_name: 'Rosa Torres',
    guardian_phone: '+61 414 333 444',
    notes: 'Loves music and sport. Building vocabulary through picture-based AAC.',
    avatar_color: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'demo-p4',
    full_name: 'Amara Osei',
    display_name: 'Amara',
    user_type: 'participant',
    status: 'inactive',
    disability_type: 'Acquired Brain Injury',
    ndis_number: '430441203',
    age: 35,
    communication_level: 'AAC Level 2',
    email: 'amara.o@demo.com',
    phone: '+61 415 789 012',
    dob: '1989-04-18',
    guardian_name: null,
    guardian_phone: null,
    notes: 'Self-managed NDIS plan. Building communication skills post-injury.',
    avatar_color: 'from-amber-500 to-orange-600',
  },
];

export const DEMO_ROUTINES = [
  { id: 'demo-r1', name: 'Morning Routine', time_of_day: 'Morning', is_active: true, participant_id: 'demo-p1', steps: ['Wake up', 'Brush teeth', 'Get dressed', 'Eat breakfast', 'Pack bag'] },
  { id: 'demo-r2', name: 'School Arrival', time_of_day: 'Morning', is_active: true, participant_id: 'demo-p1', steps: ['Enter classroom', 'Put bag away', 'Say good morning', 'Sit down', 'Check schedule'] },
  { id: 'demo-r3', name: 'Therapy Session Prep', time_of_day: 'Afternoon', is_active: true, participant_id: 'demo-p2', steps: ['Arrive at therapy', 'Greet therapist', 'Set up device', 'Practice phrases'] },
  { id: 'demo-r4', name: 'Bedtime Routine', time_of_day: 'Evening', is_active: false, participant_id: 'demo-p3', steps: ['Shower', 'Pyjamas', 'Story time', 'Lights out'] },
];

export const DEMO_COMMS = [
  { id: 'demo-c1', participant_id: 'demo-p1', phrase: 'I want water', board: 'Basic Needs', created_at: new Date(Date.now() - 600000).toISOString() },
  { id: 'demo-c2', participant_id: 'demo-p1', phrase: 'I need help', board: 'Feelings', created_at: new Date(Date.now() - 1200000).toISOString() },
  { id: 'demo-c3', participant_id: 'demo-p2', phrase: 'I feel happy', board: 'Feelings', created_at: new Date(Date.now() - 1800000).toISOString() },
  { id: 'demo-c4', participant_id: 'demo-p3', phrase: 'Let\'s play', board: 'Social', created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 'demo-c5', participant_id: 'demo-p1', phrase: 'More please', board: 'Basic Needs', created_at: new Date(Date.now() - 7200000).toISOString() },
];

export const DEMO_BOARDS = [
  { id: 'demo-b1', name: 'Basic Needs', participant_id: 'demo-p1', is_active: true, cell_count: 12 },
  { id: 'demo-b2', name: 'Feelings', participant_id: 'demo-p1', is_active: true, cell_count: 8 },
  { id: 'demo-b3', name: 'Food & Drink', participant_id: 'demo-p2', is_active: true, cell_count: 16 },
  { id: 'demo-b4', name: 'School Vocabulary', participant_id: 'demo-p3', is_active: true, cell_count: 20 },
];

export const DEMO_GOALS = [
  { id: 'demo-g1', participant_id: 'demo-p1', title: 'Use 5 new AAC phrases per week', category: 'communication', status: 'active', progress: 60, target_date: '2026-12-01' },
  { id: 'demo-g2', participant_id: 'demo-p1', title: 'Complete morning routine independently', category: 'daily_living', status: 'active', progress: 80, target_date: '2026-09-01' },
  { id: 'demo-g3', participant_id: 'demo-p2', title: 'Initiate 3 conversations per session', category: 'social', status: 'achieved', progress: 100, target_date: '2026-06-01' },
  { id: 'demo-g4', participant_id: 'demo-p3', title: 'Learn 10 new vocabulary symbols', category: 'communication', status: 'active', progress: 40, target_date: '2026-10-01' },
];

export const DEMO_INCIDENTS = [
  {
    id: 'demo-i1', participant_id: 'demo-p1', participant_name: 'Liam Nguyen',
    incident_type: 'Communication Breakdown', severity: 'medium',
    description: 'Liam became distressed when his AAC device battery died during class. Unable to communicate needs for ~10 minutes.',
    immediate_actions: 'Charged device immediately. Used picture cards as backup. Notified parents.',
    status: 'closed', reported_to_ndis: false,
    occurred_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    reported_by_name: 'Demo User',
  },
  {
    id: 'demo-i2', participant_id: 'demo-p2', participant_name: 'Sophie Williams',
    incident_type: 'Behavioural Incident', severity: 'low',
    description: 'Sophie refused therapy session and became agitated. Session rescheduled.',
    immediate_actions: 'De-escalation. Offered choice of activity. Contacted speech therapist.',
    status: 'open', reported_to_ndis: false,
    occurred_at: new Date(Date.now() - 86400000).toISOString(),
    reported_by_name: 'Demo User',
  },
];

export const DEMO_ALERTS = [];

export const DEMO_SUPPORT_PLANS = [
  {
    id: 'demo-sp1', participant_id: 'demo-p1', participant_name: 'Liam Nguyen',
    plan_start: '2026-01-01', plan_end: '2026-12-31',
    funding_type: 'NDIA Managed', total_funding: 35000,
    goals_summary: 'Communication, social skills, daily living independence',
    status: 'active',
  },
];