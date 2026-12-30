# Proposal

## Why

O projeto `light-shop` atualmente possui apenas o scaffold inicial em Angular 22.3 + PrimeNG 22 (preset Aura) + Tailwind CSS 4 + Vitest, sem vitrine, carrinho, formulário de checkout ou integração com a gateway de pagamentos. Esta mudança implementa a loja virtual **LightShop** e o fluxo completo de checkout exclusivamente client-side integrado ao ambiente **Staging** da gateway **Juntos Se Faz**, demonstrando segurança front-end (sem back-end próprio e sem credenciais embutidas), acessibilidade WCAG AA e cobertura automatizada de testes.

## What Changes

- **Vitrine LightShop e carrinho reativo**: Catálogo responsivo de eletrônicos e periféricos de computador LightShop (teclado mecânico, mouse sem fio, headset, webcam, hub USB-C e SSD externo) com imagens estáticas via `NgOptimizedImage`, preços em BRL, ajuste de quantidades, resumo do pedido em `p-drawer` padronizado (`closeEvent = output<DrawerOutput<T>>()` e `handleClose()`), **tema claro (`light`) como padrão inicial** com alternância para escuro sincronizada com os tokens CSS (`--color-primary`, `--color-secondary`, `--color-tertiary`) e navegação lazy-loaded para o checkout.
- **Formulário de checkout com Signal Forms e validações**: Formulário model-driven (`@angular/forms/signals`) coletando dados do comprador (nome completo, e-mail válido, documento fictício CPF/CNPJ formatado e referência do pedido), seleção do método de pagamento restrita a `PaymentMethods` (`'pix' | 'credit_card'`) e campos fictícios condicionais de cartão de crédito (número mascarado com validação Luhn, titular, validade `MM/AA` e CVV) com aviso explícito de uso de dados fictícios em staging, bloqueio de envio inválido, mensagens inline e resumo acessível de erros.
- **Integração client-side com a gateway Juntos Se Faz (Staging)**: Configuração de `provideHttpClient()` e implementação de `PaymentService` (`@Service()`) consumindo `https://www.juntosefaz.com.br/gateway/api/v1` com contratos tipados em `core/interfaces/`, cobrindo `GET /health`, `POST /orders` e `POST /payments`, ações de ciclo de vida (`/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`, `/retry`), exibição e cópia do `pix_code` (`SIMULATED_PIX_NOT_PAYABLE_...`) com aviso de código não pagável, entrada opcional do token de staging apenas em memória via `p-dialog` (`closeEvent`/`handleClose()`), modo mock transparente claramente identificado (sem simular aprovação real da gateway), notificações globais via **PrimeNG Toast** (`<p-toast />` + `MessageService` com severidades `'success'` e `'error'`) nas respostas das requisições e mapeamento explícito de erros (`401 invalid_token`, `422 invalid_amount`, `429`, `503 sandbox_unavailable`, `400/413/500 request_error` e falhas de rede/CORS).
- **Estados visuais do ciclo de vida do pagamento**: Cobertura completa dos estados `idle`, `loading` (com trava contra duplo envio e feedback acessível), `pending` (exibindo `id`, `status`, `environment`, `simulated`, `pix_code` quando Pix e ações de simulação/confirmação/cancelamento), `approved`/`confirmed` (comprovante resumido e opção de novo pedido), `cancelled` e `declined`/`failed`/`expired`/erro (com ação de tentar novamente via `/retry` ou editar dados).
- **Qualidade, acessibilidade e documentação**: Testes unitários e de integração com Vitest (validações, transições de estado, chamadas HTTP mockadas e tratamento de erros, fallback mock e verificações básicas de acessibilidade), atualização de `src/index.html` (`lang="pt-BR"` e metadados) e atualização de `README.md` com arquitetura, comandos, segurança client-side/CORS, modo mock e seção obrigatória sobre uso de Inteligência Artificial.

### Fora de Escopo

- Criação de back-end, BFF ou proxy server-side.
- Embutimento, versionamento ou persistência (ex.: `localStorage` ou código-fonte) de tokens privados, client secrets ou credenciais administrativas.
- Processamento real de pagamentos financeiros ou cobrança em ambiente de produção.

## Capabilities

### New Capabilities

- `storefront-catalog`: Vitrine responsiva da LightShop, catálogo de produtos com `NgOptimizedImage`, seleção/quantidade e carrinho em `p-drawer` padronizado, alternância de tema claro/escuro com tokens CSS e navegação lazy-loaded até o checkout.
- `checkout-form`: Formulário de checkout baseado em Signal Forms (`@angular/forms/signals`) com validação de comprador, CPF/CNPJ fictício, seleção de `PaymentMethods`, campos condicionais de cartão com Luhn e feedback de erros inline e em resumo acessível.
- `juntos-se-faz-gateway`: Integração client-side com a API REST v1 Staging da Juntos Se Faz (`GET /health`, `POST /orders`, `POST /payments` e ações de ciclo de vida), exibição/cópia de `pix_code` simulado, gestão segura de token apenas em memória, modo mock transparente e mapeamento explícito de erros HTTP/CORS.
- `payment-lifecycle-ui`: Máquina de estados visual do pagamento (`idle`, `loading`, `pending`, `approved`/`confirmed`, `cancelled`, `declined`/`failed`/`expired`/erro), prevenção de duplo envio, comprovante, ações de recuperação e conformidade WCAG AA / AXE.
- `quality-and-docs`: Suíte de testes unitários e de integração com Vitest, metadados pt-BR em `src/index.html` e documentação completa em `README.md` incluindo segurança client-side, modo mock e seção obrigatória de uso de Inteligência Artificial.

### Modified Capabilities

<!-- Nenhuma capacidade existente em openspec/specs/ é modificada nesta mudança. -->

## Impact

- **Arquivos existentes afetados**: `src/app/app.ts`, `src/app/app.config.ts`, `src/app/app.spec.ts`, `src/app/routes/app.routes.ts`, `src/app/core/services/payment.service.ts`, `src/app/core/typings/paymentMethods.ts`, `src/styles.css`, `src/index.html`, `README.md`.
- **Novos módulos**: interfaces em `src/app/core/interfaces/`, serviços (`CartService`, `ThemeService`, `GatewaySessionService`) em `src/app/core/services/`, utilitários de validação/formatação e catálogo em `src/app/core/utils/` (ou `data/`), componentes reutilizáveis (`CartDrawer`, `GatewayConfigDialog`, `PaymentStatusCard`, `StoreHeader`) em `src/app/components/`, páginas lazy-loaded (`StorefrontPage`, `CheckoutPage`) em `src/app/pages/`, pipes/diretivas auxiliares se necessários em `src/app/shared/` e imagens estáticas em `public/images/products/`.
- **APIs externas**: `https://www.juntosefaz.com.br/gateway/api/v1` (ambiente Staging, somente chamadas client-side quando o token é informado pelo usuário).
- **Dependências**: Nenhuma nova biblioteca obrigatória prevista; aproveita Angular 22.3, PrimeNG 22 (`Aura`), `@primeicons/angular` 8.1, Tailwind CSS 4 e Vitest já instalados.
