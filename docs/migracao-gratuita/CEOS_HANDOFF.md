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
4. Trocar a chave do storage `stceosiotv0kc1f`, que apareceu em uma saída de terminal.

## Azure a desativar depois da virada (nada foi alterado)

Assinatura `beca3b3d…`, grupo `rg-ceos-a02`:
- reversível: parar `loginapi-ceos` e `mathapi-ceos`; desativar testes web e alertas;
- continua cobrando parado: plano `asp-ceos-a02` (B1) — excluir ou mudar para F1;
  testes web/alertas; Application Insights e Log Analytics (ingestão); `saceos02` (armazenamento);
- grupo `rg-pi-iot` (legado): há um action group usado por um alerta do CEOS; revisar antes.

Assinatura `5d7cede1…`, grupo `rg-ceos-iot-v0kc1f`: desativar a Function `func-ceos-iot-v0kc1f`
(tem temporizador a cada 15 s) depois de esvaziar as filas; storage associado continua cobrando.

Nunca excluir banco, storage ou resource group sem confirmação específica. Não mexer na
assinatura SENAI nem no projeto Vercel `ceos-b`.

## Riscos

- Uma cota estourada no Hobby pausa todos os projetos da conta.
- O monitoramento agendado do GitHub é desligado após 60 dias sem atividade no repositório.
- Não há equivalente aos alertas de erro 5xx do Application Insights; os logs do Hobby duram pouco.

## Como continuar

Ler este arquivo e `CEOS_DEPLOYMENT_GUIDE.md`. Projetos Vercel no time `rhu4ns-projects`.
