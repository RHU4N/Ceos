const { defineConfig } = require('cypress');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Serve o build-cypress/ (gerado por `npm run cy:build`) com fallback de SPA.
// As APIs apontam para 127.0.0.1:18080/18081 e são respondidas por cy.intercept nos testes.
const ROOT = path.join(__dirname, 'build-cypress');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon' };

function startStaticServer() {
  if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
    throw new Error('build-cypress/ não encontrado: rode `npm run cy:build` antes do Cypress.');
  }
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    let file = path.normalize(path.join(ROOT, urlPath));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

module.exports = defineConfig({
  video: false,
  screenshotOnRunFailure: false,
  viewportWidth: 1280,
  viewportHeight: 800,
  e2e: {
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    async setupNodeEvents(on, config) {
      if (process.env.CYPRESS_BASE_URL) return config;
      const server = await startStaticServer();
      on('after:run', () => new Promise((resolve) => server.close(resolve)));
      config.baseUrl = `http://127.0.0.1:${server.address().port}`;
      return config;
    },
  },
});
