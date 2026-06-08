/**
 * AlgoVisual — Resend SMTP Setup  (alternative to Brevo)
 * Run once with:  node configure-resend-smtp.mjs
 *
 * Resend free tier = 3 000 emails/month, 100/day, no domain required
 * for testing (uses onboarding@resend.dev as sender).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * GET YOUR FREE RESEND API KEY  (~2 minutes)
 * ─────────────────────────────────────────────────────────────────────────────
 *   1. Go to  https://resend.com/signup
 *      Sign up with the SAME email you want to test with (e.g. abdoelbouadani10@gmail.com)
 *      Confirm your email.
 *
 *   2. After login, open  https://resend.com/api-keys
 *      Click "Create API Key", give it any name, "Full access".
 *
 *   3. Copy the key (starts with re_…).  ⚠️  shown only once.
 *
 *   4. Add to .env:
 *         RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 *
 *   5. Re-run:  node configure-resend-smtp.mjs
 *
 * NOTE: while testing without a verified domain, Resend will deliver email
 *       only to the address you signed up with.  That's fine for development.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { readFileSync } from 'fs';
import { createTransport } from 'nodemailer';

const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const PAT          = env['SUPABASE_PAT'];
const RESEND_KEY   = env['RESEND_API_KEY'];
const PROJECT_REF  = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';
const SENDER       = env['RESEND_SENDER'] || 'onboarding@resend.dev';

if (!PAT?.startsWith('sbp_')) {
  console.error('❌  SUPABASE_PAT missing in .env'); process.exit(1);
}
if (!RESEND_KEY?.startsWith('re_')) {
  console.error(`
❌  RESEND_API_KEY is missing or invalid in .env.

Follow the instructions at the top of this file, then:
  1. Add to .env:   RESEND_API_KEY=re_xxxxxxxxxxxxxxxx
  2. Re-run:        node configure-resend-smtp.mjs
`); process.exit(1);
}

async function testSmtp(port, secure) {
  const t = createTransport({
    host: 'smtp.resend.com', port, secure,
    auth: { user: 'resend', pass: RESEND_KEY },
    connectionTimeout: 10000, greetingTimeout: 5000,
  });
  return new Promise(r => t.verify(e => r(e ? e.message : null)));
}

async function mgmt(method, path, body) {
  const r = await fetch(`https://api.supabase.com/v1${path}`, {
    method,
    headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: r.ok, data: await r.json() };
}

console.log('\n📧  AlgoVisual — Resend SMTP Setup\n');

console.log('1️⃣  Testing Resend SMTP credentials…');
let workingPort = null;
for (const [port, secure, label] of [[465, true, 'SSL/TLS'], [587, false, 'STARTTLS']]) {
  process.stdout.write(`     • port ${port} (${label})… `);
  const e = await testSmtp(port, secure);
  if (!e) { console.log('✅'); workingPort = port; break; }
  console.log('❌ ' + e);
}
if (!workingPort) {
  console.error('\n❌  Resend rejected the API key — make sure you copied it correctly');
  console.error('   and that the Resend account email is verified.');
  process.exit(1);
}

console.log('2️⃣  Configuring Supabase to use Resend SMTP…');
const { ok, data } = await mgmt('PATCH', `/projects/${PROJECT_REF}/config/auth`, {
  smtp_host:           'smtp.resend.com',
  smtp_port:           String(workingPort),  // Supabase API expects string
  smtp_user:           'resend',
  smtp_pass:           RESEND_KEY,
  smtp_admin_email:    SENDER,
  smtp_sender_name:    'AlgoVisual',
  mailer_autoconfirm:  false,
  site_url:            'http://localhost:5173',
  uri_allow_list:      'http://localhost:5173/**',
  rate_limit_email_sent: 30,
});

if (!ok) {
  console.error('   ❌  Failed to update Supabase:', JSON.stringify(data));
  process.exit(1);
}
console.log('   ✅  smtp_host           → smtp.resend.com');
console.log(`   ✅  smtp_port           → ${workingPort}`);
console.log(`   ✅  smtp_admin_email    → ${SENDER}`);
console.log('   ✅  rate_limit_email_sent → 30/h');

console.log(`
✅  Done!

⚠️  Without a verified domain, Resend will only deliver email to the address
   you used to sign up.  Test with that one first.
   To send to other recipients, verify a domain at https://resend.com/domains.

Test it:
  1. npm run dev
  2. Register with the same email you used for Resend signup
  3. Check inbox + spam
`);
