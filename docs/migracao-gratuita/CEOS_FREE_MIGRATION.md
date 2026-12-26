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
