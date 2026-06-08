/**
 * Turns OFF "Confirm email" for the project via Supabase Management API.
 * After this runs, supabase.auth.signUp() returns a session immediately and
 * never tries to send a confirmation email.
 */
import { readFileSync } from 'fs';
const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim(); if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('='); if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const PAT = env['SUPABASE_PAT'];
const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
  method: 'PATCH',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    mailer_autoconfirm: true,     // auto-confirms new signups, no email sent
  }),
});
const out = await res.json();
if (!res.ok) { console.error('❌ Auth config update failed:', out); process.exit(1); }
console.log('✅ mailer_autoconfirm =', out.mailer_autoconfirm);
