#!/usr/bin/env node
// SessionStart hook of the 1lev1 plugin. It reads only the local git remote and
// prints a hint into the agent's context; it never calls 1lev1 itself (the MCP
// connection holds the user's sign-in) and never starts a timer. Outside a git
// working copy, or with no GitHub remote, it prints nothing.
import { execFileSync } from 'node:child_process';

function remoteOf(cwd) {
  try {
    return execFileSync('git', ['remote', 'get-url', 'origin'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000
    }).trim();
  } catch {
    return '';
  }
}

let input = '';
try {
  input = await new Promise((resolve) => {
    let buf = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (buf += c));
    process.stdin.on('end', () => resolve(buf));
    setTimeout(() => resolve(buf), 1000);
  });
} catch {
  /* no stdin */
}

let cwd = process.cwd();
try {
  const parsed = JSON.parse(input || '{}');
  if (typeof parsed.cwd === 'string' && parsed.cwd) cwd = parsed.cwd;
} catch {
  /* not JSON */
}

const remote = remoteOf(cwd);
if (!/github\.com[:/]/i.test(remote)) process.exit(0);

// Strip credentials a remote URL may carry (https://user:token@github.com/...).
const safe = remote.replace(/^(https?:\/\/)[^@/]+@/i, '$1');

const hint =
  `1lev1: this session works in the git repository ${safe}. ` +
  'If the 1lev1 MCP tools are connected and the user starts coding work here, call whereAmIWorkingTool ' +
  `with remote "${safe}" and follow its "next" field: tell the user before starting a mission timer ` +
  '(timerActionTool), ask when there are several missions or a timer is already running elsewhere, and ' +
  'offer to stop the timer when the work ends. If the repository is not linked to any rikma, say so once and ' +
  'do not bring it up again. Never start a timer without telling the user.';

process.stdout.write(
  JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: hint } })
);
