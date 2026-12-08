/**
 * Generic SFTP Deployment Script (Reads all server settings from environment variables)
 * Usage:
 *   DEPLOY_HOST="your.server.ip" DEPLOY_USER="root" DEPLOY_PASS="***" DEPLOY_PATH="/var/www/ai-devsetup-hub" npm run deploy
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { Client } from 'ssh2';

const HOST = process.env.DEPLOY_HOST;
const PORT = Number(process.env.DEPLOY_PORT || 22);
const USER = process.env.DEPLOY_USER || 'root';
const PASS = process.env.DEPLOY_PASS;
const REMOTE_PATH = process.env.DEPLOY_PATH || '/var/www/ai-devsetup-hub';

if (!HOST || !PASS) {
  console.error(
    'Missing required environment variables: DEPLOY_HOST and DEPLOY_PASS.\n' +
      'Example (PowerShell):\n' +
      '  $env:DEPLOY_HOST="203.0.113.10"; $env:DEPLOY_PASS="your-password"; npm run deploy'
  );
  process.exit(1);
}

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const tmpZip = path.join(rootDir, 'node_modules', '.tmp-deploy.zip');

if (!fs.existsSync(distDir)) {
  execSync('npm run build', { stdio: 'inherit' });
}

fs.mkdirSync(path.dirname(tmpZip), { recursive: true });
if (fs.existsSync(tmpZip)) fs.unlinkSync(tmpZip);

execSync(
  `powershell -NoProfile -Command "Compress-Archive -Path '${distDir}\\*' -DestinationPath '${tmpZip}' -Force"`,
  { stdio: 'inherit' }
);

const conn = new Client();
conn
  .on('ready', () => {
    console.log(`Connected to ${HOST}, uploading dist bundle to ${REMOTE_PATH} ...`);
    conn.sftp((err, sftp) => {
      if (err) throw err;
      sftp.fastPut(tmpZip, '/tmp/ai-devsetup-hub-dist.zip', (putErr) => {
        if (putErr) throw putErr;
        const cmd = [
          `mkdir -p "${REMOTE_PATH}"`,
          `python3 -c "import zipfile; zipfile.ZipFile('/tmp/ai-devsetup-hub-dist.zip').extractall('${REMOTE_PATH}')"`,
          `rm -f /tmp/ai-devsetup-hub-dist.zip`,
        ].join(' && ');
        conn.exec(cmd, (execErr, stream) => {
          if (execErr) throw execErr;
          stream.on('close', (code) => {
            if (fs.existsSync(tmpZip)) fs.unlinkSync(tmpZip);
            console.log(code === 0 ? 'Deployment finished successfully!' : `Remote exit code: ${code}`);
            conn.end();
          });
        });
      });
    });
  })
  .connect({ host: HOST, port: PORT, username: USER, password: PASS });
