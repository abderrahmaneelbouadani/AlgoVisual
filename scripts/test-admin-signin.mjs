import { readFileSync } from 'fs';
const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim(); if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('='); if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const ANON = env['VITE_SUPABASE_ANON_KEY'];
const URL  = env['VITE_SUPABASE_URL'];

// Compare password hash formats
const PAT = env['SUPABASE_PAT'];
const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';
const SQL = `
SELECT email, substring(encrypted_password, 1, 7) AS hash_prefix, length(encrypted_password) AS hash_len
  FROM auth.users ORDER BY created_at DESC LIMIT 6;
`;
const r1 = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + PAT, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: SQL }),
});
console.log('hashes:', JSON.stringify(await r1.json(), null, 2));
