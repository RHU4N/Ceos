# CEOS — custos

## Antes (estimativa a preço de tabela, não é fatura)

App Service Basic B1 Linux, Chile Central: R$ 0,1397/hora (API pública de preços da Azure, 26/12).
2 instâncias × 730 h ≈ **R$ 204/mês**. Blob, Functions, filas, monitoramento e testes web não
foram quantificados. O custo real por recurso não pôde ser consultado (login Azure expirado).

## Depois

**R$ 0/mês** dentro das cotas abaixo, sem cartão cadastrado por este processo.

| Serviço | Cota gratuita | Ao exceder |
|---|---|---|
| Vercel Hobby | 1 M invocações, 4 h de CPU ativa, 360 GB-h, 100 GB de tráfego/mês | recurso pausado (pode levar 30 dias); vale para a conta toda |
| Vercel Queues | 1 M operações/mês | bloqueio |
| Vercel Blob | 1 GB, 10 mil leituras simples, 2 mil avançadas, 10 GB de saída | Blob bloqueado por 30 dias |
| Atlas M0 | 512 MB, 500 conexões, 100 ops/s | limitação/recusa; pausa após 30 dias sem conexão |

Fontes: vercel.com/docs (plans/hobby, queues/pricing, vercel-blob/usage-and-pricing) e
mongodb.com/docs/atlas/reference/free-shared-limitations. O plano Hobby é só para uso não comercial.

## Custo residual na Azure

Nada foi desligado nem excluído. Um App Service parado **continua cobrando** o plano. Só a exclusão
do plano (ou mudança para F1) encerra essa cobrança. Ver o handoff para a lista.
