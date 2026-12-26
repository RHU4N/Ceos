# CEOS — implantação e virada

## Variáveis (somente nomes)

- `ceos-loginapi`: `NODE_ENV`, `MONGO_URI`, `MONGODB_DATABASE`, `JWT_SECRET`, `CORS_ORIGIN`,
  `CEOS_SERVICE_KEY`, `CEOS_IOT_COMMANDS_ENABLED`, `CEOS_IOT_DISPATCH_MODE=inline`,
  `NODEJS_HELPERS=0`, `SITE_ASSETS_PROVIDER=vercel-blob`, `BLOB_READ_WRITE_TOKEN` (criada ao ligar o store).
  Opcionais: `CEOS_DEVICE_OWNERS`, `JWT_EXPIRY_*`.
- `ceos-iot`: `CEOS_BACKEND_URL`, `CEOS_SERVICE_KEY`, `CEOS_FUNCTION_KEY`.
- `ceos` (Web): `REACT_APP_API_MATH_URL`, `REACT_APP_API_LOGIN_URL=/api/login`.

## Virada da LoginAPI (pendente)

Hoje o estágio de produção de `ceos-loginapi` usa o banco **ceos_dev**. Não integre os PRs da Web
antes dos passos abaixo.

1. `az login` nos tenants do CEOS e copiar as configurações de produção do App Service
   (ou criar um usuário novo no Atlas para `ceos_prod`).
2. Gerar dump de `ceos_prod`.
3. Conferir a fila e a poison queue do Azure; processar ou registrar o que houver.
4. Trocar em `ceos-loginapi` (Production): `MONGO_URI`, `MONGODB_DATABASE`, `JWT_SECRET`,
   `CEOS_DEVICE_OWNERS`; gerar `CEOS_SERVICE_KEY` e `CEOS_FUNCTION_KEY` novas e atualizar os dois projetos.
5. Redeploy de `ceos-loginapi` e `ceos-iot`; conferir `/ready`.
6. Integrar os PRs (LoginAPI, MathAPI, mensageria, Web). Conferir login na Web.
7. Publicar o APK 1.0.5 e atualizar o firmware/Wokwi.
8. Desativar Azure.

Teste publicado (somente com banco de desenvolvimento):
`LOGIN_URL=… IOT_URL=… MATH_URL=… WEB_ORIGIN=… node scripts/smoke-hosted.cjs`.

Deploy manual: `vercel deploy --prod` na raiz de cada repositório (o `ceos-iot` usa Root Directory `functions`).
