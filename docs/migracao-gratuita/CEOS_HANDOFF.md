# CEOS — handoff (26/12/2026)

**Veredito: virada concluída em 26/12/2026.** Web, LoginAPI (banco `ceos_prod`), MathAPI e IoT
rodam na Vercel; o APK 1.0.5 está publicado. A Azure ainda não foi removida.

## Feito

- PRs integrados nos cinco repositórios; teste publicado 19/19 com banco `ceos_dev`, antes da troca.
- Backup do `ceos_prod` feito antes da troca, com checksum, fora dos repositórios.
- Chaves novas de JWT, de serviço e da função; todos precisam entrar de novo.
- A assinatura `beca3b3d…` está desativada: configurações e imagens antigas não puderam ser lidas.

## Homologação em produção (26/12/2026, contas descartáveis já excluídas)

- API e IoT: 19/19 etapas. Web publicada: 18/18 (cadastro, login, calculadoras, histórico, favoritos,
  função personalizada, IoT pela tela).
- APK 1.0.5 no emulador: cadastro, login, 12 calculadoras com histórico, favoritos, função
  personalizada e IoT.
- Wokwi com o firmware novo (sem salvar o projeto): TLS, associação, botão e leitura sob demanda.
- Contagens de usuários, dispositivos, medições e históricos iguais antes e depois.
- Observado na Web com sessão aberta: digitar no instante em que a calculadora abre pode falhar;
  causa não investigada.

## Pendências

1. Salvar o firmware novo no projeto Wokwi (conteúdo em `ceos_firmware.py`; ver o README do firmware
   no `ceos-mensageria`).
2. Testar o APK em um celular físico.
3. Trocar a credencial do Atlas de produção (é a mesma do desenvolvimento) por uma exclusiva.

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
