# Design

## Context

A LightShop é uma SPA front-end em **Angular 22.3**, **PrimeNG 22** (preset Aura), **Tailwind CSS 4**, **Signal Forms** (`@angular/forms/signals`) e **Vitest 5.1.2** executado via `@angular/build:unit-test`. Veja `proposal.md` para a motivação e o mapeamento executivo.

Fatos verificados no repositório que condicionam este design:
- O builder `@angular/build:unit-test` suporta `runnerConfig` (`vitest.config.ts`), `coverageInclude`, `coverageExclude`, `coverageReporters` e `coverageThresholds`.
- Em `node_modules/@angular/build/src/builders/unit-test/runners/vitest/plugins.js`, quando `coverageInclude` é fornecido em `angular.json`, o builder antepõe automaticamente `['spec-*.js', 'chunk-*.js', ...]` para o pré-check de sourcemaps do Vitest.
- Atualmente não há `@vitest/coverage-v8` nem `@vitest/coverage-istanbul` instalado em `devDependencies`; `npx ng test --watch=false --coverage` falha solicitando um desses provedores.
- Não há ESLint configurado em `package.json`; a qualidade estática atual depende de `tsc --noEmit` (app e spec) e `prettier` (`^3.8.1`).
- `src/app/core/utils/signals.ts` (`resourceWithPreviousValue<T>`) existe no código-fonte, não é importado em nenhum lugar e não possui testes unitários.
- `App` (`src/app/app.ts`) injeta `GatewaySessionService` sem utilizá-lo.
- `PaymentStatusCard` já é um componente puramente apresentacional (`input()` / `output()` apenas).

## Goals / Non-Goals

**Goals:**
- Desacoplar todos os componentes container e páginas de serviços de estado/infraestrutura (`CartService`, `ThemeService`, `GatewaySessionService`, `PaymentService`, `MessageService`, `Router`, `DOCUMENT`) através de 5 Facades tipadas.
- Expor apenas sinais somente leitura (`asReadonly()` / `computed()`) e métodos de ação explícitos nas Facades, com nomenclatura estritamente em inglês e zero `any`.
- Preservar o code-splitting lazy-loaded da rota `/checkout` e garantir reinicialização limpa de estado transitório ao revisitar páginas.
- Alcançar e impor **100% de cobertura** (`statements`, `branches`, `functions`, `lines`, `perFile: true`) no Vitest usando `@vitest/coverage-v8`, sem comentários `/* v8 ignore */` / `/* c8 ignore */`.
- Migrar de forma incremental mantendo build e testes verdes ao final de cada fase.

**Non-Goals:**
- Alterar regras de negócio, fluxos de pagamento, payloads da gateway, rotas, estilos ou contratos `DrawerOutput`/`closeEvent`/`handleClose()`.
- Atualizar ou substituir bibliotecas de terceiros de runtime.
- Adicionar ESLint ou pipelines de CI.
- Executar commits automáticos no Git.

## Mapeamento Atual vs. Proposto

| Arquivo / Componente | Injeções / acoplamentos atuais | Facade / destino | Mudança principal |
| --- | --- | --- | --- |
| `src/app/app.ts` (`App`) | `GatewaySessionService` (morto) + `cartDrawerOpen`/`gatewayDialogOpen` locais | `ShellFacade` (`@facades/shell.facade`) | Remove injeção morta; delega abertura/fechamento dos overlays e leitura de visibilidade via `[visible]` + `(visibleChange)` |
| `src/app/components/store-header/store-header.ts` | `CartService`, `ThemeService`, `GatewaySessionService` | `ShellFacade` (`@facades/shell.facade`) | Lê tema, `cartTotalItems`, `isMockMode`/`isStagingMode` e aciona `toggleTheme()` via Facade |
| `src/app/components/cart-drawer/cart-drawer.ts` | `CartService`, `Router` | `CartFacade` (`@facades/cart.facade`) | Consome itens, totais, estado vazio, ações de quantidade/remoção e navegação; preserva `DrawerOutput<void>`, `closeEvent`, `handleClose()` |
| `src/app/components/gateway-config-dialog/gateway-config-dialog.ts` | `GatewaySessionService`, `PaymentService`, `MessageService` | `GatewayFacade` (`@facades/gateway.facade`) | Mantém apenas estado local de rascunho do diálogo e `DrawerOutput<GatewayConfigResult>`; delega sessão, troca/restauração no health check e toasts à Facade |
| `src/app/pages/storefront/storefront.page.ts` | `CartService` + imports diretos de `LIGHTSHOP_CATALOG`/`PRODUCT_CATEGORIES` | `StorefrontFacade` (escopo de página) | Provê e injeta `StorefrontFacade`; catálogo, categoria, filtro, `liveAnnouncement` e ações de carrinho ficam na Facade |
| `src/app/pages/checkout/checkout.page.ts` | `CartService`, `GatewaySessionService`, `PaymentService`, `MessageService`, `Router`, `DOCUMENT` | `CheckoutFacade` (escopo de página) | Mantém Signal Forms (`checkoutModel`, `checkoutForm`), máscaras, `cardBrand`, `errorSummary`, `showErrorSummary`, `gatewayDialogOpen` e `fillFictionalDemoData()`; delega toda orquestração à Facade |
| `src/app/components/payment-status-card/payment-status-card.ts` | Nenhuma | Nenhuma (apresentacional) | Sem alteração estrutural; testes ampliados para 100% |

## Decisions

### 1. Organização e Escopo de DI das Facades

- **Decisão:** Facades compartilhadas (`ShellFacade`, `CartFacade`, `GatewayFacade`) ficam em `src/app/core/facades/` (alias `@facades/*`) usando `@Service()` (singleton). Facades de página (`StorefrontFacade` em `src/app/pages/storefront/facades/` e `CheckoutFacade` em `src/app/pages/checkout/facades/`) usam `@Injectable()` e são declaradas em `providers: [...]` do respectivo componente de página.
- **Justificativa:**
  - Singletons fazem sentido para estado de shell, carrinho e sessão da gateway (compartilhados entre header, drawer, dialog e páginas).
  - Escopo de componente para `StorefrontFacade` e `CheckoutFacade` garante estado transitório limpo ao entrar/sair da rota e impede que `CheckoutFacade` (e seus helpers de pagamento/formulário) entre no bundle inicial, preservando o lazy loading de `/checkout`.
- **Alternativas consideradas:** Colocar todas as 5 Facades como `@Service()` globais — rejeitado por reter estado obsoleto de checkout/filtro entre navegações e exigir resets manuais.

### 2. Design Público das 5 Facades

#### `ShellFacade` — `src/app/core/facades/shell.facade.ts` (`@Service()`)
- **Injeta:** `ThemeService`, `CartService`, `GatewaySessionService`.
- **Estado somente leitura:**
  - `theme: Signal<ThemeMode>`
  - `isDark: Signal<boolean>`
  - `cartTotalItems: Signal<number>`
  - `isMockMode: Signal<boolean>`
  - `isStagingMode: Signal<boolean>`
  - `cartDrawerOpen: Signal<boolean>` (`asReadonly()`)
  - `gatewayDialogOpen: Signal<boolean>` (`asReadonly()`)
- **Ações:**
  - `toggleTheme(): void`
  - `setTheme(mode: ThemeMode): void`
  - `openCartDrawer(): void`
  - `closeCartDrawer(): void`
  - `setCartDrawerOpen(open: boolean): void`
  - `openGatewayDialog(): void`
  - `closeGatewayDialog(): void`
  - `setGatewayDialogOpen(open: boolean): void`
- **Consumidores:** `App`, `StoreHeaderComponent`.
- **Detalhe de template:** Em `App`, substituir `[(visible)]="cartDrawerOpen"` por `[visible]="shellFacade.cartDrawerOpen()"` + `(visibleChange)="shellFacade.setCartDrawerOpen($event)"` (e o equivalente para `gatewayDialogOpen`), evitando expor `WritableSignal` fora da Facade.

#### `CartFacade` — `src/app/core/facades/cart.facade.ts` (`@Service()`)
- **Injeta:** `CartService`, `Router`.
- **Estado somente leitura:**
  - `items: Signal<CartItem[]>`
  - `totalItems: Signal<number>`
  - `subtotal: Signal<number>`
  - `isEmpty: Signal<boolean>`
- **Ações:**
  - `getQuantity(productId: string): number`
  - `addItem(product: Product, quantity?: number): void`
  - `updateQuantity(productId: string, quantity: number): void`
  - `increment(productId: string): void`
  - `decrement(productId: string): void`
  - `removeItem(productId: string): void`
  - `clear(): void`
  - `navigateToCatalog(): Promise<boolean>`
  - `navigateToCheckout(): Promise<boolean>` (retorna `Promise.resolve(false)` se `isEmpty()`)
- **Consumidor:** `CartDrawer`.

#### `GatewayFacade` — `src/app/core/facades/gateway.facade.ts` (`@Service()`)
- **Tipo auxiliar em `src/app/core/interfaces/payment.interface.ts`:**
  ```ts
  export interface GatewayConfigInput {
    mode: GatewayMode;
    baseUrl: string;
    token: string;
  }
  ```
- **Injeta:** `GatewaySessionService`, `PaymentService`, `MessageService`.
- **Estado somente leitura:**
  - `defaultBaseUrl = DEFAULT_GATEWAY_BASE_URL`
  - `mode: Signal<GatewayMode>`
  - `baseUrl: Signal<string>`
  - `healthStatus: Signal<GatewayHealthStatus | undefined>`
  - `hasToken: Signal<boolean>`
  - `isMockMode: Signal<boolean>`
  - `isStagingMode: Signal<boolean>`
  - `maskedToken: Signal<string>`
  - `checkingHealth: Signal<boolean>` (`asReadonly()`)
- **Ações:**
  - `getTokenSnapshot(): string`
  - `applyConfig(config: GatewayConfigInput): GatewayConfigResult`
  - `clearToken(): void`
  - `switchToMockMode(): void`
  - `verifyStagingHealth(draftBaseUrl: string, draftToken: string): Promise<GatewayHealthStatus | undefined>` (aplica trava `checkingHealth`, salva/restaura `baseUrl` e `token` em `finally`, executa `firstValueFrom(paymentService.checkHealth())` e dispara toast `success`/`error` via `MessageService`)
- **Consumidor:** `GatewayConfigDialog` (mantém `draftMode`, `draftBaseUrl`, `draftToken`, `showToken` e o contrato `DrawerOutput<GatewayConfigResult>` / `closeEvent` / `handleClose()`).

#### `StorefrontFacade` — `src/app/pages/storefront/facades/storefront.facade.ts` (`@Injectable()`)
- **Injeta:** `CartService`.
- **Estado somente leitura:**
  - `categories: readonly ProductCategory[]` (`PRODUCT_CATEGORIES`)
  - `selectedCategory: Signal<ProductCategory>` (`asReadonly()`, inicial `'Todos'`)
  - `filteredProducts: Signal<readonly Product[]>` (`computed()`)
  - `liveAnnouncement: Signal<string>` (`asReadonly()`, inicial `''`)
  - `isCartEmpty: Signal<boolean>`
  - `cartTotalItems: Signal<number>`
  - `cartSubtotal: Signal<number>`
- **Ações:**
  - `selectCategory(category: ProductCategory): void`
  - `getProductQuantity(productId: string): number`
  - `addProduct(product: Product): void`
  - `decrementProduct(product: Product): void`
- **Consumidor:** `StorefrontPage` (`providers: [StorefrontFacade]`).

#### `CheckoutFacade` — `src/app/pages/checkout/facades/checkout.facade.ts` (`@Injectable()`)
- **Injeta:** `CartService`, `GatewaySessionService`, `PaymentService`, `MessageService`, `Router`, `DOCUMENT`.
- **Estado somente leitura:**
  - `cartItems: Signal<CartItem[]>`
  - `cartTotalItems: Signal<number>`
  - `cartSubtotal: Signal<number>`
  - `isCartEmpty: Signal<boolean>`
  - `isMockMode: Signal<boolean>`
  - `uiState: Signal<PaymentUiState>` (`asReadonly()`, inicial `'idle'`)
  - `isBusy: Signal<boolean>` (`asReadonly()`, inicial `false`)
  - `transaction: Signal<PaymentTransaction | undefined>` (`asReadonly()`)
  - `gatewayError: Signal<GatewayError | undefined>` (`asReadonly()`)
  - `copiedMessage: Signal<string>` (`asReadonly()`, inicial `''`)
  - `displayTotal: Signal<number>` (`computed()` — usa `tx.amount` quando carrinho vazio e há transação)
- **Ações:**
  - `submitPayment(model: CheckoutFormModel): Promise<void>` (guarda `isBusy()` / `isCartEmpty()`, monta descrição e metadados seguros sem PAN/CVV, detecta `CPF`/`CNPJ`, chama `createOrderAndPayment`, mapeia status para `PaymentUiState`, trata erros e emite toasts)
  - `runLifecycleAction(action: PaymentLifecycleAction): Promise<void>` (guarda `!current || isBusy()`, chama `runLifecycleAction`, mapeia status e emite toast `error` para `declined`/`failed`/`expired` ou `success` para demais estados)
  - `copyPixCode(code: string): Promise<void>` (usa `navigator.clipboard.writeText` com fallback seguro para `textarea` + `document.execCommand('copy')` e atualiza `copiedMessage`)
  - `editCheckout(): void`
  - `switchToMockMode(): void`
  - `startNewOrder(): Promise<boolean>` (limpa carrinho, reseta estado da Facade e navega para `/`)
  - `focusField(fieldId: string): void`
  - `resetState(): void`
- **Consumidor:** `CheckoutPage` (`providers: [CheckoutFacade]`). A página mantém `checkoutModel`, `checkoutForm` (Signal Forms), `cardBrand`, `errorSummary`, `showErrorSummary`, `gatewayDialogOpen`, `isFieldInvalid()`, handlers de máscara (`onDocumentInput`, `onCardNumberInput`, `onCardExpiryInput`, `onCardCvvInput`), `fillFictionalDemoData()`, `onSubmit()` e `onGatewayDialogClose()`.

### 3. Fronteira de Signal Forms em `CheckoutPage`

- **Decisão:** Manter `checkoutModel` e `checkoutForm` (Signal Forms `@angular/forms/signals`) em `CheckoutPage` e passar o snapshot `CheckoutFormModel` para `checkoutFacade.submitPayment(model)`.
- **Justificativa:** Signal Forms é um mecanismo de validação e acessibilidade de UI fortemente acoplado aos campos do template (`[formField]`). Mantê-lo na página evita vazar detalhes de DOM/formulário para a Facade enquanto centraliza 100% da orquestração de API, estado de pagamento, sanitização de metadados, toasts, clipboard e navegação em `CheckoutFacade`.

### 4. Configuração de Cobertura 100% no Vitest com `@angular/build:unit-test`

- **Decisão:** Instalar `@vitest/coverage-v8` como `devDependency` (compatível com `vitest` ^5.0.0), criar `vitest.config.ts` e configurar `angular.json` `architect.test.options` com `runnerConfig`, `coverageReporters`, `coverageInclude`, `coverageExclude` e `coverageThresholds`.
- **Justificativa:**
  - `vitest.config.ts` define `provider: 'v8'` e `thresholds: { lines: 100, functions: 100, branches: 100, statements: 100, perFile: true }`.
  - Em `@angular/build:unit-test`, `coverageInclude` em `angular.json` recebe automaticamente o prefixo `['spec-*.js', 'chunk-*.js', ...]` necessário para o pré-check de sourcemaps do Vitest (evitando falsos zeros ou arquivos omitidos no pós-check).
  - `coverageExclude` deve limitar-se ao bootstrap sem lógica (`src/main.ts`), declarações/tipos puros (`**/*.interface.ts`, `src/app/core/typings/**`) e arquivos de teste (`**/*.spec.ts`). `src/app/core/utils/signals.ts` permanece **incluído** e ganha `src/app/core/utils/signals.spec.ts` para evitar código não testado ou exclusão artificial. Caso `src/app/app.config.ts` e `src/app/routes/app.routes.ts` contenham funções lazy import/configuração, optar por cobri-los diretamente em teste ou justificar explicitamente na configuração de exclusão apenas se não houver código de domínio.
  - Nenhum comentário `/* v8 ignore */` / `/* c8 ignore */` deve ser adicionado.

### 5. Estratégia de Testes e Ramos a Cobrir (100% por arquivo)

- **Facades (testes unitários isolados com mocks tipados via `vi.fn()` / `vi.spyOn()`):**
  - `shell.facade.spec.ts`: leitura de sinais delegados, `toggleTheme`, `setTheme`, `open`/`close`/`set` de drawer e dialog.
  - `cart.facade.spec.ts`: delegação de todos os métodos do `CartService`, `navigateToCatalog`, `navigateToCheckout` com carrinho vazio (`false`, sem navegar) e preenchido (`true`, navega para `/checkout`).
  - `gateway.facade.spec.ts`: `getTokenSnapshot`, `applyConfig`, `clearToken`, `switchToMockMode`, `verifyStagingHealth` (disponível, indisponível, guarda contra duplo clique quando `checkingHealth` já é `true`, restauração de `baseUrl`/`token` mesmo após erro).
  - `storefront.facade.spec.ts`: categoria `'Todos'` vs específicas, `getProductQuantity`, `addProduct`, `decrementProduct` com `qty > 0` e `qty === 0` (mensagem de remoção).
  - `checkout.facade.spec.ts`: `submitPayment` (Pix vs `credit_card` sem PAN/CVV, `CPF` vs `CNPJ`, guardas `isBusy`/`isCartEmpty`, toasts `success`/`error`, todos os status de `STATUS_TO_UI_STATE` + fallback `'pending'` para status desconhecido), `runLifecycleAction` (guarda `!current || isBusy()`, sucesso, `declined`/`failed`/`expired`, erro lançado), `copyPixCode` (Clipboard API sucesso, rejeição com fallback `execCommand` sucesso, `execCommand` `false` e exceção), `editCheckout`, `switchToMockMode`, `startNewOrder`, `focusField`, `displayTotal` e `resetState`.
- **Serviços:** expandir specs existentes (`cart`, `theme`, `gateway-session`, `payment`) cobrindo `quantity <= 0`/`increment`/`decrement` em id inexistente, `!documentElement` em `ThemeService`, token vazio/curto (`<= 4`)/longo, `clearToken` em modo mock vs staging, `setBaseUrl` vazio/com barras finais, todos os envelopes de `PaymentService` (`data`/`payment`/`order`/não-objeto), fallback 404 em `/orders`, pagamento mock inexistente, todos os códigos HTTP com e sem `serverDetail` (string curta/longa, objeto com/sem mensagem longa, não-`HttpErrorResponse`), `isGatewayError` e `amount` inválido em `createOrder`/`createOrderAndPayment`.
- **Componentes:** criar `store-header.spec.ts`; expandir `app.spec.ts`, `cart-drawer.spec.ts`, `gateway-config-dialog.spec.ts`, `storefront.page.spec.ts`, `checkout.page.spec.ts` (incluindo testes unitários com `CheckoutFacade` mockado + testes de integração com `HttpTestingController`) e `payment-status-card.spec.ts` (todos os estados `idle`/`loading`/`pending`/`approved`/`confirmed`/`cancelled`/`declined`/`expired`/`failed`/`error`, `mock` vs `staging`, `pix` vs `credit_card`, `copiedMessage` e todos os outputs).
- **Utilitários:** expandir `validators.spec.ts` (marcas `Elo` e fallback em `detectCardBrand`, parâmetros default de `Date`, CPF com `check === 10`, CNPJ com `remainder < 2`, validade ano anterior e mesmo ano) e criar `signals.spec.ts` cobrindo `resourceWithPreviousValue<T>` (loading preservando valor anterior válido, loading após erro, resolved/error).

## Ordem Incremental de Migração

1. **Fundação:** `@facades/*` em `tsconfig.json`, `GatewayConfigInput`, `@vitest/coverage-v8`, `vitest.config.ts` e configuração de coverage em `angular.json`.
2. **Shell & Overlays:** `ShellFacade` (+ `App` e `StoreHeaderComponent`), depois `CartFacade` (+ `CartDrawer`), depois `GatewayFacade` (+ `GatewayConfigDialog`).
3. **Storefront:** `StorefrontFacade` + `StorefrontPage`.
4. **Checkout:** `CheckoutFacade` + `CheckoutPage`.
5. **Fechamento de cobertura:** serviços, `PaymentStatusCard` e utilitários (`formatters.ts`, `validators.ts`, `signals.ts`) atingindo 100% em todas as métricas.
6. **Documentação e aceite final:** `README.md`, `tsc --noEmit` (app + spec), `prettier --check`, `npm run build` e `npm test -- --watch=false --coverage`.

## Risks / Trade-offs

- **PrimeNG `[(visible)]` vs sinais somente leitura** → Substituir two-way binding `model()` no `App` por `[visible]="shellFacade.cartDrawerOpen()"` e `(visibleChange)="shellFacade.setCartDrawerOpen($event)"`, mantendo `model(false)` apenas dentro do `CartDrawer`/`GatewayConfigDialog`.
- **Re-instalação de `devDependency` para coverage (`@vitest/coverage-v8`)** → Necessária porque o builder do Angular exige provedor de cobertura ausente no repositório. Não altera nenhuma dependência de runtime.
- **Ausência de ESLint no projeto** → Mitigada com `tsc --noEmit` estrito (app + spec), `prettier --check` e verificação de imports/ausência de `any` e `v8 ignore`.
- **Configuração de `coverageInclude` com `@angular/build:unit-test`** → Declarar `coverageInclude`, `coverageExclude` e `coverageReporters` em `angular.json` para respeitar o mecanismo de pré-check de sourcemaps do builder do Angular e evitar falsos negativos.
- **Branch coverage em funções auxiliares defensivas de `PaymentService`** → Cobrir explicitamente cada fallback e ramo de erro com testes direcionados em vez de usar comentários de exclusão ou remover lógica defensiva válida.
