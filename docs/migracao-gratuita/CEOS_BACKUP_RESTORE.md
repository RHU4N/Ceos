# CEOS — backup e restauração

- Banco: scripts em `ceos-mensageria/ops/mongo-backup` (dump cifrado e restauração isolada). O
  Atlas M0 não tem backup gerenciado. **Nenhum dump novo foi gerado nesta migração**; o banco não
  mudou de lugar. Gere um antes da virada.
- Imagens: cópias locais em `Ceos/public` enviadas ao Blob com SHA-256 conferido no envio. A
  igualdade com os arquivos do Azure Blob **não foi verificada**; compare antes de excluir o Azure.
- Infraestrutura Azure: `terraformAzureCeos` (HCL, exports de 21/11 e runbook).
- Segredos: não são versionados. Guarde `MONGO_URI`, `JWT_SECRET`, `CEOS_SERVICE_KEY` e
  `CEOS_FUNCTION_KEY` num cofre pessoal; a Vercel não os devolve.

## Recuperação

- Deploy ruim: `vercel rollback <url-do-deployment-anterior>` no projeto afetado.
- Web: antes da migração o deployment de produção era `ceos-klnr10f86-rhu4ns-projects.vercel.app`.
- Vercel suspensa ou cota esgotada: as APIs rodam com `docker compose up` em cada repositório;
  o Render Free (750 h/mês por workspace, dorme após 15 min) é a alternativa hospedada para as APIs.
- Atlas pausado: retomar no painel; restaurar o dump se necessário.
