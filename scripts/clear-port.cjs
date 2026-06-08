/**
 * Kills any process already listening on PORT (default 5173).
 * Works on Windows (taskkill) and Unix (kill).
 * Run automatically via the "predev" npm script before `vite` starts.
 */
const { execSync } = require('child_process');

const PORT = process.env.VITE_PORT || 5173;

try {
  if (process.platform === 'win32') {
    // Find PIDs listening on the port, then kill them
    const out = execSync(
      `netstat -ano | findstr :${PORT} | findstr LISTENING`,
      { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }
    );
    const pids = [...new Set(
      out.trim().split('\n')
         .map(l => l.trim().split(/\s+/).pop())
         .filter(Boolean)
    )];
    for (const pid of pids) {
      try {
        execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
        console.log(`[predev] Killed stale process PID ${pid} on port ${PORT}`);
      } catch (_) { /* already dead */ }
    }
  } else {
    // macOS / Linux
    execSync(`lsof -ti tcp:${PORT} | xargs kill -9`, { stdio: 'ignore' });
    console.log(`[predev] Freed port ${PORT}`);
  }
} catch (_) {
  // No process was using the port — nothing to do
}
