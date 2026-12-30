# Design

## Context

O repositório `light-shop` possui apenas o scaffold inicial em Angular 22.3.0, PrimeNG 22.1.7 (preset Aura), `@primeicons/angular` 8.1.0, Tailwind CSS 4.1.12 e Vitest 5.0.0. Já existem os seguintes elementos base que devem ser reaproveitados:

- `src/app/core/services/payment.service.ts` (`@Service()` vazio)
- `src/app/core/typings/paymentMethods.ts` (`export type PaymentMethods = 'pix' | 'credit_card'`)
- `src/app/core/utils/signals.ts` (`resourceWithPreviousValue<T>`)
- `src/app/routes/app.routes.ts` (vazio)
- `src/styles.css` com `@custom-variant dark` e tokens `--color-primary` (`#660066`), `--color-secondary` (`#8e4585` / `#c97fc0`) e `--color-tertiary` (`#007a7a` / `#38c6c6`)
- Path aliases em `tsconfig.json`: `@components/*`, `@enums/*`, `@interfaces/*`, `@guards/*`, `@exceptions/*`, `@services/*`, `@directives/*`, `@utils/*`, `@pipes/*`, `@typings/*`

Restrições de projeto (ver `.gemini/GEMINI.md` e `proposal.md`): standalone e `OnPush` implícitos (não declarar `standalone: true` nem `changeDetection: ChangeDetectionStrategy.OnPush`), `@Service()` + `inject()`, `input()` / `output()` / `model()`, `host: {}` no lugar de `@HostBinding`/`@HostListener`, `@if`/`@for`/`@switch`, sem `CommonModule`, sem `ngClass`/`ngStyle`, `NgOptimizedImage` para imagens estáticas (sem base64 inline), Signal Forms (`@angular/forms/signals`), WCAG AA / compatibilidade AXE, e padronização de `p-drawer`/`p-dialog` com `closeEvent = output<DrawerOutput<T>>()` e `handleClose()`.

Para motivação e requisitos comportamentais completos, veja [proposal.md](./proposal.md) e os arquivos em [specs/](./specs/).

## Goals / Non-Goals

**Goals:**
- Estruturar uma arquitetura modular e enxuta alinhada às pastas existentes em `src/app/` e aos aliases de `tsconfig.json`.
- Integrar com segurança a API REST v1 Staging da Juntos Se Faz (`https://www.juntosefaz.com.br/gateway/api/v1`) sem embutir ou persistir credenciais, com fallback transparente para modo Mock local.
- Garantir experiência responsiva, acessível (WCAG AA) e consistente entre tema claro/escuro (Tailwind CSS 4 + PrimeNG Aura).
- Usar Signal Forms (`@angular/forms/signals`) de ponta a ponta no checkout com validações condicionais e máscaras sem conflito de CVA.

**Non-Goals:**
- Criar servidor back-end, proxy Vite/Node ou armazenamento persistente de tokens.
- Implementar banco de dados ou persistência de pedidos entre recarregamentos (o carrinho vive em memória via Signals; opcionalmente pode manter apenas o tema escolhido sem afetar segurança).
- Adicionar novas dependências externas além das já instaladas no `package.json`.

## Decisions

### 1. Arquitetura de Pastas e Mapeamento de Módulos

Os novos arquivos seguirão exatamente a organização já preparada em `src/app/` e os aliases do `tsconfig.json`:

```text
public/
  images/products/            # Imagens estáticas SVG/PNG otimizadas (sem base64 inline)
src/app/
  app.ts                      # Shell raiz (StoreHeader, router-outlet, rodapé semântico)
  app.config.ts               # providePrimeNG (Aura + darkModeSelector), provideHttpClient, locale pt-BR
  routes/
    app.routes.ts             # Rotas lazy-loaded: '' (StorefrontPage), 'checkout' (CheckoutPage), '**' -> ''
  core/
    interfaces/
      drawer-output.interface.ts   # DrawerOutput<T = void>
      product.interface.ts         # Product, ProductCategory
      cart.interface.ts            # CartItem
      checkout.interface.ts        # CheckoutFormModel, CheckoutErrorItem
      payment.interface.ts         # GatewayMode, PaymentLifecycleState, PaymentRequest, PaymentResponse, GatewayError, HealthResponse
    services/
      cart.service.ts              # Estado reativo do carrinho (Signals + computed)
      theme.service.ts             # Alternância claro/escuro sincronizada com .dark / .light
      gateway-session.service.ts   # Token em memória, baseUrl pública, modo 'staging' | 'mock', healthCheck
      payment.service.ts           # Integração REST v1 Staging + motor de simulação Mock + normalizador de erros
    typings/
      paymentMethods.ts            # Reaproveita PaymentMethods ('pix' | 'credit_card')
    utils/
      signals.ts                   # Reaproveita resourceWithPreviousValue<T>
      catalog.ts                   # Catálogo estático LightShop (eletrônicos e periféricos de computador)
      validators.ts                # CPF/CNPJ, algoritmo de Luhn, validade MM/AA, CVV, e-mail
      formatters.ts                # Máscaras puras (CPF/CNPJ, cartão, MM/AA, apenas dígitos) e gerador de referência
  components/                      # Cada componente separa lógica (.ts) e layout (.component.html)
    store-header/                  # store-header.ts + store-header.component.html
    cart-drawer/                   # cart-drawer.ts + cart-drawer.component.html (p-drawer padronizado)
    gateway-config-dialog/         # gateway-config-dialog.ts + gateway-config-dialog.component.html (p-dialog padronizado)
    payment-status-card/           # payment-status-card.ts + payment-status-card.component.html
  pages/                           # Cada página separa lógica (.page.ts) e layout (.page.html)
    storefront/                    # storefront.page.ts + storefront.page.html
    checkout/                      # checkout.page.ts + checkout.page.html
  shared/
    pipes/                         # Pipes auxiliares enxutos se necessários (ex.: cardMask / docMask)
```

*Alternativa considerada*: criar pastas por feature (`features/store`, `features/checkout`). Descartada porque o repositório já criou explicitamente `components/`, `pages/`, `routes/`, `core/` e `shared/` com path aliases em `tsconfig.json`.

### 2. Roteamento Lazy-Loaded

- `''` → `loadComponent(() => import('../pages/storefront/storefront.page').then(m => m.StorefrontPage))`
- `'checkout'` → `loadComponent(() => import('../pages/checkout/checkout.page').then(m => m.CheckoutPage))`
- `'**'` → `redirectTo: ''`

*Racional*: mantém o bundle inicial enxuto e isola o código de checkout/gateway sob demanda.

### 3. PrimeNG 22 (Aura) + `@primeicons/angular` v8 + Tailwind CSS 4

- **Ícones via `@primeicons/angular` (não usar `<i class="pi pi-...">`)**: o pacote de fonte `primeicons` **não** está instalado; apenas `@primeicons/angular` 8.1.0 está disponível em `package.json`. Os componentes devem importar ícones SVG tree-shakeable (ex.: `import { ShoppingCart } from '@primeicons/angular/shopping-cart'`, `Copy`, `Sun`, `Moon`, `Lock`, `CheckCircle`, `ExclamationTriangle`, etc.) ou `PIcon` de `@primeicons/angular/p-icon`.
- **Sincronização de tema claro/escuro**: configurar `providePrimeNG({ theme: { preset: Aura, options: { darkModeSelector: '.dark' } } })` em `app.config.ts`. O `ThemeService` inicializa sempre em `'light'` (em conjunto com `<html lang="pt-BR" class="light" data-theme="light">` em `src/index.html`), independentemente do `prefers-color-scheme`, permitindo alternar manualmente entre `.light` e `.dark`.
- **Notificações Toast PrimeNG**: prover `MessageService` (`primeng/api`) em `app.config.ts` e montar `<p-toast position="top-right" />` (`primeng/toast`) em `App`. Todas as requisições da gateway (`GET /health`, criação de pedido/pagamento e ações de ciclo de vida) disparam `messageService.add({ severity: 'success' | 'error', summary, detail })` conforme o resultado.
- **Contraste WCAG AA com tokens existentes**: no modo escuro, `#660066` tem baixo contraste como texto sobre fundo escuro; portanto, `--color-primary` deve ser usado como fundo de botão/superfície de destaque com texto branco (`#ffffff`), enquanto textos de destaque/links no modo escuro usam `--color-secondary` (`#c97fc0`) e `--color-tertiary` (`#38c6c6`). Em tema claro, validar contraste mínimo de 4.5:1 para todos os textos e badges.
- **Locale `pt-BR`**: registrar `registerLocaleData(localePt)` e prover `{ provide: LOCALE_ID, useValue: 'pt-BR' }` em `app.config.ts` para que `CurrencyPipe` formate corretamente valores em Real (`R$ 299,90`).

### 4. Contrato Padronizado de Overlays (`DrawerOutput<T>`)

Definir `src/app/core/interfaces/drawer-output.interface.ts`:

```ts
export interface DrawerOutput<T = void> {
  confirmed: boolean;
  data?: T;
}
```

- `CartDrawer` (`p-drawer`) e `GatewayConfigDialog` (`p-dialog`) expõem:
  - `readonly visible = model(false);` (ou `input<boolean>` + controle interno)
  - `readonly closeEvent = output<DrawerOutput<T>>();`
  - `handleClose(confirmed = false, data?: T): void` que fecha a overlay e emite `closeEvent.emit({ confirmed, data })`.
- No `p-drawer` / `p-dialog`, `(onHide)` chama `handleClose(false)` de forma idempotente (guardando contra emissão dupla ao fechar por botão).

### 5. Imagens Estáticas com `NgOptimizedImage`

- Criar ilustrações vetoriais estilizadas e leves em `public/images/products/*.svg` representando eletrônicos e periféricos de computador (teclado mecânico, mouse sem fio, headset wireless, webcam 4K, hub USB-C e SSD externo NVMe) e consumi-las com `<img ngSrc="/images/products/..." width="..." height="..." [alt]="..." />`.
- O primeiro produto/destaque visível acima da dobra recebe `priority`.
- Nenhuma imagem usará data URI/base64 inline (restrição explícita do `NgOptimizedImage`).

### 6. Formulário de Checkout com Signal Forms (`@angular/forms/signals`)

- **Modelo não anulável**: `CheckoutFormModel` usa exclusivamente strings não vazias/vazias (`''`) e `PaymentMethods` (`'pix'`), nunca `null` ou `undefined`.
- **Schema de validação**:
  - `required` e comprimento mínimo para `name`, `email` (`email()`), `document` (validador customizado `validate()` para CPF/CNPJ com dígitos verificadores e rejeição de sequências repetidas) e `reference`.
  - `hidden()` + `applyWhen()` para o subgrupo `card` quando `method === 'pix'`, garantindo que campos ocultos não bloqueiem o envio.
  - Quando `method === 'credit_card'`: `required` para `card.number`, `card.holder`, `card.expiry`, `card.cvv`; `validate()` com algoritmo de Luhn (13–19 dígitos) em `card.number`; validação `MM/AA` futura em `card.expiry`; validação `/^\d{3,4}$/` em `card.cvv`.
- **Compatibilidade com `[formField]`**: usar elementos nativos `<input [formField]="..." />` e `<input type="radio" value="pix" [formField]="..." />` estilizados com PrimeNG (`pInputText`) e Tailwind CSS 4. Não aplicar `[disabled]`, `[readonly]`, `[value]`, `min` ou `max` no template junto com `[formField]` (regras ficam no schema).
- **Formatação / Máscaras**: aplicar handlers `(input)` que higienizam e formatam o valor via funções puras (`formatCpfCnpj`, `formatCardNumber`, `formatExpiry`, `digitsOnly`) e atualizam o model signal de forma síncrona/limpa, preservando a validação reativa.
- **Resumo acessível de erros**: ao submeter via `submit(this.checkoutForm, async () => { ... })`, os campos são marcados como tocados automaticamente. Um `computed()` agrega os erros visíveis em `CheckoutErrorItem[]` (`fieldId`, `label`, `message`), exibidos em um bloco `role="alert"` com botões/links que movem o foco (`document.getElementById(item.fieldId)?.focus()`) para o campo correspondente.
- **Privacidade dos dados fictícios de cartão**: no payload enviado à gateway (`metadata`), enviar apenas informações não sensíveis (`card_last4`, `card_brand`, `items_count`, `document_type`), nunca o PAN completo nem o CVV.

### 7. Integração Client-Side, Sessão Segura e Modo Mock

- **Base URL pública**: `https://www.juntosefaz.com.br/gateway/api/v1` (configurável apenas como parâmetro público não sensível na sessão se necessário; padrão aponta para o staging oficial).
- **`GatewaySessionService` (`@Service()`)**:
  - Sinais privados mantidos **exclusivamente em memória**: `token`, `mode` (`'mock' | 'staging'`), `baseUrl`, `healthStatus`.
  - Nenhum token é escrito em `localStorage`, `sessionStorage`, cookies, URL ou `console.log`.
  - `hasToken = computed(() => this.token().trim().length > 0)`.
  - Modo inicial padrão: `'mock'` enquanto não há token informado; ao salvar um token válido no `GatewayConfigDialog`, o usuário pode operar em `'staging'` (e retornar a `'mock'` a qualquer momento).
- **`PaymentService` (`@Service()`)**:
  - Usa `HttpClient` (configurado via `provideHttpClient()` em `app.config.ts`).
  - Injeta `Authorization: Bearer <token>` apenas quando `mode === 'staging'` e `hasToken()` é verdadeiro, via `HttpHeaders` criado por chamada (evita acoplar interceptor global a outros domínios).
  - Endpoints implementados:
    - `GET /health` (expondo também suporte via `httpResource` + `resourceWithPreviousValue` onde reativo ou método imperativo para ação explícita "Verificar status do Staging")
    - `POST /orders` (criação de pedido opcional/encadeável)
    - `POST /payments` (payload com `amount` positivo finito, `currency: 'BRL'`, `reference`, `method`, `name`, `email`, `description`, `metadata`)
    - `POST /payments/:id/confirm`
    - `POST /payments/:id/approve`
    - `POST /payments/:id/decline`
    - `POST /payments/:id/cancel`
    - `POST /payments/:id/expire`
    - `POST /payments/:id/retry`
  - **Normalização defensiva de resposta**: o normalizador aceita pequenas variações de envelope da gateway (`data` aninhado ou objeto plano, `pix_code` ou `pixCode`, `environment`, `simulated`, `status`, `id`), produzindo um `PaymentTransaction` tipado e consistente para a UI.
  - **Mapeamento explícito de erros (`normalizeGatewayError`)**:
    - `status === 401` → `{ code: 'invalid_token', httpStatus: 401, retryable: false, suggestMock: true, message: '...' }`
    - `status === 422` → `{ code: 'invalid_amount', httpStatus: 422, retryable: false, suggestMock: false, message: '...' }`
    - `status === 429` → `{ code: 'rate_limit', httpStatus: 429, retryable: true, suggestMock: false, message: '...' }`
    - `status === 503` → `{ code: 'sandbox_unavailable', httpStatus: 503, retryable: true, suggestMock: true, message: '...' }`
    - `status === 400 | 413 | 500` → `{ code: 'request_error', httpStatus: status, retryable: status >= 500, suggestMock: false, message: '...' }`
    - `status === 0` → `{ code: 'network_or_cors', httpStatus: 0, retryable: true, suggestMock: true, message: '...' }`
  - **Motor Mock transparente**: quando `mode === 'mock'`, as operações retornam respostas locais tipadas com pequeno atraso simulado (ou síncrono/configurável para testes), marcando `source: 'mock'`, `environment: 'mock-local'`, `simulated: true`, IDs prefixados com `mock_pay_...` e `pix_code` prefixado com `SIMULATED_PIX_NOT_PAYABLE_`. Nunca exibe rótulo sugerindo aprovação real da gateway.

### 8. Máquina de Estados Visual do Pagamento

```text
idle
  └─[submit válido]──► loading
                         ├─[erro HTTP / rede]──► error (opções: retry / editar dados / alternar para mock)
                         └─[resposta criada]──► pending (id, status, environment, simulated, pix_code)
                                                  ├─[/confirm]──► confirmed (comprovante + novo pedido)
                                                  ├─[/approve]──► approved  (comprovante + novo pedido)
                                                  ├─[/cancel]───► cancelled (retomar checkout / novo pedido)
                                                  ├─[/decline]──► declined  (/retry / editar dados)
                                                  └─[/expire]───► expired   (/retry / editar dados)
```

- Uma guarda `if (this.uiState() === 'loading') return;` protege todas as ações de criação e transição contra duplo envio.
- `aria-busy="true"` é aplicado ao container principal durante `loading`.
- Cópia de `pix_code`: tenta `navigator.clipboard.writeText(code)` com fallback via `textarea` temporário + `document.execCommand('copy')` e anúncio acessível via `aria-live="polite"`.

### 9. Estratégia de Testes com Vitest

- Usar `TestBed`, `provideHttpClient()`, `provideHttpClientTesting()` e `HttpTestingController` para testar `PaymentService` (headers, payloads, endpoints de ciclo de vida, erros `401`, `422`, `429`, `503`, `400`, `413`, `500`, `0` e fallback mock).
- Testar `validators.ts` e `formatters.ts` (CPF/CNPJ, Luhn, validade `MM/AA`, CVV, formatação).
- Testar `CartService` (adição, incremento/decremento, remoção, cálculo de total, limpeza).
- Testar `CheckoutPage` (validações inline, exibição condicional de cartão, resumo `role="alert"`, bloqueio de envio inválido, transições `idle` → `loading` → `pending` → `approved`/`confirmed`/`cancelled`/`declined`/`expired`, proteção contra duplo envio).
- Testar `StorefrontPage` e `CartDrawer`/`GatewayConfigDialog` (contrato `closeEvent`/`handleClose()`, labels, nomes acessíveis).
- Atualizar `src/app/app.spec.ts` para refletir o novo shell da LightShop (o teste atual busca `Hello, light-shop`, que não existe mais no `App`).

## Risks / Trade-offs

- **[Bloqueio de CORS no navegador contra a API Staging]** → Chamadas diretas da origem `localhost:4304` para `https://www.juntosefaz.com.br/gateway/api/v1` com header `Authorization: Bearer` podem ser bloqueadas por CORS dependendo da política do servidor. **Mitigação**: mapear `status === 0` explicitamente como erro de rede/CORS, nunca disfarçar como sucesso, oferecer botão direto para alternar para o Modo Mock transparente e documentar a limitação e alternativas server-side no `README.md`.
- **[Diferenças de schema na resposta do Staging]** → Endpoints de staging podem retornar campos em snake_case/camelCase ou envelopados em `{ data: ... }`. **Mitigação**: centralizar mapeamento defensivo em função normalizadora única dentro de `payment.service.ts` e validar o contrato real com segurança de tipos (`unknown` + type guards).
- **[Interferência entre máscaras manuais e Signal Forms]** → Atualizar o model signal durante digitação pode mover o cursor em certos inputs se não for tratado com cuidado. **Mitigação**: usar formatação determinística apenas para caracteres válidos e manter testes cobrindo a atualização reativa do valor no model.
- **[Contraste em tema escuro com `--color-primary: #660066`]** → Cor primária escura aplicada como texto falha no critério WCAG AA em fundo escuro. **Mitigação**: restringir `--color-primary` a superfícies/botões com texto branco e utilizar `--color-secondary`/`--color-tertiary` ajustados para textos e links no modo escuro.
- **[Uso de `providePrimeNG` e `NgOptimizedImage` no jsdom/Vitest]** → Componentes PrimeNG ou `NgOptimizedImage` podem exigir `width`/`height` explícitos e mocks simples de `matchMedia` e `navigator.clipboard`. **Mitigação**: definir sempre `width`/`height` em imagens e preparar stubs seguros no ambiente de teste.
