/**
 * AlgoVisual — Supabase Setup Script
 */

import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

// ── Read .env manually (no dotenv dep needed) ────────────────────────────────
const env = {};
try {
  const lines = readFileSync('.env', 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;   // skip comments/blanks
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    const v = trimmed.slice(eqIdx + 1).trim();
    env[k] = v;
  }
} catch {
  console.error('❌ Cannot read .env file. Make sure you run this from the project root.');
  process.exit(1);
}

const SUPABASE_URL   = env['VITE_SUPABASE_URL'];
const SERVICE_KEY    = env['SUPABASE_SERVICE_KEY'];     // ← no VITE_ prefix
const ADMIN_EMAIL    = 'admin@algovisual.app';           // hard-coded, single admin
const ADMIN_PASSWORD = env['ADMIN_PASS'] || 'admin123'; // ← no VITE_ prefix
const ADMIN_ALIAS    = env['VITE_ADMIN_USER'] || 'admin';

// ── Validation ───────────────────────────────────────────────────────────────
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error(`
❌ Missing required variables in .env:

   VITE_SUPABASE_URL      — your Supabase project URL
   SUPABASE_SERVICE_KEY   — service_role key (NOT the anon key!)

To find your service role key:
  1. https://supabase.com/dashboard/project/_/settings/api
  2. Copy "service_role" (long JWT starting with eyJ…)
  3. Add to .env:  SUPABASE_SERVICE_KEY=<paste here>
  4. Re-run: node setup-supabase.mjs
`);
  process.exit(1);
}

if (ADMIN_PASSWORD === 'admin123') {
  console.warn('\n⚠️  Using default password "admin123". Set ADMIN_PASS=<strong-password> in .env for production!\n');
}

// ── Supabase admin client (service key bypasses all RLS) ─────────────────────
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ─────────────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n🚀 AlgoVisual — Supabase Setup\n');

  // ── 1. Create / update admin in Supabase Auth ────────────────────────────
  console.log('1️⃣  Configuring admin auth user…');
  const { data: existing } = await supabase.auth.admin.listUsers();
  const alreadyExists = existing?.users?.find(u => u.email === ADMIN_EMAIL);

  let adminUid;
  if (alreadyExists) {
    adminUid = alreadyExists.id;
    console.log('   ℹ️  Admin user already exists — updating password…');
    const { error } = await supabase.auth.admin.updateUserById(adminUid, {
      password:      ADMIN_PASSWORD,
      email_confirm: true,
    });
    if (error) { console.error('   ❌', error.message); process.exit(1); }
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email:          ADMIN_EMAIL,
      password:       ADMIN_PASSWORD,
      email_confirm:  true,   // admin account is pre-confirmed — no email needed
      user_metadata:  { full_name: 'Administrateur', role: 'admin' },
    });
    if (error) { console.error('   ❌ Failed to create admin:', error.message); process.exit(1); }
    adminUid = data.user.id;
    console.log('   ✅ Admin auth user created:', ADMIN_EMAIL);
  }

  // ── 2. Upsert admin profile row ──────────────────────────────────────────
  console.log('2️⃣  Upserting admin profile…');
  const { error: profileErr } = await supabase.from('profiles').upsert({
    id:        adminUid,
    full_name: 'Administrateur',
    email:     ADMIN_EMAIL,
    role:      'admin',
  }, { onConflict: 'id' });

  if (profileErr) {
    if (profileErr.message.includes('does not exist')) {
      console.error(`
   ❌ The "profiles" table does not exist yet.

   Run the SQL setup first:
   1. https://supabase.com/dashboard/project/uuhpajzlxmaogjccoxjh/sql/new
   2. Paste the contents of supabase_setup.sql and click "Run"
   3. Then re-run: node setup-supabase.mjs
`);
      process.exit(1);
    }
    console.error('   ❌ Profile error:', profileErr.message);
    process.exit(1);
  }
  console.log('   ✅ Admin profile set — role = admin');

  // ── 3. Verify ────────────────────────────────────────────────────────────
  console.log('3️⃣  Verifying…');
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', adminUid)
    .single();

  if (profile?.role === 'admin') {
    console.log(`   ✅ Verified: ${profile.full_name} / role=${profile.role}`);
  } else {
    console.error('   ❌ Could not verify admin profile.');
    process.exit(1);
  }

  console.log(`
✅ Setup complete!

Admin login:
   Email field : type "${ADMIN_ALIAS}"  (shorthand alias for ${ADMIN_EMAIL})
   Password    : (the value of ADMIN_PASS in your .env — never shown here for security)

📌 Remember to configure email confirmation in the Supabase dashboard:
   Authentication → Providers → Email → "Confirm email" → Enabled
   Authentication → URL Configuration → Site URL → http://localhost:5173
   Authentication → URL Configuration → Redirect URLs → http://localhost:5173/**

Start the app:
   npm run dev
`);
}

main().catch((e) => { console.error(e); process.exit(1); });
