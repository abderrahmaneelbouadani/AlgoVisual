import { readFileSync } from 'fs';

const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const SK = env['SUPABASE_SERVICE_KEY'];
const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';
const ENDPOINT = `https://${PROJECT_REF}.supabase.co/auth/v1/admin/users`;
const HEADERS = { Authorization: 'Bearer ' + SK, apikey: SK };

const list = await (await fetch(ENDPOINT, { headers: HEADERS })).json();
const targets = list.users.filter(u => u.email !== 'admin@algovisual.app');
console.log('Deleting', targets.length, 'non-admin users…');
for (const u of targets) {
  const r = await fetch(ENDPOINT + '/' + u.id, { method: 'DELETE', headers: HEADERS });
  console.log(' ', r.ok ? '✅' : '❌ ' + r.status, u.email);
}

const after = await (await fetch(ENDPOINT, { headers: HEADERS })).json();
console.log('\nRemaining users:', after.users.length);
after.users.forEach(u => console.log(' ', u.email));
