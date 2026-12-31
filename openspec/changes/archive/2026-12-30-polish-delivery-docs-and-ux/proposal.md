# Proposal

## Why

Antes da entrega final do desafio técnico Front-end Júnior (LightShop), ainda existem pendências de documentação exigidas pela Seção 10 (ausência de `.env.example`, divergências factuais no `README.md` em relação ao código atual e itens do checklist sem cobertura explícita) além de três pontos finos de comportamento e UX: `GatewayFacade.verifyStagingHealth` ignora `draftToken` quando vazio, não há aviso visível quando o modo `Staging Juntos Se Faz` está selecionado/ativo sem Bearer token em memória, e a navegação principal entre `Catálogo` e `Checkout` fica oculta em viewports mobile (`< 640px`). Resolver essas lacunas garante alinhamento total entre documentação, contrato de entrega, código e usabilidade mantendo 100% de cobertura no Vitest.

## What Changes

- **Entrega e Documentação (Seção 10):**
  - Criar `.env.example` na raiz do repositório contendo exclusivamente parâmetros públicos de navegador (`PUBLIC_GATEWAY_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1` e `PUBLIC_GATEWAY_DEFAULT_MODE=mock`), com comentários explícitos proibindo segredos, tokens privados ou _client secrets_ no front-end.
  - Atualizar o `README.md` corrigindo divergências factuais verificadas no código: versão real do PrimeNG (`21.1.10`, em vez de `22` / `22.1.7`), formato real das imagens do catálogo em `public/images/products/` (`.jpg`, em vez de SVG) e quantidade atual de produtos no catálogo (`20` itens em `src/app/core/utils/catalog.ts`), além de ajustar menções a componentes/banner inexistentes em `app.ts`.
  - Completar o `README.md` cobrindo explicitamente todos os itens do checklist de entrega da Seção 10: passo a passo do fluxo completo de pagamentos (vitrine `/` → carrinho → `/checkout` → `POST /orders` → `POST /payments` → estado `pending`/Pix e ações `/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`, `/retry` + fallback Mock), documentação do `.env.example` e registro explícito de **"Não aplicável (aplicação 100% front-end sem back-end próprio)"** para banco de dados, Swagger UI e API hospedada, referenciando `https://www.juntosefaz.com.br/gateway`.

- **Ajustes finos de código e UX:**
  - `GatewayFacade.verifyStagingHealth`: aplicar `draftToken` incondicionalmente antes de chamar `GET /health` (mesmo quando vazio ou contendo apenas espaços), preservando a restauração de `previousToken` e `previousUrl` no bloco `finally`, de modo que o botão **"Verificar status do Staging"** respeite exatamente o estado do campo no diálogo.
  - Aviso de ausência de token no modo Staging: exibir aviso acessível em `GatewayConfigDialog` quando `Staging Juntos Se Faz` estiver selecionado com campo de token vazio, e exibir indicador de alerta no `StoreHeaderComponent` (via sinais somente leitura `hasGatewayToken` e `isStagingWithoutToken` expostos em `ShellFacade`) quando o modo Staging estiver ativo sem Bearer token em memória.
  - Navegação mobile no `StoreHeaderComponent`: manter o `<nav aria-label="Navegação principal">` com links para `Catálogo` (`/`) e `Checkout` (`/checkout`) visível e acessível também em viewports `< 640px`, com layout responsivo em duas linhas no mobile e linha única em `sm+`.

- **Qualidade e verificação:**
  - Atualizar/adicionar testes unitários no Vitest (`gateway.facade.spec.ts`, `gateway-config-dialog.spec.ts`, `shell.facade.spec.ts` e `store-header.spec.ts`) preservando **100% de cobertura por arquivo** (`statements`, `branches`, `functions`, `lines`, `perFile: true`) em `npm test -- --watch=false --coverage` e validar `npm run build` e `tsc --noEmit`.

### Fora de Escopo

- Adicionar carregamento automático de `.env` em tempo de build ou qualquer back-end/BFF próprio.
- Alterar contratos REST da gateway Juntos Se Faz, regras de negócio, sanitização de metadados ou assinaturas `DrawerOutput`/`closeEvent`/`handleClose()`.
- Atualizar ou substituir dependências de runtime em `package.json`.

## Capabilities

### New Capabilities

_(Nenhuma — todas as mudanças estendem ou ajustam capacidades existentes.)_

### Modified Capabilities

- `quality-and-docs`: Adiciona requisito para o arquivo `.env.example` público e amplia o requisito de documentação no `README.md` com reconciliação factual (`PrimeNG 21.1.10`, imagens `.jpg`, 20 produtos), fluxo completo de pagamentos passo a passo, documentação do `.env.example` e checklist explícito da Seção 10.
- `juntos-se-faz-gateway`: Ajusta o requisito de configuração segura de sessão para incluir aviso no diálogo e indicador no cabeçalho quando `Staging` estiver selecionado/ativo sem token em memória, e ajusta o requisito de health check para garantir que `verifyStagingHealth` aplique exatamente o `draftToken` (inclusive vazio) e restaure o estado anterior no `finally`.
- `storefront-catalog`: Amplia o requisito de navegação para garantir que os links principais `Catálogo` (`/`) e `Checkout` (`/checkout`) permaneçam visíveis e acessíveis no `StoreHeaderComponent` em viewports mobile (`< 640px`).

## Impact

- **Novos arquivos:** `.env.example`.
- **Documentação:** `README.md`.
- **Código de produção:**
  - `src/app/core/facades/gateway.facade.ts`
  - `src/app/core/facades/shell.facade.ts`
  - `src/app/components/gateway-config-dialog/gateway-config-dialog.ts`
  - `src/app/components/gateway-config-dialog/gateway-config-dialog.component.html`
  - `src/app/components/store-header/store-header.component.html`
- **Testes unitários:**
  - `src/app/core/facades/gateway.facade.spec.ts`
  - `src/app/core/facades/shell.facade.spec.ts`
  - `src/app/components/gateway-config-dialog/gateway-config-dialog.spec.ts`
  - `src/app/components/store-header/store-header.spec.ts`
- **APIs externas e dependências:** Nenhuma alteração de contrato HTTP externo ou de `package.json`.
