const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const root = path.join(__dirname, '..');
const port = Number(process.env.PORT) || 3000;
const isWindows = process.platform === 'win32';
const cloudflared = isWindows
  ? path.join(root, 'tools', 'cloudflared.exe')
  : (process.env.CLOUDFLARED_PATH || 'cloudflared');

if (isWindows && !fs.existsSync(cloudflared)) {
  console.error('cloudflared.exe is missing. Run START_PUBLIC_WINDOWS.bat instead of this script.');
  process.exit(1);
}

let serverProcess;
let tunnelProcess;
let shuttingDown = false;
let publicUrl = null;

function logBlock(url) {
  console.log('\n============================================================');
  console.log(' PUBLIC MOVIE EXPLORER LINK');
  console.log('============================================================');
  console.log(url);
  console.log('============================================================');
  console.log('Anyone on the Internet can open this URL while this window');
  console.log('and your PC remain running and connected to the Internet.');
  console.log('The URL is temporary and can change the next time you start.');
  console.log('Press Ctrl+C to stop public access.');
  console.log('============================================================\n');
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    else if (process.platform === 'darwin') spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    else spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  } catch (_) {}
}

function parseTunnelOutput(text) {
  const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
  if (match && !publicUrl) {
    publicUrl = match[0];
    logBlock(publicUrl);
    openBrowser(publicUrl);
  }
}

function startTunnel() {
  console.log('\nStarting secure Cloudflare public tunnel...');
  tunnelProcess = spawn(cloudflared, ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'], {
    cwd: root,
    env: process.env,
    stdio: ['inherit', 'pipe', 'pipe']
  });
  tunnelProcess.stdout.on('data', chunk => {
    const text = chunk.toString();
    process.stdout.write(text);
    parseTunnelOutput(text);
  });
  tunnelProcess.stderr.on('data', chunk => {
    const text = chunk.toString();
    process.stderr.write(text);
    parseTunnelOutput(text);
  });
  tunnelProcess.on('exit', code => {
    if (!shuttingDown) {
      console.error(`\nPublic tunnel stopped${code !== null ? ` (exit code ${code})` : ''}.`);
      shutdown(1);
    }
  });
}

function waitForServer(attempt = 0) {
  const req = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 1000 }, res => {
    res.resume();
    if (res.statusCode === 200) return startTunnel();
    retry(attempt);
  });
  req.on('error', () => retry(attempt));
  req.on('timeout', () => { req.destroy(); retry(attempt); });
}

function retry(attempt) {
  if (attempt >= 29) {
    console.error('Server did not become ready. Check the error above.');
    return shutdown(1);
  }
  setTimeout(() => waitForServer(attempt + 1), 500);
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (tunnelProcess && !tunnelProcess.killed) tunnelProcess.kill();
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
  setTimeout(() => process.exit(exitCode), 300);
}

console.log('Starting Movie Explorer local server...');
serverProcess = spawn(process.execPath, ['server.js'], {
  cwd: root,
  env: { ...process.env, PUBLIC_TUNNEL: '1' },
  stdio: ['inherit', 'pipe', 'pipe']
});
serverProcess.stdout.on('data', chunk => process.stdout.write(chunk));
serverProcess.stderr.on('data', chunk => process.stderr.write(chunk));
serverProcess.on('exit', code => {
  if (!shuttingDown) {
    console.error(`Movie Explorer server stopped${code !== null ? ` (exit code ${code})` : ''}.`);
    shutdown(code || 1);
  }
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
process.on('exit', () => {
  if (tunnelProcess && !tunnelProcess.killed) tunnelProcess.kill();
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
});

waitForServer();
