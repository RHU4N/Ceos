# CEOS — matriz de paridade (26/12/2026)

"Publicado" = testado nos endereços da Vercel com banco de desenvolvimento e contas descartáveis
(`LoginAPICeos/scripts/smoke-hosted.cjs`, 19/19).

| Funcionalidade | Evidência | Situação |
|---|---|---|
| Cadastro, login Web (cookie) e Mobile (token), renovação, troca de senha | publicado | ok |
| Papéis e isolamento entre contas | publicado | ok (papel ADMIN não exercitado no ambiente publicado) |
| Histórico, favoritos, funções personalizadas | publicado | ok |
| Exclusão de conta em cascata | publicado + testes | ok |
| Calculadoras (MathAPI) | Postman 13/13 asserções; Jest 258/258 | ok; a Web publicada não foi percorrida tela a tela |
| IoT: cadastro, pareamento, código de associação, leitura remota, painel, notificações | publicado | ok |
| Produtor → fila → consumidor → banco, reenvio sem duplicar | publicado | ok (~6 s) |
| Retentativas e dead-letter | publicado | ok (5 tentativas, registro após 226 s) |
| Imagens privadas | publicado | ok |
| Aplicativo Android 1.0.5 | ver handoff | publicação pendente da virada |
| Firmware ESP32/Wokwi | testes locais (38, 5 pulados; circuito 2/2) | não testado no simulador/placa |
| Persistência após redeploy | dados no Atlas; redeploys feitos durante os testes | ok para o banco |
| Responsividade e identidade visual | código da interface não mudou | não retestado |

Automatizados: LoginAPI 231/231, mensageria 59/59, Web 300/300, MathAPI 258/258; workflows dos cinco PRs verdes. App: Jest 93/93 (duas falhas
intermitentes numa execução sob carga); a paridade de
`historyLabel.js` entre Web e App foi corrigida nesta branch.
