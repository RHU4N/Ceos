# CEOS: revisão geral, padronização e simplificação do IoT (03/12/2026)

Revisão dos cinco repositórios antes da apresentação de 05/12/2026. O objetivo foi evoluir o que já funcionava,
sem reconstruir: deixar regras de conta coerentes entre Web, app e API, padronizar estilos, corrigir problemas de
uso e, principalmente, simplificar o IoT para quem não é técnico.

Tudo o que aparece como **concluído** tem teste ou verificação registrada na seção 14. O que depende de hardware,
autorização ou custo está na seção 16.

## 1. Estado inicial

Commits de partida e resultado das verificações antes de qualquer mudança:

| Repositório | Commit inicial | Lint | Testes |
|---|---|---|---|
| Ceos (Web, CRA na Vercel) | `2366ed7` | ok | Jest 100/100 |
| CeosApp (Expo SDK 57) | `af3e7b0` | ok | node:test 35/35 |
| LoginAPICeos (Node/Express/MongoDB na Azure) | `edd91eb` | ok | Jest 167/167, integração 43/43 |
| MathAPI (Azure) | `a1d5b46` | ok | 204/204 |
| ceos-mensageria (firmware, Azure Functions) | `70c4033` | ok | Functions 40/40, firmware 38 ok (5 ignorados) |

Não havia PRs abertos elegíveis para merge. O PR #14 do ceos-mensageria, que desligava a verificação TLS, continua
recusado. O repositório `CeosB` é legado e não foi alterado.

## 2. Problemas encontrados

| Prioridade | Problema | Onde |
|---|---|---|
| P0 | `<input type="number">` sem `step`: a validação nativa do navegador bloqueava valores decimais como `2.5` em 8 calculadoras | Web |
| P0 | O teclado decimal do Android em pt-BR digita `2,5`, que virava `NaN` e era recusado em todas as calculadoras genéricas | App |
| P1 | O IoT misturava associação por código com uma tela "Configuração manual" que exigia JSON e token de pareamento | Web e app |
| P1 | Depois de reiniciar, o dispositivo pede um código novo, e o usuário precisava entender sozinho que devia escolher "Reconectar" | Web, app e API |
| P1 | Política de senha com composição obrigatória (maiúscula, número, símbolo), diferente entre Web, app e API | Todos |
| P1 | Telefone obrigatório no cadastro sem uso no sistema; erros sem indicar o campo | Web, app e API |
| P2 | Senha sem opção de mostrar; campos sem `autocomplete`; foco não ia para o campo com erro | Web e app |
| P2 | Sem página 404; título da aba igual em todas as páginas; `manifest.json` com nome padrão do CRA; sem `robots.txt` útil nem sitemap | Web |
| P2 | Bootstrap JS carregado de CDN sem Subresource Integrity | Web |
| P2 | Cores e espaçamentos repetidos em vários CSS, sem fonte única | Web |
| P2 | "Esqueci minha senha" com formulário desativado, sem rota na API | Web |
| P3 | Painel IoT exibia identificadores técnicos (`deviceId`, `sensorId`, `requestId`) e filtros com data ISO UTC (app) | Web e app |

## 3. Padrões escolhidos

- **A API é a fonte da verdade.** Web e app repetem as regras só para avisar antes do envio; a API valida de novo e
  devolve `error.field` para o cliente marcar o campo.
- **Senhas pela NIST SP 800-63B:** de 8 a 64 caracteres, no máximo 72 bytes UTF-8 (limite do bcrypt), sem regra de
  composição, bloqueio de senhas comuns e senha diferente do e-mail.
- **Design tokens em CSS custom properties** (`src/styles/tokens.css`), com aliases para os nomes antigos e
  mapeamento das variáveis `--bs-*` do Bootstrap.
- **Lógica fora da tela:** regras e decisões de apresentação em funções puras (`accountRules.js`,
  `presentation.js`, `pairingSelection`, `calculatorInput.js`), testáveis sem navegador.
- **Paridade Web/app por teste:** `presentation.js` é idêntico nos dois clientes, e `accountRules.js` só difere no
  cabeçalho. Um teste do app falha se divergirem.
- **Estado do IoT baseado em evidência:** "Conectado" depende do último contato real do aparelho, não do cadastro.
- **PRs pequenos por repositório**, merge commit (sem squash, sem force-push) e merge só com CI verde e o conjunto
  testado junto.

## 4. Alterações realizadas

| Repositório | PR | O que mudou |
|---|---|---|
| LoginAPICeos | [#30](https://github.com/RHU4N/LoginAPICeos/pull/30) | `AccountRules` (nome, e-mail, telefone opcional, senha NIST); `ValidationError` com `field`; DTOs normalizam nome e e-mail |
| LoginAPICeos | [#31](https://github.com/RHU4N/LoginAPICeos/pull/31) | Reconhece o aparelho que reiniciou (`hardwareId`, comparado só dentro da conta do usuário): `recognizedDeviceId` e `reconnectable[].recognized` |
| Ceos | [#26](https://github.com/RHU4N/Ceos/pull/26) | `tokens.css`; fluxo IoT em uma tela (simulador ou dispositivo → código → confirmação); "Configuração manual" removida; estado vazio; detalhes técnicos recolhidos; atalho para o ponto de orvalho |
| Ceos | [#27](https://github.com/RHU4N/Ceos/pull/27) | Cadastro acessível: erros por campo, foco no primeiro erro, `PasswordInput` com mostrar/ocultar, telefone opcional, recuperação de senha honesta |
| Ceos | [#28](https://github.com/RHU4N/Ceos/pull/28) | Página 404, título por rota, Open Graph, `manifest.json`, `robots.txt`, `sitemap.xml`, SRI no Bootstrap JS |
| Ceos | [#29](https://github.com/RHU4N/Ceos/pull/29) | `step="any"` em 49 campos de 8 calculadoras e teste de regressão |
| CeosApp | [#11](https://github.com/RHU4N/CeosApp/pull/11) | Mesmo fluxo IoT da Web; filtros por sensor e período; `FormInput` com mostrar/ocultar e dicas; cadastro com erros por campo |
| CeosApp | [#12](https://github.com/RHU4N/CeosApp/pull/12) | Calculadoras aceitam `2,5` (vírgula ou ponto) |
| ceos-mensageria | [#24](https://github.com/RHU4N/ceos-mensageria/pull/24) | [Guia de uso do IoT](https://github.com/RHU4N/ceos-mensageria/blob/main/docs/GUIA_IOT_USUARIO.md) para o usuário comum e [registro de decisão do ESP32 físico](https://github.com/RHU4N/ceos-mensageria/blob/main/docs/ESP32_PROVISIONAMENTO.md) |

O firmware v2.2 e a MathAPI não foram alterados.

## 5. Comparativo antes/depois

| Situação | Antes | Depois |
|---|---|---|
| Associar um dispositivo | Escolher entre código e "Configuração manual" com JSON e token | Escolher simulador ou dispositivo, digitar o código e confirmar |
| Dispositivo reiniciou | Código novo; o usuário precisava saber escolher "Reconectar" | "Dispositivo reconhecido": a reconexão já vem marcada e o histórico é mantido |
| Usar o simulador | Montar o projeto no Wokwi | Link direto para o projeto salvo |
| Senha `minhasenhasegura` | Recusada (sem maiúscula, número e símbolo) | Aceita |
| Senha `12345678` | Recusada | Recusada: senha comum |
| Cadastro sem telefone | Recusado | Aceito |
| Erro no cadastro | Mensagem geral no topo | Mensagem no campo, com foco nele |
| `2.5` em Cinemática (Web) | Formulário bloqueado pelo navegador | Aceito |
| `2,5` no app | "Informe um valor numérico" | Aceito |
| Endereço inexistente | Cabeçalho e rodapé com o conteúdo vazio, sem aviso | Página "Página não encontrada" |
| Título da aba | O mesmo em todas as páginas | "Cinemática \| Céos", "Criar conta \| Céos" etc. |
| Painel IoT | `deviceId`, `sensorId` e `requestId` visíveis | Nome do sensor; dados técnicos em "Detalhes técnicos" |

## 6. Regras de cadastro

Iguais na API (`LoginAPICeos/src/application/validators/AccountRules.js`), na Web (`Ceos/src/domain/accountRules.js`)
e no app (`CeosApp/src/domain/accountRules.js`):

| Campo | Regra |
|---|---|
| Nome | Obrigatório; de 3 a 100 caracteres, depois de normalizar (NFC, sem espaços repetidos) |
| E-mail | Obrigatório; até 254 caracteres; formato `nome@exemplo.com`; salvo em minúsculas, sem espaços |
| Telefone | Opcional; se informado, de 10 a 13 dígitos |
| Senha | De 8 a 64 caracteres e até 72 bytes UTF-8; não pode ser uma senha comum nem igual ao e-mail; espaços e qualquer caractere são permitidos |
| Confirmação | Igual à senha |

O login não aplica a política nova, então contas antigas continuam entrando. A sessão continua em cookie HttpOnly
na Web e no SecureStore no app; nenhum JWT vai para o `localStorage`. Não existe recuperação de senha por e-mail,
porque a API não tem essa rota. A página explica como trocar a senha em **Editar perfil** e indica o e-mail de suporte.

## 7. Design tokens

`src/styles/tokens.css` é importado primeiro em `src/index.js` e define:

- cores da marca, neutros e de feedback, sem mudar a identidade visual existente;
- tipografia (`--font-family-base`, `--font-family-mono`), espaçamentos, raios, sombras, anel de foco, camadas
  (`z-index`) e duração das animações;
- `prefers-reduced-motion` para desligar animações;
- variáveis `--bs-*` do Bootstrap apontando para a paleta;
- aliases para os nomes antigos, para que os CSS existentes continuem funcionando;
- breakpoints documentados.

O CSS do IoT foi reescrito com os tokens. Os demais CSS continuam com os aliases e podem migrar aos poucos.

No app, `src/constants/theme.js` já tinha cores, espaçamentos, raios e sombra; os componentes novos usam esses
valores.

## 8. Componentes reutilizáveis

| Componente | Onde | Uso |
|---|---|---|
| `PasswordInput` | Web | Campo de senha com botão mostrar/ocultar (`aria-pressed`) e `autocomplete` |
| `RouteTitle` | Web | Título da aba por rota |
| `NotFound` | Web | Página 404 |
| `FormInput` | App | Rótulo acessível, dica, erro anunciado e mostrar/ocultar para senhas |
| `Choice` | App | Opção de escolha única com `accessibilityRole="radio"` |
| `presentation.js` | Web e app | Estados de conexão, dicas, nomes de sensores, link do Wokwi e `pairingSelection` |
| `accountRules.js` | Web e app | Regras de cadastro |
| `calculatorInput.js` | App | Conversão de números digitados (vírgula ou ponto) |

## 9. Segurança

- **TLS:** o firmware sempre verifica certificado e hostname; não existe modo sem verificação. O PR que desligava
  a verificação continua recusado.
- **Credencial do dispositivo:** fica só na RAM do aparelho e como hash na API. Desconectar, Remover e reconectar
  invalidam a credencial antiga na hora. Gravar o token na flash sem criptografia foi analisado e **rejeitado**
  (registro de decisão no ceos-mensageria).
- **Reconhecimento do aparelho:** o `hardwareId` só **sugere** a reconexão. A associação continua exigindo o código
  de uso único digitado pelo dono da conta. O campo tem `select: false`, sai das respostas da API e só é comparado
  com aparelhos da própria conta.
- **Senhas:** limite de 72 bytes para não haver truncamento silencioso no bcrypt; bloqueio de senhas comuns.
- **Bootstrap JS** com `integrity` (SHA-384) e `crossorigin`.
- **`robots.txt`** pede que páginas privadas (perfil, histórico, IoT) não sejam indexadas.
- Mensagens de erro de rede no app não expõem detalhes técnicos fora do modo de desenvolvimento.

## 10. Acessibilidade

- Cadastro e login (Web e app): rótulos visíveis, `aria-invalid` e `aria-describedby` nos erros, foco no primeiro
  campo inválido, `autocomplete`/`textContentType` para gerenciadores de senha e botão mostrar/ocultar com nome
  acessível.
- IoT: escolhas como grupos de opções (`fieldset`/`legend` na Web, `radiogroup` no app), áreas de toque de pelo
  menos 44 px, foco visível e erros anunciados.
- Página 404 e títulos por rota ajudam leitores de tela e a navegação por abas.

Não foi feita uma nova auditoria WCAG completa nesta revisão. A última verificação com axe-core é a da homologação
de 28/11/2026, nas páginas inicial, catálogo, Função e Login.

## 11. Melhorias de UX

- Estado vazio no IoT ("Nenhum dispositivo ainda") com um único botão de ação.
- Depois de associar, o CEOS abre o Painel do dispositivo.
- O seletor de dispositivo só aparece quando há mais de um.
- Cada estado de conexão tem uma dica do que fazer.
- Atalho "Calcular o ponto de orvalho com estas medições", que abre a calculadora no modo IoT.
- No app, o filtro do histórico usa períodos prontos (24 h, 7 dias, 30 dias, tudo) em vez de datas ISO.
- Mensagens de cadastro em português claro ("Conta criada! Redirecionando para o login...").
- O formulário mantém o que foi digitado quando a API recusa o cadastro.

## 12. Simplificação do IoT

Fluxo para o usuário: **Adicionar dispositivo → ligar → digitar o código → confirmar → Painel.**

1. "1. Ligue o dispositivo": **Usar o simulador** (link direto para o
   [projeto Wokwi salvo](https://wokwi.com/projects/482083225679215617)) ou **Tenho um dispositivo** (passos do
   ESP32 e link "Como preparar um ESP32").
2. "2. Digite o código": `XXXX-XXXX`; o hífen entra sozinho.
3. Confirmação com modelo e sensores. Se o aparelho já esteve na conta, aparece **Dispositivo reconhecido**, e a
   reconexão vem marcada.
4. O Painel mostra o estado pelo último contato real: Conectado, Aguardando medições, Desconectado etc.

Ninguém copia JWT, token, JSON ou identificador. O guia para o usuário comum está em
[GUIA_IOT_USUARIO.md](https://github.com/RHU4N/ceos-mensageria/blob/main/docs/GUIA_IOT_USUARIO.md), separado da
documentação técnica, e não exige saber o que é Azure ou TLS.

Foram preservados: o carregador em blocos do Wokwi, a reconexão do Wi-Fi, o botão, o `READ_ONCE`, a idempotência
por `eventId` e a revogação.

## 13. Arquitetura final

Sem mudança de infraestrutura, de custos ou de contratos existentes. Os campos novos da API são só adições
(`error.field`, `recognizedDeviceId`, `reconnectable[].recognized`), e clientes antigos continuam funcionando.

```text
ESP32 / Wokwi / emissor virtual
  └─ HTTPS (TLS verificado) → Azure Functions → Queue Storage → LoginAPICeos → MongoDB
CEOS Web (Vercel) e CeosApp ─ cookie HttpOnly / SecureStore → LoginAPICeos (contas, IoT, histórico)
                            └────────────────────────────→ MathAPI (cálculos)
```

As rotas de cadastro manual (`POST /iot/devices`, `/rotate`, `/iot/device/pair`) continuam na API para
desenvolvimento e para o sketch Arduino legado; a interface delas saiu da Web e do app.

## 14. Testes

| Repositório | Antes | Depois | Testes novos |
|---|---|---|---|
| Ceos | 100 | 158 | Regras de conta, formulário de cadastro, fluxo do painel IoT, associação, 404 e títulos, `step="any"` em todas as páginas |
| CeosApp | 35 | 45 | Regras de conta, `pairingSelection`, nomes de sensores, conversão de números |
| LoginAPICeos | 167 Jest + 43 integração | 193 Jest + 45 integração | `AccountRules` (26) e reconhecimento do aparelho (2, MongoMemoryServer) |
| MathAPI | 204 | 204 | Sem mudança |
| ceos-mensageria | 40 + 38 | sem mudança de código | Só documentação |

Antes de cada merge, o conjunto de PRs de cada repositório foi juntado localmente e testado. A árvore final de
cada branch padrão é idêntica à testada (`git diff` vazio). Outras verificações:

- **Navegador (Chromium, build local e produção):** títulos de 6 rotas, 404, cadastro vazio focando "Nome" sem
  chamar a API, `-2.5` aceito em Cinemática, tokens carregados e nenhum erro de JavaScript.
- **Decimais:** sem a correção, o teste falha em exatamente as 8 páginas afetadas; com ela, passa.
- **API em produção, sem gravar dados:** `/health` e `/ready` com 200, lookup de código sem sessão com 401, e
  cadastro inválido recusado com `field: "nome"`.

## 15. Resultados

Commits finais testados e publicados:

| Repositório | Commit | CI na branch padrão | Publicação |
|---|---|---|---|
| Ceos | `3369828` | verde (CI, CodeQL, Docker, Snyk, npm audit) | Vercel produção ok |
| CeosApp | `950c397` | verde | Sem publicação automática (APK continua o v1.0.1) |
| LoginAPICeos | `9e9ee45` | verde (CI, IoT, CodeQL, Docker, k6, Snyk, npm audit) | Azure ok |
| MathAPI | `a1d5b46` | sem mudança | — |
| ceos-mensageria | `2795d0b` | verde | Só documentação; Functions não republicadas |

Não foram criados contas, dispositivos nem medições em produção.

## 16. Pendências

| Pendência | Motivo |
|---|---|
| Ensaio do fluxo IoT novo em produção (Wokwi ou emissor virtual) | Cria dispositivo e medições reais: depende de autorização |
| Teste do app em aparelho ou emulador | Só testes automatizados e `expo-doctor`; o APK publicado ainda é o v1.0.1 |
| Teste em ESP32 físico | Não havia hardware |
| Migrar o sketch Arduino (`firmware/esp32-ceos`) para a associação por código | Usa o fluxo manual antigo, cuja interface saiu |
| Portal de configuração de Wi-Fi (SoftAP) e criptografia de flash | Recomendados no registro de decisão; exigem hardware para validar |
| Microsoft Clarity sem aviso de privacidade ou consentimento | Decisão do responsável pelo projeto (LGPD); não foi alterado |
| Auditoria WCAG completa e Lighthouse | Não executados nesta revisão; não há nota a informar |
| Migrar os demais CSS para os tokens | Funcionam pelos aliases; migração gradual |
| Página `Feedback.js` sem rota | Código morto a remover ou reativar |
| Auditoria das 12 calculadoras | Feita só a entrada de números (decimais, vírgula, negativos). As fórmulas não mudaram e continuam cobertas pelos 204 testes da MathAPI |
| Papéis do Atlas pendentes de revisões anteriores | Exigem acesso administrativo |

## 17. Links dos PRs

- LoginAPICeos: [#30](https://github.com/RHU4N/LoginAPICeos/pull/30), [#31](https://github.com/RHU4N/LoginAPICeos/pull/31)
- Ceos: [#26](https://github.com/RHU4N/Ceos/pull/26), [#27](https://github.com/RHU4N/Ceos/pull/27),
  [#28](https://github.com/RHU4N/Ceos/pull/28), [#29](https://github.com/RHU4N/Ceos/pull/29) e [#30](https://github.com/RHU4N/Ceos/pull/30) (esta documentação)
- CeosApp: [#11](https://github.com/RHU4N/CeosApp/pull/11), [#12](https://github.com/RHU4N/CeosApp/pull/12)
- ceos-mensageria: [#24](https://github.com/RHU4N/ceos-mensageria/pull/24)
