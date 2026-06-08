import { readFileSync } from 'fs';
const env = {};
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const t = line.trim(); if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('='); if (i < 1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const PAT = env['SUPABASE_PAT'];
const PROJECT_REF = env['SUPABASE_PROJECT_REF'] || 'uuhpajzlxmaogjccoxjh';

// Postgres logs — pick the most recent ERROR
const q = `SELECT event_message, parsed.error_severity, parsed.timestamp
            FROM postgres_logs
            CROSS JOIN unnest(metadata) AS m
            CROSS JOIN unnest(m.parsed) AS parsed
            WHERE parsed.error_severity IN ('ERROR','FATAL','PANIC')
            ORDER BY timestamp DESC LIMIT 5`;
const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/analytics/endpoints/logs.all?sql=${encodeURIComponent(q)}`, {
  headers: { Authorization: 'Bearer ' + PAT },
});
console.log(JSON.stringify(await res.json(), null, 2));
