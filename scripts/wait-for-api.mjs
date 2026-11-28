import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';

const envPath = new URL('../../backend/.env', import.meta.url);
let backendPort = '5000';

if (fs.existsSync(envPath)) {
  const env = fs.readFileSync(envPath, 'utf8');
  backendPort = env.match(/^PORT\s*=\s*(\d+)/m)?.[1] || backendPort;
}

const target = process.env.VITE_API_TARGET || `http://127.0.0.1:${backendPort}`;
const healthUrl = new URL(`${target.replace(/\/$/, '')}/api/health`);
const client = healthUrl.protocol === 'https:' ? https : http;
const attempts = 60;

function isReady() {
  return new Promise((resolve) => {
    const request = client.get(healthUrl, { timeout: 2000 }, (response) => {
      response.resume();
      resolve(response.statusCode >= 200 && response.statusCode < 300);
    });
    request.on('timeout', () => request.destroy());
    request.on('error', () => resolve(false));
  });
}

let ready = false;
for (let attempt = 0; attempt < attempts; attempt += 1) {
  if (await isReady()) {
    ready = true;
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
}

if (ready) {
  console.log(`API is ready at ${target}`);
} else {
  console.warn(`API at ${target} is not ready. Start the backend with "npm run dev" in backend/.`);
}
