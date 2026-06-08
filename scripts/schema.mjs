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
SELECT column_name, is_nullable, column_default, data_type
  FROM information_schema.columns
 WHERE table_schema='auth' AND table_name='users'
 ORDER BY ordinal_position;
`;
const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
console.log(JSON.stringify(await res.json(), null, 2));
