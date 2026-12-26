# CEOS — implantação e virada

## Variáveis (somente nomes)

- `ceos-loginapi`: `NODE_ENV`, `MONGO_URI`, `MONGODB_DATABASE`, `JWT_SECRET`, `CORS_ORIGIN`,
  `CEOS_SERVICE_KEY`, `CEOS_IOT_COMMANDS_ENABLED`, `CEOS_IOT_DISPATCH_MODE=inline`,
  `NODEJS_HELPERS=0`, `SITE_ASSETS_PROVIDER=vercel-blob`, `BLOB_READ_WRITE_TOKEN` (criada ao ligar o store).
  Opcionais: `CEOS_DEVICE_OWNERS`, `JWT_EXPIRY_*`.
- `ceos-iot`: `CEOS_BACKEND_URL`, `CEOS_SERVICE_KEY`, `CEOS_FUNCTION_KEY`.
- `ceos` (Web): `REACT_APP_API_MATH_URL`, `REACT_APP_API_LOGIN_URL=/api/login`.

## Virada da LoginAPI (concluída em 26/12/2026)

`ceos-loginapi` em Production usa `MONGODB_DATABASE=ceos_prod`. Para voltar atrás, promova na Vercel
um deployment anterior; os anteriores à virada apontam para `ceos_dev`, então servem só para teste.

Teste publicado (somente com banco de desenvolvimento):
`LOGIN_URL=… IOT_URL=… MATH_URL=… WEB_ORIGIN=… node scripts/smoke-hosted.cjs`.

Deploy manual: `vercel deploy --prod` na raiz de cada repositório (o `ceos-iot` usa Root Directory `functions`).
