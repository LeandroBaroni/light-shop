# Proposal

## Why

Os componentes de página e container da LightShop (`App`, `StoreHeaderComponent`, `CartDrawer`, `GatewayConfigDialog`, `StorefrontPage` e `CheckoutPage`) atualmente injetam diretamente serviços de estado e infraestrutura (`CartService`, `ThemeService`, `GatewaySessionService`, `PaymentService`, `MessageService`, `Router` e `DOCUMENT`) e acumulam lógica de orquestração (em especial `CheckoutPage`, com 432 linhas misturando Signal Forms, chamadas REST, sanitização de metadados, mapeamento de status, toasts, clipboard fallback e navegação; `GatewayConfigDialog`, que troca temporariamente `baseUrl`/`token` na sessão para testar `/health`; e `App`, que mantém uma injeção não utilizada de `GatewaySessionService`). Adotar o padrão **Facade** desacopla a camada visual dos serviços, preserva 100% do comportamento atual e cria uma fronteira testável que permite exigir **100% de cobertura** no Vitest.

## What Changes

- **Camada de Facades por domínio (`@facades/*` e facades de feature):**
  - Introduzir 5 Facades tipadas com injeção moderna (`inject()`), estado somente leitura (`asReadonly()` / `computed()`), nomes estritamente em inglês, sem `any` e sem código morto:
    - `ShellFacade` (`src/app/core/facades/shell.facade.ts`, singleton `@Service()`)
    - `CartFacade` (`src/app/core/facades/cart.facade.ts`, singleton `@Service()`)
    - `GatewayFacade` (`src/app/core/facades/gateway.facade.ts`, singleton `@Service()`)
    - `StorefrontFacade` (`src/app/pages/storefront/facades/storefront.facade.ts`, escopo de componente `@Injectable()`)
    - `CheckoutFacade` (`src/app/pages/checkout/facades/checkout.facade.ts`, escopo de componente `@Injectable()`)
  - Adicionar o path alias `@facades/*` em `tsconfig.json` apontando para `./src/app/core/facades/*`.
  - Adicionar a interface `GatewayConfigInput` em `src/app/core/interfaces/payment.interface.ts` para tipar o envio de configurações ao `GatewayFacade`.
  - Manter `PaymentStatusCard` como componente puramente apresentacional (`input()` / `output()` apenas).

- **Mapeamento atual vs. proposto:**

  | Componente | Dependências atuais injetadas | Facade proposta | Responsabilidades migradas |
  | --- | --- | --- | --- |
  | `App` (`src/app/app.ts`) | `GatewaySessionService` (não utilizado) + sinais locais `cartDrawerOpen`/`gatewayDialogOpen` | `ShellFacade` | Remoção da injeção morta; binding de visibilidade do drawer/dialog via sinais somente leitura e ações da Facade |
  | `StoreHeaderComponent` (`src/app/components/store-header/`) | `CartService`, `ThemeService`, `GatewaySessionService` | `ShellFacade` | Leitura de tema, contador do carrinho, modo mock/staging e ação de alternância de tema |
  | `CartDrawer` (`src/app/components/cart-drawer/`) | `CartService`, `Router` | `CartFacade` | Leitura de itens/totais/estado vazio, mutações de quantidade/remoção e navegação para `/` e `/checkout` (preservando `DrawerOutput<void>`, `closeEvent` e `handleClose()`) |
  | `GatewayConfigDialog` (`src/app/components/gateway-config-dialog/`) | `GatewaySessionService`, `PaymentService`, `MessageService` | `GatewayFacade` | Aplicação de configuração, limpeza de token, health check (`GET /health`) com troca/restauração segura de URL/token e toasts (mantendo estado de rascunho e `DrawerOutput<GatewayConfigResult>`, `closeEvent` e `handleClose()`) |
  | `StorefrontPage` (`src/app/pages/storefront/`) | `CartService` + imports diretos de `LIGHTSHOP_CATALOG` e `PRODUCT_CATEGORIES` | `StorefrontFacade` (escopo de página) | Catálogo, filtro de categoria, anúncios `aria-live`, estado do carrinho e ações de adicionar/decrementar |
  | `CheckoutPage` (`src/app/pages/checkout/`) | `CartService`, `GatewaySessionService`, `PaymentService`, `MessageService`, `Router`, `DOCUMENT` | `CheckoutFacade` (escopo de página) | Submissão de pagamento, sanitização de metadados, mapeamento de status, ações de ciclo de vida, toasts, cópia Pix com fallback, foco em campo, troca para modo mock e novo pedido (mantendo Signal Forms, máscaras e validação local na página) |
  | `PaymentStatusCard` (`src/app/components/payment-status-card/`) | Nenhuma (apenas `input()`/`output()`) | Nenhuma (apresentacional) | Arquitetura preservada; suíte de testes expandida para 100% de cobertura |

- **Cobertura de 100% no Vitest e pré-requisitos de tooling (fatos observados no repositório):**
  - Atualmente `npx ng test --watch=false --coverage` falha porque nem `@vitest/coverage-v8` nem `@vitest/coverage-istanbul` está instalado em `devDependencies`. Será necessário instalar **`@vitest/coverage-v8`** (dependência de desenvolvimento compatível com `vitest` ^5.0.0) exclusivamente para coleta e validação de cobertura — nenhuma biblioteca de runtime da aplicação (Angular, PrimeNG, Tailwind, RxJS) será alterada.
  - Adicionar `vitest.config.ts` integrado via `angular.json` (`runnerConfig: "vitest.config.ts"`) e configurar `coverageReporters`, `coverageInclude`, `coverageExclude` e `coverageThresholds` exigindo **100%** em `statements`, `branches`, `functions` e `lines` (com `perFile: true`).
  - Observação de verificação: o repositório não possui ESLint configurado em `package.json` (possui `prettier` ^3.8.1 e TypeScript ~6.0.2). Os critérios de verificação estática usarão `npx tsc --noEmit` (app e spec), `npx prettier --check "src/**/*.{ts,html,css}"`, `npm run build` e `npm test -- --watch=false --coverage`.
  - Cobrir todos os ramos condicionais de Facades, serviços, componentes refatorados, `PaymentStatusCard` e utilitários (incluindo `src/app/core/utils/signals.ts`, atualmente sem testes) sem recorrer a comentários `/* v8 ignore */` ou `/* c8 ignore */`.

- **Documentação:**
  - Atualizar `README.md` com a camada de Facades na árvore de pastas, decisão técnica sobre o padrão Facade e comando de execução de cobertura (`npm test -- --watch=false --coverage`).

### Fora de Escopo

- Adicionar novas funcionalidades de negócio ou alterar regras existentes.
- Alterar contratos de dados, payloads da API Staging, rotas, layout/estilos, fluxos de erro ou contratos `DrawerOutput`/`closeEvent`/`handleClose()`.
- Atualizar ou substituir bibliotecas de terceiros de runtime.
- Adicionar configuração de ESLint fora do escopo solicitado.
- Executar commits automáticos no Git.

## Capabilities

### New Capabilities

- `facade-architecture`: Camada de Facades por domínio (`ShellFacade`, `CartFacade`, `GatewayFacade`, `StorefrontFacade`, `CheckoutFacade`) com estado somente leitura, desacoplamento dos componentes container, escopo de injeção adequado ao lazy loading e preservação integral de comportamento e contratos existentes.

### Modified Capabilities

- `quality-and-docs`: Exige cobertura automatizada de 100% (`statements`, `branches`, `functions`, `lines`) no Vitest com thresholds configurados (`vitest.config.ts` + `angular.json` + `@vitest/coverage-v8`), testes isolados com mocks tipados para todas as Facades e documentação da camada de Facades e do comando de cobertura no `README.md`.

## Impact

- **Configuração e tooling:** `tsconfig.json` (alias `@facades/*`), `angular.json` (`runnerConfig` e opções de coverage no builder `@angular/build:unit-test`), `package.json` / `package-lock.json` (adição exclusiva de `@vitest/coverage-v8` em `devDependencies`), novo `vitest.config.ts`.
- **Novos arquivos:** `src/app/core/facades/{shell,cart,gateway}.facade.ts` e seus `.spec.ts`; `src/app/pages/storefront/facades/storefront.facade.ts` e `.spec.ts`; `src/app/pages/checkout/facades/checkout.facade.ts` e `.spec.ts`; `src/app/components/store-header/store-header.spec.ts`; `src/app/core/utils/signals.spec.ts`.
- **Arquivos existentes modificados:** `src/app/core/interfaces/payment.interface.ts`, `src/app/app.ts`, `src/app/app.spec.ts`, `src/app/components/store-header/store-header.ts`, `src/app/components/store-header/store-header.component.html`, `src/app/components/cart-drawer/cart-drawer.ts`, `src/app/components/cart-drawer/cart-drawer.component.html`, `src/app/components/cart-drawer/cart-drawer.spec.ts`, `src/app/components/gateway-config-dialog/gateway-config-dialog.ts`, `src/app/components/gateway-config-dialog/gateway-config-dialog.component.html`, `src/app/components/gateway-config-dialog/gateway-config-dialog.spec.ts`, `src/app/components/payment-status-card/payment-status-card.spec.ts`, `src/app/pages/storefront/storefront.page.ts`, `src/app/pages/storefront/storefront.page.html`, `src/app/pages/storefront/storefront.page.spec.ts`, `src/app/pages/checkout/checkout.page.ts`, `src/app/pages/checkout/checkout.page.html`, `src/app/pages/checkout/checkout.page.spec.ts`, `src/app/core/services/*.spec.ts`, `src/app/core/utils/validators.spec.ts`, `README.md`.
- **APIs externas:** Nenhuma alteração de endpoint ou contrato com `https://www.juntosefaz.com.br/gateway/api/v1`.
