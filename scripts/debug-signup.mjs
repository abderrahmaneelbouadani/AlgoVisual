/**
 * Diagnostic — lists the last 10 auth.users rows so we can see exactly what
 * supabase.auth.signUp() is producing (or failing to produce).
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
SELECT id, email, email_confirmed_at, created_at,
       (encrypted_password IS NOT NULL) AS has_password
  FROM auth.users
 ORDER BY created_at DESC
 LIMIT 10;
`;

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
const out = await res.json();
console.log(JSON.stringify(out, null, 2));
