# CEOS — handoff (26/12/2026)

**Veredito: virada concluída em 26/12/2026.** Web, LoginAPI (banco `ceos_prod`), MathAPI e IoT
rodam na Vercel; o APK 1.0.5 está publicado. A Azure ainda não foi removida.

## Feito

- PRs integrados nos cinco repositórios; teste publicado 19/19 com banco `ceos_dev`, antes da troca.
- Backup do `ceos_prod` feito antes da troca, com checksum, fora dos repositórios.
- Chaves novas de JWT, de serviço e da função; todos precisam entrar de novo.
- A assinatura `beca3b3d…` está desativada: configurações e imagens antigas não puderam ser lidas.

## Pendências

1. Trocar a credencial do Atlas usada em produção (é a mesma do desenvolvimento) por uma exclusiva
   do `ceos_prod`, com leitura e escrita só nele.
2. Reenviar o firmware ao Wokwi/placa e parear o dispositivo se necessário.
3. Testar login, cadastro e histórico no APK em um aparelho.

## Azure (projeto agora é portfólio, só com hospedagem gratuita)

- `func-ceos-iot-v0kc1f`: parada em 26/12/2026 e chave do storage trocada. Para remover, excluir o
  grupo `rg-ceos-iot-v0kc1f` depois de confirmação específica.
- `rg-ceos-a02` e `rg-pi-iot`: assinatura desativada, somente leitura.
- Render: o serviço antigo da LoginAPI está suspenso (reversível).

## Riscos

- Sem uso por muito tempo, o Atlas M0 pode pausar o cluster; retome pelo painel antes de apresentar.
- Uma cota estourada no Hobby pausa todos os projetos da conta.
- O monitoramento agendado do GitHub é desligado após 60 dias sem atividade no repositório.
- Não há equivalente aos alertas de erro 5xx do Application Insights; os logs do Hobby duram pouco.

## Como continuar

Ler este arquivo e `CEOS_DEPLOYMENT_GUIDE.md`. Projetos Vercel no time `rhu4ns-projects`.
