# CEOS — matriz de paridade (26/12/2026, revisada em 28/12/2026)

"Publicado" = testado nos endereços da Vercel com banco de desenvolvimento e contas descartáveis
(`LoginAPICeos/scripts/smoke-hosted.cjs`, 19/19).

| Funcionalidade | Evidência | Situação |
|---|---|---|
| Cadastro, login Web (cookie) e Mobile (token), renovação, troca de senha | publicado | ok |
| Papéis e isolamento entre contas | publicado | ok (papel ADMIN não exercitado no ambiente publicado) |
| Histórico, favoritos, funções personalizadas | publicado | ok |
| Exclusão de conta em cascata | publicado + testes | ok |
| Calculadoras (MathAPI) | Postman 13/13 asserções; Jest 258/258 | ok; Web publicada percorrida tela a tela após a virada |
| IoT: cadastro, pareamento, código de associação, leitura remota, painel, notificações | publicado | ok |
| Produtor → fila → consumidor → banco, reenvio sem duplicar | publicado | ok (~6 s) |
| Retentativas e dead-letter | publicado | ok (5 tentativas, registro após 226 s) |
| Imagens privadas | publicado | ok |
| Aplicativo Android 1.0.5 | publicado; testado no emulador após a virada | ok (celular físico não testado) |
| Firmware ESP32/Wokwi | testes locais e simulador Wokwi após a virada | ok (placa física não testada) |
| Persistência após redeploy | dados no Atlas; redeploys feitos durante os testes | ok para o banco |
| Responsividade e identidade visual (Web) | 19 rotas publicadas em 360 px e 1366 px (28/12) | ok: sem rolagem lateral, imagem quebrada ou erro de página |

Automatizados: LoginAPI 231/231, mensageria 59/59, Web 300/300, MathAPI 258/258; workflows dos cinco PRs verdes. App: Jest 93/93 (duas falhas
intermitentes numa execução sob carga); a paridade de
`historyLabel.js` entre Web e App foi corrigida nesta branch.
