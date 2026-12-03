const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const services = [
  { name: 'server', dir: path.join(rootDir, 'server'), color: '\x1b[36m' },
  { name: 'client', dir: path.join(rootDir, 'client'), color: '\x1b[33m' },
];

const resetColor = '\x1b[0m';
const useColor = Boolean(process.stdout.isTTY);

/**
 * Verifies that dependencies are installed in both subprojects before starting.
 */
function ensureDependenciesInstalled() {
  const missing = services
    .filter((svc) => !fs.existsSync(path.join(svc.dir, 'node_modules')))
    .map((svc) => svc.name);

  if (missing.length > 0) {
    console.error(
      `Missing node_modules in: ${missing.join(', ')}. Run "npm run install:all" first.`
    );
    process.exit(1);
  }
}

/**
 * Streams output line-by-line with a service label while preserving readability.
 */
function forwardStream(stream, target, label) {
  let buffer = '';
  stream.on('data', (chunk) => {
    // Strip screen-clearing ANSI sequences (such as Vite's) so combined logs stay visible.
    const text = chunk.toString('utf8').replace(/\x1b\[[23]J|\x1b\[H|\x1bc/g, '');
    buffer += text;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`${label} ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${label} ${buffer}\n`);
      buffer = '';
    }
  });
}

/**
 * Sends a signal to an entire child process group so nested watchers and Vite exit cleanly.
 */
function terminateChild(child, signal) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) {
    return;
  }
  try {
    if (isWindows) {
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
    } else {
      process.kill(-child.pid, signal);
    }
  } catch (err) {
    if (err.code !== 'ESRCH') {
      throw err;
    }
  }
}

function main() {
  ensureDependenciesInstalled();

  const children = [];
  let shuttingDown = false;
  let exitCode = 0;
  let closedCount = 0;

  function shutdown(reasonCode = 0) {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    exitCode = reasonCode;

    for (const child of children) {
      terminateChild(child, 'SIGTERM');
    }

    const forceKillTimer = setTimeout(() => {
      for (const child of children) {
        terminateChild(child, 'SIGKILL');
      }
      process.exit(exitCode);
    }, 3000);
    forceKillTimer.unref();
  }

  for (const svc of services) {
    const label = useColor ? `${svc.color}[${svc.name}]${resetColor}` : `[${svc.name}]`;
    const child = spawn(npmCmd, ['--prefix', svc.dir, 'run', 'dev'], {
      cwd: rootDir,
      detached: !isWindows,
      shell: isWindows,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    });

    forwardStream(child.stdout, process.stdout, label);
    forwardStream(child.stderr, process.stderr, label);

    child.once('error', (err) => {
      console.error(`${label} failed to start: ${err.message}`);
      shutdown(1);
    });

    child.once('exit', (code) => {
      if (!shuttingDown) {
        const failed = code !== null && code !== 0;
        if (failed) {
          console.error(`${label} exited unexpectedly (code ${code}). Stopping all services...`);
          shutdown(code);
        } else {
          shutdown(0);
        }
      }
    });

    child.once('close', () => {
      closedCount += 1;
      if (closedCount === services.length) {
        process.exit(exitCode);
      }
    });

    children.push(child);
  }

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
}

main();
