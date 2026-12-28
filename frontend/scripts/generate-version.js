const fs = require('fs');
const path = require('path');

const now = new Date();
const buildId = now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
const payload = {
  version: '6.0.0',
  buildId,
  builtAt: now.toISOString()
};

const publicDir = path.join(__dirname, '..', 'public');
const envDir = path.join(__dirname, '..', 'src', 'environments');
fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(envDir, { recursive: true });

fs.writeFileSync(
  path.join(publicDir, 'version.json'),
  JSON.stringify(payload, null, 2) + '\n',
  'utf8'
);

fs.writeFileSync(
  path.join(envDir, 'build-info.ts'),
  `export const BUILD_INFO = ${JSON.stringify(payload, null, 2)} as const;\n`,
  'utf8'
);

console.log(`[LedgerZing CacheBuster] Generated buildId: ${buildId}`);
