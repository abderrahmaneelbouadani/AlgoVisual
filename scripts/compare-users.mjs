import { readFileSync } from 'fs';
const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim(); if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('='); if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const PAT = env['SUPABASE_PAT'];
const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';
const SQL = `
SELECT u.email, u.instance_id, u.aud, u.role, u.is_super_admin, u.is_sso_user, u.is_anonymous,
       u.raw_app_meta_data, u.raw_user_meta_data, u.email_confirmed_at,
       i.identity_data, i.provider, i.provider_id
  FROM auth.users u
  LEFT JOIN auth.identities i ON i.user_id = u.id
 ORDER BY u.created_at DESC
 LIMIT 6;
`;
const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
console.log(JSON.stringify(await res.json(), null, 2));
