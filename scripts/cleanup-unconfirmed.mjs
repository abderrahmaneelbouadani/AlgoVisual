/**
 * One-shot cleanup: confirms every pending auth.users row so legacy signups
 * (from the broken-Resend window) become usable on the next login attempt.
 *
 * Run:  node scripts/cleanup-unconfirmed.mjs
 */
import { readFileSync } from 'fs';

const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const PAT = env['SUPABASE_PAT'];
const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';

const SQL = `
UPDATE auth.users
   SET email_confirmed_at = NOW()
 WHERE email_confirmed_at IS NULL
 RETURNING id, email;
`;

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
const out = await res.json();
if (!res.ok) { console.error('❌ Cleanup failed:', out); process.exit(1); }
console.log(`✅ Confirmed ${Array.isArray(out) ? out.length : 0} pending account(s).`);
if (Array.isArray(out) && out.length) console.log(out.map(r => r.email).join('\n'));
