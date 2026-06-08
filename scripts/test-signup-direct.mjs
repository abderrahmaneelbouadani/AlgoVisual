/**
 * Smoke-test for public.signup_direct.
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

const testEmail = `signup-test-${Date.now()}@example.com`;
const SQL = `
SELECT public.signup_direct('${testEmail}', 'TestPass123!', 'Test User') AS user_id;
`;

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
const out = await res.json();
console.log('signup_direct result:', JSON.stringify(out, null, 2));

if (res.ok && Array.isArray(out) && out[0]?.user_id) {
  // Try to sign in via the public REST endpoint
  const ANON = env['VITE_SUPABASE_ANON_KEY'];
  const URL  = env['VITE_SUPABASE_URL'];
  const r2 = await fetch(`${URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: 'TestPass123!' }),
  });
  const r2j = await r2.json();
  console.log('signInWithPassword response:', JSON.stringify(r2j, null, 2));
}
