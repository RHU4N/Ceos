# CEOS — auditoria de nuvem (2026-12-26)

## Estado encontrado

| Serviço | Onde | Estado em 26/12/2026 |
|---|---|---|
| Web (React) | Vercel Hobby, projeto `ceos` | no ar |
| LoginAPI | Azure App Service (plano Linux B1, 2 instâncias em 21/11) | **parada** (403 "Web App - Unavailable"); causa não verificada |
| MathAPI | mesmo plano B1 | **parada** (403) |
| Produtor/consumidor IoT | Azure Functions Flex + Storage Queue (assinatura Fatec) | página raiz responde 200; fila não inspecionada |
| Imagens do site | Azure Blob, 12 arquivos, container privado | não acessado (login expirado) |
| Banco | MongoDB Atlas (M0 segundo a documentação de 11/2026) | conexão ok com o banco de desenvolvimento |
| Monitoramento | Application Insights, testes web, alertas | não verificado |

## Acesso

Os tokens do Azure CLI das três assinaturas ligadas ao CEOS expiraram (acesso condicional).
A assinatura SENAI é acessível e **não contém nenhum recurso do CEOS** (lista conferida em 26/12):
tem Rota Cultural, um App Service de laboratório e outro projeto. O consumo de R$ 185,87 dela em
dezembro, portanto, não é do CEOS. Não altere recursos dessa assinatura neste projeto.

Inventário detalhado anterior (21/11): `terraformAzureCeos/01-inventario` (fora dos repositórios).
