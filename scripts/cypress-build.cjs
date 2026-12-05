// Build de produção para os testes Cypress, com destinos de API locais (interceptados no navegador).
// Nunca usa destinos hospedados e grava em build-cypress/ para não tocar no build/ de entrega.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const env = {
  ...process.env,
  BUILD_PATH: 'build-cypress',
  REACT_APP_API_MATH_URL: 'http://127.0.0.1:18080',
  REACT_APP_API_LOGIN_URL: 'http://127.0.0.1:18081',
  GENERATE_SOURCEMAP: 'false',
};
delete env.VERCEL;
const result = spawnSync(process.execPath, [path.join(__dirname, 'build.cjs')], { stdio: 'inherit', env });
process.exit(result.status ?? 1);
