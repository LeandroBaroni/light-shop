# Tasks

## 1. Entrega e Documentação (Seção 10)

- [x] 1.1 Criar `.env.example` na raiz do repositório apenas com parâmetros públicos de navegador (`PUBLIC_GATEWAY_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1` e `PUBLIC_GATEWAY_DEFAULT_MODE=mock`) e comentários explícitos alertando que nenhum segredo, token privado ou _client secret_ deve ser configurado no front-end; verificar que o arquivo existe e não contém credenciais.
- [x] 1.2 Atualizar o `README.md` corrigindo as divergências factuais com o repositório: versão real do PrimeNG (`21.1.10`, sem menções a PrimeNG `22` / `22.1.7`), formato real das imagens em `public/images/products/` (`.jpg`, não SVG), quantidade atual de produtos no catálogo (`20` itens) e descrição fiel do shell em `src/app/app.ts` (removendo menção a banner mock inexistente); confirmar via busca textual no `README.md` que nenhuma referência antiga permanece.
- [x] 1.3 Completar o `README.md` com o passo a passo do fluxo completo de pagamentos (`/` vitrine → carrinho → `/checkout` → `POST /orders` → `POST /payments` → estado `pending`/Pix e ações `/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`, `/retry` + fallback Mock), a documentação do `.env.example` e o checklist da Seção 10 registrando explicitamente banco de dados, Swagger UI e API hospedada como `"Não aplicável (aplicação 100% front-end sem back-end próprio)"` com referência a `https://www.juntosefaz.com.br/gateway`; verificar leitura integral das seções adicionadas.

## 2. Ajustes de Código e UX

- [x] 2.1 Atualizar `GatewayFacade.verifyStagingHealth` em `src/app/core/facades/gateway.facade.ts` para aplicar `draftToken` incondicionalmente (removendo `if (draftToken.trim())`) mantendo a restauração de `previousUrl` e `previousToken` no `finally`, e atualizar `src/app/core/facades/gateway.facade.spec.ts` para validar que `draftToken` vazio/com espaços limpa o token durante `checkHealth` e restaura `previousToken` ao concluir; verificar passando `npx ng test --watch=false --include=src/app/core/facades/gateway.facade.spec.ts`.
- [x] 2.2 Adicionar o sinal computado `showMissingStagingTokenWarning` e o banner âmbar acessível (`role="status"` / `aria-live="polite"`) em `GatewayConfigDialog` (`src/app/components/gateway-config-dialog/gateway-config-dialog.ts` e `gateway-config-dialog.component.html`), e atualizar `src/app/components/gateway-config-dialog/gateway-config-dialog.spec.ts` cobrindo exibição/ocultação do aviso (`Staging` sem token vs. com token vs. `Mock`) e ausência do cabeçalho `Authorization` em `GET /health` quando o campo de token é esvaziado mesmo com token salvo na sessão; verificar passando `npx ng test --watch=false --include=src/app/components/gateway-config-dialog/gateway-config-dialog.spec.ts`.
- [x] 2.3 Expor `hasGatewayToken` e `isStagingWithoutToken` somente leitura em `ShellFacade` (`src/app/core/facades/shell.facade.ts`), exibir o indicador de alerta no botão de modo do `StoreHeaderComponent` (`src/app/components/store-header/store-header.component.html`) quando `Staging` estiver ativo sem token em memória, e reorganizar o layout responsivo do `<nav aria-label="Navegação principal">` para manter `Catálogo` (`/`) e `Checkout` (`/checkout`) visíveis e acessíveis também em viewports mobile (`< 640px`).
- [x] 2.4 Atualizar `src/app/core/facades/shell.facade.spec.ts` e `src/app/components/store-header/store-header.spec.ts` para cobrir `hasGatewayToken`, `isStagingWithoutToken`, os 3 estados do indicador de modo (`Mock`, `Staging` com token e `Staging` sem token) e a visibilidade/acessibilidade dos links `Catálogo` e `Checkout` sem a classe `hidden` no `<nav>`; verificar passando os testes de `shell.facade.spec.ts` e `store-header.spec.ts`.

## 3. Verificação Integrada de Qualidade e Build

- [x] 3.1 Executar checagem de tipos (`npx tsc --noEmit -p tsconfig.app.json && npx tsc --noEmit -p tsconfig.spec.json`), suíte completa com cobertura rígida de 100% por arquivo (`npm test -- --watch=false --coverage`) e build de produção (`npm run build`), confirmando saída sem erros e 100% em `statements`, `branches`, `functions` e `lines` (`perFile: true`).
- [x] 3.2 Conferir formatação dos arquivos alterados com `npx prettier --check "src/**/*.{ts,html,css}" README.md` e revisar `git status` / `git diff` para garantir que nenhum segredo, arquivo temporário ou alteração fora de escopo foi introduzido.

## Workflow follow-up

- Revisar os artefatos com o usuário e, após aprovação, iniciar a implementação via `/opsx-apply`.
- Após concluir e validar a implementação, arquivar a change com `/opsx-archive`.
