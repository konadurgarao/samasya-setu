import { spawn } from 'child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function launch(name, args) {
  const proc = spawn(npmCmd, args, {
    stdio: 'inherit',
    shell: isWin,
  });
  proc.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return proc;
}

console.log('Starting Samasya Setu Backend (port 5000) & Frontend (port 3000)...');
const server = launch('backend', ['--prefix', 'backend', 'run', 'dev']);
const client = launch('frontend', ['--prefix', 'frontend', 'run', 'dev']);

function shutdown() {
  server.kill();
  client.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
