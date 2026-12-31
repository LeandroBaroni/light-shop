# LightShop — Loja Virtual & Checkout Staging (Juntos Se Faz)

Aplicação front-end exclusivamente client-side desenvolvida em **Angular 22.3**, **PrimeNG 22** (preset **Aura**), **@primeicons/angular 8**, **Tailwind CSS 4** e **Vitest 5**. A LightShop apresenta uma vitrine de **eletrônicos e periféricos de computador** com carrinho reativo e fluxo completo de checkout integrado ao ambiente **Staging** da gateway **Juntos Se Faz**, sem back-end próprio e sem credenciais embutidas no repositório.

## Funcionalidades

- **Vitrine responsiva (`/`):** catálogo LightShop (teclados, mouses, headset, webcam 4K, hub USB-C e SSD NVMe) com imagens estáticas via `NgOptimizedImage`, filtro acessível por categoria (`Todos`, `Periféricos`, `Áudio & Vídeo`, `Conectividade`), preços em BRL (`pt-BR`) e controle de quantidade.
- **Carrinho reativo e drawer padronizado:** resumo rápido em `p-drawer` (PrimeNG 22) seguindo o contrato `closeEvent = output<DrawerOutput<T>>()` e `handleClose()`.
- **Tema claro padrão e alternância para escuro:** a aplicação inicializa sempre em **light mode** (`class="light" data-theme="light"`), mantendo alternância manual para dark mode sincronizada entre Tailwind CSS 4 (`@custom-variant dark` + tokens `--color-primary`, `--color-secondary`, `--color-tertiary`) e PrimeNG Aura (`darkModeSelector: '.dark'`).
- **Checkout lazy-loaded (`/checkout`) com Signal Forms:** validação de nome, e-mail, CPF/CNPJ fictício formatado (com dígitos verificadores), referência editável do pedido, método de pagamento (`'pix' | 'credit_card'`), campos condicionais de cartão de crédito com máscara, validação pelo algoritmo de **Luhn**, validade futura (`MM/AA`) e CVV.
- **Notificações Toast PrimeNG:** `<p-toast position="top-right" />` + `MessageService` exibindo feedback `'success'` e `'error'` em todas as requisições da gateway (`GET /health`, criação de pedido/pagamento e ações de ciclo de vida).
- **Integração client-side com a gateway Juntos Se Faz (Staging):** `GET /health`, `POST /orders`, `POST /payments` e todas as ações de ciclo de vida (`/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`, `/retry`).
- **Pix simulado:** exibição de `pix_code` (`SIMULATED_PIX_NOT_PAYABLE_...`), aviso explícito de código não pagável e botão de cópia com fallback e anúncio acessível (`aria-live="polite"`).
- **Todos os estados visuais do pagamento:** `idle`, `loading` (`aria-busy="true"` e proteção contra duplo envio), `pending`, `approved` / `confirmed`, `cancelled` e `declined` / `failed` / `expired` / erro mapeado.
- **Acessibilidade WCAG AA:** landmarks semânticos (`header`, `main`, `footer`), skip link, labels associados, `aria-invalid`, `aria-describedby`, resumo de erros com `role="alert"`, regiões `aria-live` e contraste adequado nos temas claro e escuro.

## Arquitetura de Pastas

```text
public/
  images/products/                  # Ilustrações vetoriais estáticas (SVG, sem base64)
src/
  index.html                        # lang="pt-BR" e metadados LightShop
  styles.css                        # Tokens Tailwind CSS 4, tema claro/escuro e foco acessível
  app/
    app.ts                          # Shell raiz (header, banner mock, router-outlet, footer, overlays)
    app.config.ts                   # providePrimeNG (Aura + .dark), provideHttpClient, locale pt-BR
    routes/app.routes.ts            # Rotas lazy-loaded ('', 'checkout', '**' -> '')
    core/
      facades/
        shell.facade.ts             # Estado/ações do shell (tema, contador, overlays)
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
        catalog.ts                  # Catálogo estático da LightShop
        formatters.ts               # Máscaras puras (CPF/CNPJ, cartão, MM/AA) e gerador de referência
        validators.ts               # CPF/CNPJ, Luhn, validade MM/AA, CVV e amount finito positivo
        signals.ts                  # Helper resourceWithPreviousValue<T>
    components/                     # Lógica (.ts) e layout (.component.html) separados
      store-header/                 # store-header.ts + store-header.component.html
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
3. **PrimeNG 22 + `@primeicons/angular` 8:** uso de `<button pButton>` (`ButtonDirective`), `InputText`, `Drawer` e `Dialog` combinados com ícones SVG tree-shakeable de `@primeicons/angular` (sem depender da fonte legada `primeicons`).
4. **Path aliases do `tsconfig.json`:** imports consistentes com `@components/*`, `@facades/*`, `@interfaces/*`, `@services/*`, `@utils/*` e `@typings/*`.
5. **Padrão Facade (desacoplamento UI ↔ Serviços):** componentes container e páginas injetam exclusivamente sua Facade correspondente (`ShellFacade`, `CartFacade` e `GatewayFacade` como singletons `@Service()` em `core/facades/`; `StorefrontFacade` e `CheckoutFacade` como `@Injectable()` com escopo de componente em `pages/*/facades/` para preservar o lazy loading de `/checkout` e reinicializar estado transitório a cada visita). Facades expõem apenas sinais somente leitura (`asReadonly()` / `computed()`) e métodos de ação explícitos; `PaymentStatusCard` permanece puramente apresentacional.
6. **Privacidade dos dados de cartão:** ao enviar `POST /payments`, apenas metadados não sensíveis (`card_last4`, `card_brand`, `items_count`, `document_type`) compõem `metadata`; o número completo do cartão e o CVV nunca são persistidos nem incluídos em `metadata`.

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

## Configuração Segura do Token de Staging

1. Acesse a aplicação no navegador.
2. Clique no indicador de modo no cabeçalho (**Modo Mock Local** / **Staging Juntos Se Faz**) ou em **Configurar token de staging**.
3. Selecione o modo **Staging Juntos Se Faz**, informe seu token Bearer de staging no campo mascarado e clique em **Aplicar configuração**.
4. Opcionalmente, clique em **Verificar status do Staging** para testar `GET /health` diretamente contra `https://www.juntosefaz.com.br/gateway/api/v1/health`.
5. Para remover o token imediatamente, utilize o botão **Limpar token**.

## Segurança Client-Side, Limitações de CORS e Modo Mock

- **Sem back-end e sem segredos embutidos:** esta aplicação é uma SPA estática. Nenhum token privado, _client secret_ ou credencial administrativa está presente no código-fonte, arquivos de configuração ou repositório Git.
- **Armazenamento apenas em memória:** o token informado pela interface vive exclusivamente em um `signal()` privado dentro de `GatewaySessionService` e não é gravado em `localStorage`, `sessionStorage`, cookies, URL ou logs. Ao recarregar ou fechar a aba, o token é descartado.
- **Limitações de Bearer tokens no navegador e CORS:** em arquiteturas de produção, credenciais Bearer privadas **nunca** devem ser manipuladas pelo front-end — o recomendado é um BFF/back-end dedicado que faça a mediação com a gateway. Além disso, chamadas diretas da origem local (ex.: `http://localhost:4304`) para `https://www.juntosefaz.com.br/gateway/api/v1` com cabeçalho `Authorization` podem ser bloqueadas por política de CORS do servidor.
- **Tratamento explícito de erros:** a camada `PaymentService.normalizeGatewayError` mapeia `401 invalid_token`, `422 invalid_amount`, `429 rate_limit`, `503 sandbox_unavailable`, `400/413/500 request_error` e falhas de rede/CORS (`status 0`) com orientação clara de recuperação.
- **Modo Mock Local transparente:** quando nenhum token é configurado (ou quando a pessoa avaliadora escolhe alternar após um bloqueio de CORS/`401`/`503`), a aplicação opera em **Modo Mock Local**, sinalizado de forma persistente no cabeçalho, na faixa superior e dentro de cada comprovante/estado. Esse modo **nunca** simula aprovação real da gateway Juntos Se Faz e gera códigos Pix prefixados com `SIMULATED_PIX_NOT_PAYABLE_MOCK_`.

## Uso de Inteligência Artificial

Em conformidade com os requisitos do desafio, documentamos abaixo o uso de ferramentas de IA durante o desenvolvimento:

- **Ferramentas utilizadas:** assistente de engenharia de software com IA (workflow OpenSpec integrado ao repositório) operando com modelos da família Gemini no ambiente Antigravity.
- **Etapas e funcionalidades auxiliadas:**
  - Planejamento estruturado via `/openspec-propose` (`proposal.md`, delta `specs/`, `design.md` e `tasks.md`).
  - Geração assistida dos contratos TypeScript (`core/interfaces/`), utilitários puros de formatação/validação (`CPF/CNPJ`, `Luhn`, validade `MM/AA`, `CVV`) e ativos SVG estáticos dos produtos.
  - Implementação assistida dos serviços (`CartService`, `ThemeService`, `GatewaySessionService`, `PaymentService`), componentes PrimeNG 22 (`StoreHeader`, `CartDrawer`, `GatewayConfigDialog`, `PaymentStatusCard`) e páginas (`StorefrontPage`, `CheckoutPage` com Angular 22 Signal Forms).
  - Geração inicial da suíte de testes unitários e de integração com Vitest e rascunho desta documentação.
- **Revisão, validação e testes executados:**
  - Inspeção direta das APIs reais instaladas em `node_modules` (`@angular/forms/signals`, `primeng@22.1.7`, `@primeicons/angular@8.1.0`).
  - Execução de `npx tsc --noEmit -p tsconfig.app.json` e `npm run build` (com code-splitting validado para a rota lazy `/checkout`).
  - Execução integral da suíte Vitest (`npm test -- --watch=false`) cobrindo validadores, serviços, chamadas HTTP mockadas (`HttpTestingController`), mapeamento de erros (`401`, `422`, `429`, `503`, `400`, `413`, `500`, `0`), fluxo completo do checkout e atributos básicos de acessibilidade.
  - Correção de incompatibilidade identificada pelo compilador Angular 22 (`NG8022`: uso de `[class.p-invalid]` no lugar de `[invalid]` em inputs gerenciados por `[formField]`).
  - Revisão de segurança estática confirmando ausência de tokens/segredos embutidos ou persistência em Web Storage.
