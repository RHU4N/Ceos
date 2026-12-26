# CEOS — migração para hospedagem gratuita

## Arquitetura

Antes: Web (Vercel) → LoginAPI/MathAPI (Azure App Service) → Atlas;
ESP32 → Azure Function → Storage Queue → Function → LoginAPI; imagens no Azure Blob.

Depois:

| Peça | Destino | Projeto Vercel | URL |
|---|---|---|---|
| Web | Vercel (sem mudança) | `ceos` | https://ceos-puce.vercel.app |
| LoginAPI | Vercel Functions (Express) | `ceos-loginapi` | https://ceos-loginapi.vercel.app |
| MathAPI | Vercel Functions (Express) | `ceos-mathapi` | https://ceos-mathapi.vercel.app |
| IoT: produtor e consumidor | Vercel Functions + Vercel Queues | `ceos-iot` (raiz `functions`) | https://ceos-iot.vercel.app |
| Imagens | Vercel Blob privado, servido pela LoginAPI | store `ceos-site-assets` | `/assets/site/:nome` |
| Banco | MongoDB Atlas atual | — | — |

As APIs continuam separadas, cada uma com deploy próprio. O código Azure continua no repositório e
os workflows de deploy Azure passaram a ser apenas manuais.

## Mudanças de comportamento

- Não há temporizador de 15 s: o despacho de leituras remotas roda quando o dispositivo consulta
  comandos ou o usuário lê solicitações/notificações. Sem ninguém consultando, expiração e
  notificações ficam para a próxima consulta.
- A fila "poison" virou a coleção de dead-letters (30 dias), gravada pela LoginAPI. Se a LoginAPI
  ficar fora, a mensagem segue retentando até expirar na fila (7 dias).
- Mensagens pendentes são entregues ao deployment que as publicou.
- O limite geral de requisições por IP é por instância; o de credenciais continua compartilhado no banco.
- Vercel Queues está em beta.

## Estado (26/12/2026)

Feito: código, deploy das três APIs/serviços, teste ponta a ponta com banco de desenvolvimento,
MathAPI já usada pela Web em produção.

Falta a virada da LoginAPI (ver o guia de implantação), que depende dos segredos de produção.

## Vercel Functions × Render Free (26/12/2026)

| Critério | Vercel Hobby | Render Free |
|---|---|---|
| Cold start medido (MathAPI, após 17 min sem tráfego) | 1,2 s | 21,5 s (documentação: cerca de 1 min) |
| Chamada aquecida medida (MathAPI, a partir do Brasil, antes de fixar a região) | ~0,23–0,40 s | ~0,30–0,91 s |
| Região perto do Atlas (São Paulo) | `gru1`: ida ao banco caiu de 116 ms para 2 ms | sem região no Brasil |
| Cota | 1 M invocações, 4 h de CPU, 360 GB-h, 100 GB | 750 h/mês **compartilhadas** por todos os serviços do workspace; 5 GB |
| Ao esgotar | pausa (até 30 dias), vale para a conta | serviços gratuitos suspensos até o mês seguinte |
| Conexões MongoDB | pool por instância reutilizada (`attachDatabasePool`) | pool único do processo |
| JWT | sem estado; igual nos dois | igual |
| Estado em memória | por instância | por instância, perdido ao dormir |
| Disco | efêmero/não persistente | efêmero |
| Temporizadores e filas | sem processo contínuo; Vercel Queues | processo dorme; sem fila gratuita própria para o fluxo IoT |
| IoT (ESP32 com timeout curto) | compatível | o despertar estoura o timeout do dispositivo |
| Web e Android | compatível | compatível, com espera longa na primeira chamada |
| Termos | uso não comercial | restrição não verificada |

Fontes: render.com/docs/free, render.com/pricing, vercel.com/docs/functions/limitations,
vercel.com/docs/plans/hobby e vercel.com/docs/fluid-compute.

**Escolha, serviço a serviço:**

- **LoginAPI → Vercel.** Depende do banco em São Paulo e atende login e IoT, sensíveis a latência.
- **MathAPI → Vercel.** Sem banco; o que pesa é o cold start. Observar a cota de CPU.
- **IoT → Vercel Queues.** O Render Free não oferece o fluxo produtor→fila→consumidor.

Render, Docker e Azure continuam possíveis com o mesmo código (`render.yaml`, `Dockerfile`,
`docker-compose.yml`, workflows Azure manuais). O `render.yaml` cobre as duas APIs; no Render e no
Docker use `CEOS_IOT_DISPATCH_MODE=inline`, pois não há temporizador externo. Manter um serviço Render
acordado com requisições artificiais não é usado aqui.

**Atenção:** os serviços antigos `LoginAPICeos` e `MathAPI` no Render têm deploy automático da
`master`. Integrar os PRs também os reimplanta, com as variáveis que já tiverem.
