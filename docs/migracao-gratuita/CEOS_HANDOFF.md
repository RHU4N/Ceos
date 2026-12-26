# CEOS — handoff (26/12/2026)

**Veredito: migração incompleta.** A infraestrutura nova funciona e as calculadoras voltaram em
produção; login e tudo que depende de conta seguem fora do ar até a virada da LoginAPI.

## Pronto

- `ceos-mathapi`, `ceos-loginapi`, `ceos-iot` publicados; Blob privado com 12 imagens.
- Web de produção apontando para a MathAPI nova.
- Branch `feat/hospedagem-gratuita` com PR nos cinco repositórios.
- Teste publicado 19/19 e dead-letter verificado (banco `ceos_dev`).

## Depende do responsável pelo projeto

1. Login nos tenants Azure do CEOS:
   `az login --tenant eabe64c5-68f5-4a76-8301-9577a679e449` e
   `az login --tenant cf72e2bd-7a2b-4783-bdeb-39d57b07f76f`
   (ou criar no Atlas um usuário para `ceos_prod` e informar a URI num `.env` local).
2. Revisar no Atlas a lista de acesso: a Vercel não tem IP fixo, então a proteção é a credencial
   forte e de privilégio mínimo.
3. Reenviar o firmware ao projeto Wokwi público depois da virada.
4. Autorizar a integração dos PRs.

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

- O login Azure de parte das assinaturas depende de contas institucionais (curso concluído).
- O APK antigo aponta para a Azure e para de funcionar; é preciso instalar o 1.0.5.
- Uma cota estourada no Hobby pausa todos os projetos da conta.

## Como continuar

Ler este arquivo e `CEOS_DEPLOYMENT_GUIDE.md`. Projetos Vercel no time `rhu4ns-projects`.
