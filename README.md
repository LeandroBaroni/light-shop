# LightShop — Loja Virtual & Checkout Staging (Juntos Se Faz)

Aplicação front-end exclusivamente client-side desenvolvida em **Angular 22.3**, **PrimeNG 21.1.10** (preset **Aura**), **@primeicons/angular 8**, **Tailwind CSS 4** e **Vitest 5**. A LightShop apresenta uma vitrine de **eletrônicos e periféricos de computador** (20 produtos) com carrinho reativo e fluxo completo de checkout integrado ao ambiente **Staging** da gateway **Juntos Se Faz** (`https://www.juntosefaz.com.br/gateway`), sem back-end próprio e sem credenciais embutidas no repositório.

## Funcionalidades

- **Vitrine responsiva (`/`):** catálogo LightShop com **20 produtos** (periféricos, áudio & vídeo e conectividade) usando imagens estáticas `.jpg` via `NgOptimizedImage`, filtro acessível por categoria (`Todos`, `Periféricos`, `Áudio & Vídeo`, `Conectividade`), preços em BRL (`pt-BR`) e controle de quantidade.
- **Navegação acessível em desktop e mobile:** links principais (`Catálogo` e `Checkout`) visíveis no cabeçalho tanto em desktop (`>= 640px`) quanto em mobile (`< 640px`), sem menu oculto.
- **Carrinho reativo e drawer padronizado:** resumo rápido em `p-drawer` (PrimeNG 21.1.10) seguindo o contrato `closeEvent = output<DrawerOutput<T>>()` e `handleClose()`.
- **Tema claro padrão e alternância para escuro:** a aplicação inicializa sempre em **light mode** (`class="light" data-theme="light"`), mantendo alternância manual para dark mode sincronizada entre Tailwind CSS 4 (`@custom-variant dark` + tokens `--color-primary`, `--color-secondary`, `--color-tertiary`) e PrimeNG Aura (`darkModeSelector: '.dark'`).
- **Checkout lazy-loaded (`/checkout`) com Signal Forms:** validação de nome, e-mail, CPF/CNPJ fictício formatado (com dígitos verificadores), referência editável do pedido, método de pagamento (`'pix' | 'credit_card'`), campos condicionais de cartão de crédito com máscara, validação pelo algoritmo de **Luhn**, validade futura (`MM/AA`) e CVV.
- **Notificações Toast PrimeNG:** `<p-toast position="top-right" />` + `MessageService` exibindo feedback `'success'` e `'error'` em todas as requisições da gateway (`GET /health`, criação de pedido/pagamento e ações de ciclo de vida).
- **Integração client-side com a gateway Juntos Se Faz (Staging):** `GET /health`, `POST /orders`, `POST /payments` e todas as ações de ciclo de vida (`/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`, `/retry`).
- **Pix simulado:** exibição de `pix_code` (`SIMULATED_PIX_NOT_PAYABLE_...`), aviso explícito de código não pagável e botão de cópia com fallback e anúncio acessível (`aria-live="polite"`).
- **Todos os estados visuais do pagamento:** `idle`, `loading` (`aria-busy="true"` e proteção contra duplo envio), `pending`, `approved` / `confirmed`, `cancelled` e `declined` / `failed` / `expired` / erro mapeado.
- **Alertas explícitos de sessão Staging:** aviso acessível no diálogo de configuração e indicador no cabeçalho sempre que o modo **Staging Juntos Se Faz** estiver selecionado/ativo sem Bearer token informado em memória.
- **Acessibilidade WCAG AA:** landmarks semânticos (`header`, `main`, `footer`), skip link, labels associados, `aria-invalid`, `aria-describedby`, resumo de erros com `role="alert"`, regiões `aria-live` e contraste adequado nos temas claro e escuro.

## Arquitetura de Pastas

```text
.env.example                        # Parâmetros públicos de referência (sem segredos)
public/
  images/products/                  # 20 fotos estáticas dos produtos (.jpg, sem base64)
src/
  index.html                        # lang="pt-BR" e metadados LightShop
  styles.css                        # Tokens Tailwind CSS 4, tema claro/escuro e foco acessível
  app/
    app.ts                          # Shell raiz (header, router-outlet, footer, overlays e toast)
    app.config.ts                   # providePrimeNG (Aura + .dark), provideHttpClient, locale pt-BR
    routes/app.routes.ts            # Rotas lazy-loaded ('', 'checkout', '**' -> '')
    core/
      facades/
        shell.facade.ts             # Estado/ações do shell (tema, contador, overlays, alerta Staging sem token)
        cart.facade.ts              # Orquestração do carrinho e navegação relacionada
        gateway.facade.ts           # Configuração da gateway, health check e toasts
      interfaces/                   # DrawerOutput<T>, Product, CartItem, Checkout, Payment/Gateway
      services/
        cart.service.ts             # Estado do carrinho com Signals
        theme.service.ts            # Alternância claro/escuro sincronizada
        gateway-session.service.ts  # Token em memória, base URL pública e status de health
        payment.service.ts          # REST v1 Staging, normalizador de erros e motor Mock transparente
      typings/paymentMethods.ts     # 'pix' | 'credit_card'
      utils/
        catalog.ts                  # Catálogo estático da LightShop (20 produtos)
        formatters.ts               # Máscaras puras (CPF/CNPJ, cartão, MM/AA) e gerador de referência
        validators.ts               # CPF/CNPJ, Luhn, validade MM/AA, CVV e amount finito positivo
        signals.ts                  # Helper resourceWithPreviousValue<T>
    components/                     # Lógica (.ts) e layout (.component.html) separados
      store-header/                 # store-header.ts + store-header.component.html (nav mobile + badge de modo)
      cart-drawer/                  # cart-drawer.ts + cart-drawer.component.html (p-drawer padronizado)
      gateway-config-dialog/        # gateway-config-dialog.ts + gateway-config-dialog.component.html (p-dialog padronizado)
      payment-status-card/          # payment-status-card.ts + payment-status-card.component.html (apresentacional)
    pages/                          # Lógica (.page.ts), layout (.page.html) e facades por feature
      storefront/                   # storefront.page.ts + storefront.page.html + facades/storefront.facade.ts
      checkout/                     # checkout.page.ts + checkout.page.html + facades/checkout.facade.ts
```

## Decisões Técnicas

1. **Angular 22.3 moderno:** componentes standalone implícitos (sem `standalone: true`), `OnPush` implícito, serviços com `@Service()` e `inject()`, estado com `signal()`/`computed()`, `input()`/`output()`/`model()` e controle de fluxo nativo (`@if`, `@for`, `@switch`).
2. **Signal Forms (`@angular/forms/signals`):** formulário totalmente model-driven, sem `null`/`undefined` no modelo, `hidden()` para o subgrupo de cartão quando `method === 'pix'`, e `submit()` assíncrono com foco guiado a partir do resumo `role="alert"`.
3. **PrimeNG 21.1.10 + `@primeicons/angular` 8:** uso de `<button pButton>` (`ButtonDirective`), `InputText`, `Drawer` e `Dialog` combinados com ícones SVG tree-shakeable de `@primeicons/angular` (sem depender da fonte legada `primeicons`).
4. **Path aliases do `tsconfig.json`:** imports consistentes com `@components/*`, `@facades/*`, `@interfaces/*`, `@services/*`, `@utils/*` e `@typings/*`.
5. **Padrão Facade (desacoplamento UI ↔ Serviços):** componentes container e páginas injetam exclusivamente sua Facade correspondente (`ShellFacade`, `CartFacade` e `GatewayFacade` como singletons `@Service()` em `core/facades/`; `StorefrontFacade` e `CheckoutFacade` como `@Injectable()` com escopo de componente em `pages/*/facades/` para preservar o lazy loading de `/checkout` e reinicializar estado transitório a cada visita). Facades expõem apenas sinais somente leitura (`asReadonly()` / `computed()`) e métodos de ação explícitos; `PaymentStatusCard` permanece puramente apresentacional.
6. **Privacidade dos dados de cartão:** ao enviar `POST /payments`, apenas metadados não sensíveis (`card_last4`, `card_brand`, `items_count`, `document_type`) compõem `metadata`; o número completo do cartão e o CVV nunca são persistidos nem incluídos em `metadata`.

## Fluxo Completo de Pagamentos (Passo a Passo)

1. **Vitrine (`/`):** navegue pelos **20 produtos** da LightShop (imagens `.jpg` em `public/images/products/`), filtre por categoria (`Todos`, `Periféricos`, `Áudio & Vídeo`, `Conectividade`) e adicione itens ao carrinho.
2. **Carrinho (`CartDrawer` / `CartFacade`):** abra o carrinho pelo cabeçalho (ou navegue diretamente em `Checkout` no menu principal, visível também em mobile `< 640px`), ajuste quantidades, remova itens e clique em **Ir para o checkout**.
3. **Checkout (`/checkout`, lazy-loaded):** preencha os dados do cliente (nome, e-mail, CPF/CNPJ fictício validado e referência editável do pedido) e escolha o método de pagamento:
   - **Pix:** oculta os campos de cartão automaticamente.
   - **Cartão de crédito:** exibe campos condicionais com máscara e validação de **Luhn**, validade futura (`MM/AA`) e CVV.
4. **Criação de pedido e pagamento (`PaymentService.createOrderAndPayment`):** ao submeter um formulário válido (com proteção contra duplo envio e `aria-busy="true"`), o sistema envia:
   - `POST /orders` com `amount`, `currency: "BRL"`, `reference`, `description`, `customer` e `metadata` sanitizados. (Caso `/orders` responda `404`, realiza fallback direto para `POST /payments`.)
   - `POST /payments` com `Authorization: Bearer <token>` (quando informado em memória) e apenas metadados não sensíveis (nunca PAN completo nem CVV).
5. **Estado `pending` e Pix simulado:** o cartão de status exibe o resultado retornado (`id`, `status`, `environment`, `simulated`). Para Pix, mostra o `pix_code` (`SIMULATED_PIX_NOT_PAYABLE_...`), alerta explícito de código não pagável e botão de cópia com anúncio acessível (`aria-live="polite"`).
6. **Ações de ciclo de vida do pagamento:** a partir da transação ativa é possível testar todas as transições suportadas pela gateway:
   - `POST /payments/:id/confirm` → estado `confirmed`
   - `POST /payments/:id/approve` → estado `approved`
   - `POST /payments/:id/decline` → estado `declined`
   - `POST /payments/:id/cancel` → estado `cancelled`
   - `POST /payments/:id/expire` → estado `expired`
   - `POST /payments/:id/retry` (em `declined`, `failed` ou `expired`) → retorna para `pending`
   - Todas as chamadas disparam toast PrimeNG (`severity: 'success'` ou `'error'`).
7. **Fallback em Modo Mock Local:** quando nenhum token é configurado ou após erros `401`, `503` ou falha de rede/CORS (`status 0`), a pessoa usuária pode operar em **Modo Mock Local**, claramente sinalizado no cabeçalho e no comprovante, gerando `pix_code` prefixado com `SIMULATED_PIX_NOT_PAYABLE_MOCK_` e permitindo percorrer todas as transições localmente sem simular aprovação real da gateway.

## Instalação e Execução

Pré-requisitos: Node.js 20+ (ou 22+) e npm.

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento (http://localhost:4304)
npm run dev

# Executar testes unitários e de integração (Vitest)
npm test -- --watch=false

# Executar testes com verificação rígida de 100% de cobertura (V8, perFile)
npm test -- --watch=false --coverage

# Gerar build de produção em dist/light-shop/
npm run build
```

## Variáveis de Ambiente (`.env.example`)

O arquivo [`.env.example`](./.env.example) na raiz do repositório lista exclusivamente **parâmetros públicos de referência para navegador**, espelhando os valores padrão definidos em `GatewaySessionService`:

- `PUBLIC_GATEWAY_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1` — URL base pública da API REST v1 de Staging da gateway Juntos Se Faz.
- `PUBLIC_GATEWAY_DEFAULT_MODE=mock` — modo inicial padrão (`"mock"` ou `"staging"`).

Por se tratar de uma SPA 100% front-end (sem back-end/BFF próprio), **nenhum segredo, Bearer token privado, API key ou _client secret_ deve ser colocado em arquivos `.env*`**, pois qualquer valor embutido no cliente fica exposto ao navegador. O token de Staging é informado apenas em tempo de execução pela interface e permanece exclusivamente em memória.

## Configuração Segura do Token de Staging

1. Acesse a aplicação no navegador.
2. Clique no indicador de modo no cabeçalho (**Modo Mock Local** / **Staging Juntos Se Faz** / **Staging (sem token)**) para abrir o diálogo de configuração.
3. Selecione o modo **Staging Juntos Se Faz**, informe seu token Bearer de staging no campo mascarado e clique em **Aplicar configuração**.
   - Caso **Staging Juntos Se Faz** seja selecionado com o campo vazio, o diálogo exibe um aviso acessível (`role="status"`) alertando que requisições autenticadas podem retornar `401 invalid_token`. Se esse modo for aplicado mesmo sem token, o cabeçalho também exibe o alerta visual **Staging (sem token)** (**Staging!** em mobile).
4. Opcionalmente, clique em **Verificar status do Staging** para testar `GET /health` diretamente contra `https://www.juntosefaz.com.br/gateway/api/v1/health` usando **exatamente** o valor atual do campo de token do diálogo (inclusive vazio, sem enviar cabeçalho `Authorization`). Ao finalizar, o token e a URL base anteriores da sessão são restaurados automaticamente.
5. Para remover o token imediatamente, utilize o botão **Limpar token**.

## Segurança Client-Side, Limitações de CORS e Modo Mock

- **Sem back-end e sem segredos embutidos:** esta aplicação é uma SPA estática. Nenhum token privado, _client secret_ ou credencial administrativa está presente no código-fonte, arquivos de configuração ou repositório Git.
- **Armazenamento apenas em memória:** o token informado pela interface vive exclusivamente em um `signal()` privado dentro de `GatewaySessionService` e não é gravado em `localStorage`, `sessionStorage`, cookies, URL ou logs. Ao recarregar ou fechar a aba, o token é descartado.
- **Limitações de Bearer tokens no navegador e CORS:** em arquiteturas de produção, credenciais Bearer privadas **nunca** devem ser manipuladas pelo front-end — o recomendado é um BFF/back-end dedicado que faça a mediação com a gateway. Além disso, chamadas diretas da origem local (ex.: `http://localhost:4304`) para `https://www.juntosefaz.com.br/gateway/api/v1` com cabeçalho `Authorization` podem ser bloqueadas por política de CORS do servidor.
- **Tratamento explícito de erros:** a camada `PaymentService.normalizeGatewayError` mapeia `401 invalid_token`, `422 invalid_amount`, `429 rate_limit`, `503 sandbox_unavailable`, `400/413/500 request_error` e falhas de rede/CORS (`status 0`) com orientação clara de recuperação.
- **Modo Mock Local transparente:** quando nenhum token é configurado (ou quando a pessoa avaliadora escolhe alternar após um bloqueio de CORS/`401`/`503`), a aplicação opera em **Modo Mock Local**, sinalizado de forma persistente no cabeçalho e dentro de cada comprovante/estado. Esse modo **nunca** simula aprovação real da gateway Juntos Se Faz e gera códigos Pix prefixados com `SIMULATED_PIX_NOT_PAYABLE_MOCK_`.

## Checklist de Entrega (Seção 10)

| Item                                            | Status / Observação                                                                                                                                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código-fonte e build de produção                | Disponível neste repositório (`npm run build` gera `dist/light-shop/`)                                                                                                                               |
| Arquivo `.env.example`                          | Criado na raiz com parâmetros públicos (`PUBLIC_GATEWAY_BASE_URL`, `PUBLIC_GATEWAY_DEFAULT_MODE`), sem segredos                                                                                      |
| README com instalação, execução e testes        | Documentado acima (`npm install`, `npm run dev`, `npm test -- --watch=false --coverage`, `npm run build`)                                                                                            |
| Passo a passo do fluxo de pagamentos            | Documentado na seção **Fluxo Completo de Pagamentos (Passo a Passo)**                                                                                                                                |
| Segurança client-side e ausência de credenciais | Token mantido apenas em memória (`GatewaySessionService`), sem persistência nem segredos versionados                                                                                                 |
| Testes automatizados e cobertura                | Vitest com `@vitest/coverage-v8` e threshold rígido de 100% (`perFile: true`)                                                                                                                        |
| Uso de Inteligência Artificial                  | Documentado na seção abaixo                                                                                                                                                                          |
| Banco de dados (schema, migrations, seed)       | **Não aplicável (aplicação 100% front-end sem back-end próprio)**                                                                                                                                    |
| Swagger UI próprio                              | **Não aplicável (aplicação 100% front-end sem back-end próprio)** — documentação da gateway externa em <https://www.juntosefaz.com.br/gateway>                                                       |
| URL de API hospedada própria                    | **Não aplicável (aplicação 100% front-end sem back-end próprio)** — gateway externa de Staging consumida em <https://www.juntosefaz.com.br/gateway> (`https://www.juntosefaz.com.br/gateway/api/v1`) |

## Uso de Inteligência Artificial

Em conformidade com os requisitos do desafio, documentamos abaixo o uso de ferramentas de IA durante o desenvolvimento:

- **Ferramentas utilizadas:** assistente de engenharia de software com IA (workflow OpenSpec integrado ao repositório) operando com modelos da família Gemini no ambiente Antigravity.
- **Etapas e funcionalidades auxiliadas:**
  - Planejamento estruturado via `/openspec-propose` (`proposal.md`, delta `specs/`, `design.md` e `tasks.md`).
  - Geração assistida dos contratos TypeScript (`core/interfaces/`), utilitários puros de formatação/validação (`CPF/CNPJ`, `Luhn`, validade `MM/AA`, `CVV`) e organização dos 20 produtos do catálogo em `src/app/core/utils/catalog.ts` com imagens `.jpg` em `public/images/products/`.
  - Implementação assistida dos serviços (`CartService`, `ThemeService`, `GatewaySessionService`, `PaymentService`), Facades (`ShellFacade`, `CartFacade`, `GatewayFacade`, `StorefrontFacade`, `CheckoutFacade`), componentes PrimeNG 21.1.10 (`StoreHeader`, `CartDrawer`, `GatewayConfigDialog`, `PaymentStatusCard`) e páginas (`StorefrontPage`, `CheckoutPage` com Angular 22 Signal Forms).
  - Geração inicial da suíte de testes unitários e de integração com Vitest e rascunho desta documentação.
- **Revisão, validação e testes executados:**
  - Inspeção direta das APIs reais instaladas em `node_modules` (`@angular/forms/signals`, `primeng@21.1.10`, `@primeicons/angular@8.1.0`).
  - Execução de `npx tsc --noEmit -p tsconfig.app.json`, `npx tsc --noEmit -p tsconfig.spec.json` e `npm run build` (com code-splitting validado para a rota lazy `/checkout`).
  - Execução integral da suíte Vitest (`npm test -- --watch=false --coverage`) cobrindo validadores, Facades, serviços, chamadas HTTP mockadas (`HttpTestingController`), mapeamento de erros (`401`, `422`, `429`, `503`, `400`, `413`, `500`, `0`), fluxo completo do checkout e atributos de acessibilidade com 100% de cobertura por arquivo.
  - Correção de incompatibilidade identificada pelo compilador Angular 22 (`NG8022`: uso de `[class.p-invalid]` no lugar de `[invalid]` em inputs gerenciados por `[formField]`).
  - Revisão de segurança estática confirmando ausência de tokens/segredos embutidos ou persistência em Web Storage.
