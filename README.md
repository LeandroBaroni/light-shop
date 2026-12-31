# LightShop — Loja Virtual Demonstrativa com Checkout de Testes

A **LightShop** é uma loja virtual de demonstração de **eletrônicos e periféricos de computador** (20 produtos) que funciona **inteiramente no navegador**, sem servidor próprio e sem cobranças reais.

Ela foi criada para o desafio técnico de **Desenvolvedor Front-end Júnior** e permite navegar pelo catálogo, montar um carrinho de compras e experimentar um processo completo de pagamento integrado ao ambiente de testes (**Staging**) da plataforma **Juntos Se Faz** (`https://www.juntosefaz.com.br/gateway`).

> **Importante:** esta é uma aplicação demonstrativa. **Nunca utilize dados reais de cartão, CPF ou pagamentos.** Nenhum valor real é cobrado e o código Pix gerado é apenas para simulação (não pagável em bancos reais).

## Sumário

1. [Pequeno glossário (termos simples)](#pequeno-glossário-termos-simples)
2. [O que você pode fazer na loja](#o-que-você-pode-fazer-na-loja)
3. [Passo a passo para testar uma compra](#passo-a-passo-para-testar-uma-compra)
4. [Segurança e como conectar ao ambiente de testes](#segurança-e-como-conectar-ao-ambiente-de-testes)
5. [Como abrir o projeto no seu computador](#como-abrir-o-projeto-no-seu-computador)
6. [Checklist de entrega do desafio (Seção 10)](#checklist-de-entrega-do-desafio-seção-10)
7. [Uso de Inteligência Artificial](#uso-de-inteligência-artificial)
8. [Referência técnica (para desenvolvedores e avaliadores)](#referência-técnica-para-desenvolvedores-e-avaliadores)

---

## Pequeno glossário (termos simples)

Caso você não seja da área de programação, estes são os poucos termos usados neste guia:

| Termo | O que significa na prática |
| --- | --- |
| **Gateway de pagamento** | É o serviço que processa pagamentos (como Pix e cartão). Neste projeto usamos a **Juntos Se Faz**. |
| **Ambiente de Testes (Staging)** | Uma versão de ensaio da gateway feita para testes, onde nenhuma cobrança real acontece. |
| **Modo Mock Local** | Um modo de simulação que roda direto no seu navegador, sem precisar de chave de acesso ou internet para testar os estados da tela. Ele **nunca** finge ser uma aprovação real da gateway. |
| **Token de acesso (Bearer)** | Uma chave temporária fornecida pela gateway para autorizar testes no ambiente Staging. Aqui ela fica guardada apenas na memória da aba aberta. |
| **CORS** | Uma regra de segurança dos navegadores que pode impedir um site local (`localhost`) de conversar diretamente com outro endereço na internet. Quando isso acontece, a loja explica o motivo e oferece o **Modo Mock Local**. |
| **Front-end (sem back-end)** | Toda a loja roda apenas na parte visual (o navegador). Não existe servidor próprio nem banco de dados por trás dela. |

---

## O que você pode fazer na loja

- **Explorar 20 produtos em uma vitrine responsiva:** teclados, mouses, headsets, webcams, hubs, SSDs e mais, divididos entre **Todos**, **Periféricos**, **Áudio & Vídeo** e **Conectividade**, com fotos reais em `.jpg` e preços em reais (`R$`).
- **Navegar facilmente no celular e no computador:** os atalhos **Catálogo** e **Checkout** ficam sempre visíveis no topo da página, inclusive em telas pequenas (`< 640px`), sem menus escondidos.
- **Usar o carrinho lateral:** clique em **Carrinho** no canto superior direito para revisar os itens, aumentar ou diminuir quantidades, remover produtos e acompanhar o valor total.
- **Alternar entre tema claro e escuro:** a loja sempre abre no **tema claro** por padrão, com um botão no cabeçalho para mudar para o tema escuro quando preferir.
- **Preencher o checkout com um clique:** na página de pagamento há o botão **"Preencher dados fictícios"**, que completa o formulário com um exemplo válido para agilizar os testes.
- **Escolher entre Pix simulado ou Cartão de crédito fictício:**
  - **Pix:** oculta os campos de cartão, gera um código claramente identificado como não pagável e oferece botão de **Copiar código Pix**.
  - **Cartão de crédito:** exibe campos com formatação automática e validações claras (número de cartão válido pelo algoritmo de Luhn, validade futura `MM/AA` e código de segurança `CVV`).
- **Acompanhar todos os resultados possíveis de um pagamento:**
  - Carregando (bloqueia cliques repetidos para evitar envio duplicado)
  - Pagamento iniciado / pendente
  - Confirmado ou aprovado
  - Cancelado
  - Recusado, expirado, falha ou erro de comunicação
  - Avisos rápidos (**toasts**) no canto superior direito confirmam cada ação realizada.
- **Acessibilidade pensada para todos (WCAG AA):** navegação por teclado, atalho para pular direto ao conteúdo, bom contraste entre cores (claro e escuro), mensagens de erro claras e anúncios para leitores de tela.

---

## Passo a passo para testar uma compra

Você pode testar toda a experiência **sem configurar nenhuma chave**, usando o **Modo Mock Local** (ativo por padrão):

1. **Escolha os produtos na vitrine (`/`):** navegue pelos **20 produtos**, filtre por categoria se desejar e clique em **Adicionar ao carrinho**.
2. **Revise o pedido no carrinho:** clique no botão **Carrinho** no cabeçalho (ou vá direto em **Checkout** no menu superior), ajuste quantidades e clique em **Ir para o checkout**.
3. **Preencha seus dados fictícios (`/checkout`):** digite nome, e-mail e CPF/CNPJ fictício (ou clique em **Preencher dados fictícios**). A referência do pedido (ex.: `LS-20261230-1234`) já vem preenchida e pode ser editada.
4. **Escolha a forma de pagamento:**
   - **Pix:** gera um código simulado (`SIMULATED_PIX_NOT_PAYABLE_...`) sem valor financeiro real.
   - **Cartão de crédito:** permite testar campos com máscara e validação (use sempre um cartão fictício, como `4111 1111 1111 1111`).
5. **Finalize o pedido:** clique em **Finalizar pedido**. A tela entra em carregamento e, em seguida, cria o pedido e o pagamento (em Staging: `POST /orders` — com fallback automático para `POST /payments` se `/orders` responder `404` — e `POST /payments`).
6. **Veja o pagamento pendente:** o cartão de status mostra os detalhes da transação (`id`, `status`, `environment`, `simulated` e origem). Se for Pix, exibe o código simulado com aviso explícito de que **não é pagável** e botão para copiar.
7. **Teste todos os cenários finais:** use os botões de ciclo de vida diretamente no comprovante:
   - **Confirmar** (`/confirm`) → marca o pagamento como confirmado
   - **Aprovar** (`/approve`) → marca como aprovado
   - **Recusar** (`/decline`) → simula uma recusa
   - **Cancelar** (`/cancel`) → cancela a transação
   - **Expirar** (`/expire`) → simula um prazo vencido
   - **Tentar novamente** (`/retry`, disponível em recusado/falha/expirado) → volta o pagamento para pendente
8. **Comece um novo pedido:** ao concluir, clique em **Novo pedido** para limpar o carrinho e voltar à vitrine.

### Diferença entre os dois modos de funcionamento

| Modo | Precisa de chave? | O que acontece na prática |
| --- | --- | --- |
| **Modo Mock Local** *(padrão)* | Não | Tudo funciona na hora dentro do navegador. Gera códigos Pix começando com `SIMULATED_PIX_NOT_PAYABLE_MOCK_` e avisa em todas as telas que se trata de uma simulação local (sem aprovação real da gateway). |
| **Staging Juntos Se Faz** | Sim *(opcional)* | Envia as requisições reais de teste para `https://www.juntosefaz.com.br/gateway/api/v1` usando a chave informada apenas na memória da aba. |

---

## Segurança e como conectar ao ambiente de testes

A LightShop foi construída pensando na proteção dos seus dados e sem guardar segredos:

- **Nenhuma senha ou chave fica salva no código ou no navegador:** não existem tokens privados, senhas ou chaves secretas neste repositório. O token informado na tela **não** é gravado em `localStorage`, `sessionStorage`, cookies, endereço do site ou logs — ao recarregar ou fechar a aba, ele é apagado automaticamente.
- **Privacidade do cartão:** o número completo do cartão e o código `CVV` nunca são guardados nem enviados no campo `metadata`. Apenas dados não sensíveis (como os últimos 4 dígitos e a bandeira fictícia) são enviados para exibição e referência.
- **Aviso claro se faltar token:** ao selecionar **Staging Juntos Se Faz** sem informar token, a janela mostra um alerta explicando que requisições podem retornar erro `401 invalid_token`. Se você aplicar esse modo mesmo sem token, o topo da loja também mostra **Staging (sem token)** (**Staging!** no celular).
- **Possíveis bloqueios do navegador (CORS):** em produção real, chaves privadas devem sempre ficar em um servidor próprio (back-end/BFF), nunca no navegador. Em testes locais (`http://localhost:4304`), o navegador pode bloquear chamadas diretas para a gateway. Se isso acontecer (ou em erros `401` / `503`), a loja explica o problema e oferece um botão para alternar para o **Modo Mock Local**.

> **Observação sobre o cadastro na Juntos Se Faz:** durante o desenvolvimento, foi feita uma tentativa de criação de conta no painel da **Juntos Se Faz** (`https://www.juntosefaz.com.br/`) para obter um token de testes (Staging). O processo exigia a confirmação por meio de uma mensagem enviada por e-mail, porém **esse e-mail de confirmação não chegou**. Por isso, a demonstração imediata funciona pelo **Modo Mock Local** (claramente identificado na tela, sem simular aprovação real da gateway). Toda a integração com a API REST v1 de Staging continua implementada, validada por testes automatizados com HTTP simulado e pronta para receber um Bearer token válido pela interface caso a equipe avaliadora possua um.

### Passo a passo para informar um token de Staging

1. Clique no selo do topo da tela (**Modo Mock Local**, **Staging Juntos Se Faz** ou **Staging (sem token)**).
2. Selecione a opção **Staging Juntos Se Faz**.
3. Cole seu token de testes no campo mascarado (**Token Bearer de staging**).
4. *(Opcional)* Clique em **Verificar status do Staging** para testar a conexão (`GET /health`). Esse teste usa exatamente o que estiver digitado no campo no momento (mesmo vazio, sem enviar `Authorization`) e restaura os dados anteriores da sessão ao terminar.
5. Clique em **Aplicar configuração** para ativar.
6. Quando quiser apagar a chave imediatamente, abra a mesma janela e clique em **Limpar token**.

---

## Como abrir o projeto no seu computador

### O que você precisa instalar antes

- **Node.js** versão **20 ou superior** (recomendamos a versão 22 LTS), que pode ser baixado gratuitamente em <https://nodejs.org/>. Ele já traz junto o comando `npm` usado abaixo.

### Passos no terminal

Abra a pasta do projeto no terminal e execute um comando por vez:

1. **Baixar as peças necessárias do projeto** (só precisa fazer na primeira vez):
   ```bash
   npm install
   ```

2. **Abrir a loja no navegador** (depois acesse <http://localhost:4304>):
   ```bash
   npm run dev
   ```

3. **Rodar todos os testes automatizados** (confere se regras, telas e integrações estão funcionando):
   ```bash
   npm test -- --watch=false
   ```

4. **Rodar os testes exigindo 100% de cobertura por arquivo** (garante que cada arquivo e caminho do código foi testado):
   ```bash
   npm test -- --watch=false --coverage
   ```

5. **Gerar a versão final otimizada para publicação** (cria a pasta `dist/light-shop/`):
   ```bash
   npm run build
   ```

---

## Checklist de entrega do desafio (Seção 10)

| Item | Status / Observação |
| --- | --- |
| Código-fonte e build de produção | Disponível neste repositório (`npm run build` gera `dist/light-shop/`) |
| Arquivo `.env.example` | Disponível na raiz com apenas parâmetros públicos (`PUBLIC_GATEWAY_BASE_URL`, `PUBLIC_GATEWAY_DEFAULT_MODE`), sem segredos |
| README com instalação, execução e testes | Documentado acima (`npm install`, `npm run dev`, `npm test -- --watch=false --coverage`, `npm run build`) |
| Passo a passo do fluxo de pagamentos | Documentado na seção [Passo a passo para testar uma compra](#passo-a-passo-para-testar-uma-compra) |
| Segurança client-side e ausência de credenciais | Token mantido apenas em memória (`GatewaySessionService`), sem persistência nem segredos versionados |
| Testes automatizados e cobertura | Vitest com `@vitest/coverage-v8` e meta rígida de **100%** (`perFile: true`) |
| Uso de Inteligência Artificial | Documentado na seção abaixo |
| Banco de dados (schema, migrations, seed) | **Não aplicável (aplicação 100% front-end sem back-end próprio)** |
| Swagger UI próprio | **Não aplicável (aplicação 100% front-end sem back-end próprio)** — documentação oficial da gateway externa em <https://www.juntosefaz.com.br/gateway> |
| URL de API hospedada própria | **Não aplicável (aplicação 100% front-end sem back-end próprio)** — gateway externa de Staging consumida em <https://www.juntosefaz.com.br/gateway> (`https://www.juntosefaz.com.br/gateway/api/v1`) |
| Token de Staging (Juntos Se Faz) | Tentativa de criação de conta realizada em <https://www.juntosefaz.com.br/>, porém o e-mail de confirmação exigido pelo painel **não chegou**. Demonstração imediata disponível via **Modo Mock Local** transparente; integração Staging pronta para uso com token válido |

---

## Uso de Inteligência Artificial

Em conformidade com as regras do processo seletivo, registramos com transparência como a IA foi utilizada como apoio durante o desenvolvimento:

- **Ferramentas utilizadas:** assistente de engenharia de software com IA (fluxo OpenSpec integrado ao repositório) operando com modelos da família Gemini no ambiente Antigravity.
- **Etapas e funcionalidades auxiliadas:**
  - Planejamento estruturado de requisitos, especificações e tarefas.
  - Apoio na criação dos contratos TypeScript (`core/interfaces/`), formatadores e validadores (`CPF/CNPJ`, `Luhn`, validade `MM/AA`, `CVV`) e organização dos 20 produtos do catálogo em `src/app/core/utils/catalog.ts` com imagens `.jpg` em `public/images/products/`.
  - Apoio na implementação dos serviços, camada Facade, componentes PrimeNG `21.1.10`, páginas com Angular 22 Signal Forms, suíte inicial de testes com Vitest e revisão desta documentação para linguagem acessível.
- **Como o código foi revisado, validado e testado:**
  - Conferência direta das APIs reais instaladas em `node_modules` (`@angular/forms/signals`, `primeng@21.1.10`, `@primeicons/angular@8.1.0`).
  - Execução de `npx tsc --noEmit -p tsconfig.app.json`, `npx tsc --noEmit -p tsconfig.spec.json` e `npm run build` (confirmando o carregamento sob demanda da rota `/checkout`).
  - Execução da suíte Vitest (`npm test -- --watch=false --coverage`) cobrindo validadores, Facades, serviços, requisições HTTP simuladas, erros (`401`, `422`, `429`, `503`, `400`, `413`, `500`, `0`), fluxo completo do checkout e acessibilidade com **100% de cobertura por arquivo**.
  - Correção de incompatibilidade apontada pelo compilador Angular 22 (`NG8022`: uso de `[class.p-invalid]` em vez de `[invalid]` com `[formField]`).
  - Limpeza de arquivos e métodos não utilizados e revisão estática de segurança confirmando ausência de tokens fixos ou gravação em Web Storage/cookies.

---

## Referência técnica (para desenvolvedores e avaliadores)

### Tecnologias utilizadas

- **Angular 22.3** (componentes standalone implícitos, `OnPush`, Signals, Signal Forms e `@Service()`)
- **PrimeNG 21.1.10** (preset **Aura** com `darkModeSelector: '.dark'`)
- **@primeicons/angular 8** (ícones SVG tree-shakeable)
- **Tailwind CSS 4** (tokens semânticos e `@custom-variant dark`)
- **Vitest 5** + **@vitest/coverage-v8** (testes unitários e de integração com threshold de 100% por arquivo)

### Arquitetura de pastas

```text
.env.example                        # Parâmetros públicos de referência (sem segredos)
public/
  images/products/                  # 20 fotos estáticas dos produtos (.jpg, sem base64)
src/
  index.html                        # lang="pt-BR", class="light" e metadados LightShop
  styles.css                        # Tokens Tailwind CSS 4, tema claro/escuro e foco acessível
  app/
    app.ts                          # Shell raiz (header, router-outlet, footer, overlays e toast)
    app.config.ts                   # providePrimeNG (Aura + .dark), provideHttpClient, locale pt-BR
    routes/app.routes.ts            # Rotas lazy-loaded ('', 'checkout', '**' -> '')
    core/
      facades/
        shell.facade.ts             # Estado/ações do shell (tema, contador, overlays, alerta Staging sem token)
        cart.facade.ts              # Orquestração do carrinho e navegação para o checkout
        gateway.facade.ts           # Configuração da gateway, health check e toasts
      interfaces/                   # DrawerOutput<T>, Product, CartItem, Checkout, Payment/Gateway
      services/
        cart.service.ts             # Estado reativo do carrinho com Signals
        theme.service.ts            # Alternância claro/escuro sincronizada
        gateway-session.service.ts  # Token em memória, base URL pública e status de health
        payment.service.ts          # REST v1 Staging, normalizador de erros e motor Mock transparente
      typings/paymentMethods.ts     # 'pix' | 'credit_card'
      utils/
        catalog.ts                  # Catálogo estático da LightShop (20 produtos)
        formatters.ts               # Máscaras puras (CPF/CNPJ, cartão, MM/AA) e gerador de referência
        validators.ts               # CPF/CNPJ, Luhn, validade MM/AA, CVV e amount finito positivo
    components/                     # Lógica (.ts) e layout (.component.html) separados
      store-header/                 # Navegação mobile/desktop + selo de modo e alerta sem token
      cart-drawer/                  # p-drawer padronizado (closeEvent / handleClose)
      gateway-config-dialog/        # p-dialog padronizado (closeEvent / handleClose)
      payment-status-card/          # Componente puramente apresentacional de status/comprovante
    pages/                          # Lógica (.page.ts), layout (.page.html) e facades por feature
      storefront/                   # storefront.page.ts + .html + facades/storefront.facade.ts
      checkout/                     # checkout.page.ts + .html + facades/checkout.facade.ts
```

### Decisões técnicas

1. **Padrão Facade (desacoplamento UI ↔ serviços):** os componentes container e páginas injetam exclusivamente sua Facade. `ShellFacade`, `CartFacade` e `GatewayFacade` vivem como singletons (`@Service()`) em `core/facades/`; `StorefrontFacade` e `CheckoutFacade` usam `@Injectable()` com escopo de componente em `pages/*/facades/`, preservando o lazy loading de `/checkout` e reinicializando estados transitórios a cada visita. `PaymentStatusCard` permanece puramente apresentacional (`input()` / `output()`).
2. **Signal Forms (`@angular/forms/signals`):** formulário model-driven sem `null`/`undefined` no modelo, `hidden()` para ocultar campos de cartão quando `method === 'pix'` e `submit()` assíncrono com resumo acessível `role="alert"`.
3. **Path aliases (`tsconfig.json`):** `@components/*`, `@facades/*`, `@interfaces/*`, `@services/*`, `@utils/*` e `@typings/*`.
4. **Higienização de metadados:** `PaymentService` remove quaisquer chaves sensíveis antes de enviar `POST /orders` e `POST /payments` (`card_number`, `cardNumber`, `pan`, `cvv`, `security_code`, `token`).

### Integração REST v1 (Juntos Se Faz Staging)

URL base padrão: `https://www.juntosefaz.com.br/gateway/api/v1`

- **Health check:** `GET /health`
- **Criação:** `POST /orders` (com fallback automático para `POST /payments` em `404`) → `POST /payments`
- **Ciclo de vida:** `POST /payments/:id/confirm`, `/approve`, `/decline`, `/cancel`, `/expire` e `/retry`
- **Erros mapeados em `PaymentService.normalizeGatewayError`:** `401 invalid_token`, `422 invalid_amount`, `429 rate_limit`, `503 sandbox_unavailable`, `400/413/500 request_error` e falha de rede/CORS (`status 0` → `network_or_cors`).

### Variáveis de ambiente (`.env.example`)

O arquivo [`.env.example`](./.env.example) contém apenas parâmetros **públicos** de referência para o navegador (espelhando os padrões de `GatewaySessionService`):

- `PUBLIC_GATEWAY_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1` — endereço público da API REST v1 de Staging.
- `PUBLIC_GATEWAY_DEFAULT_MODE=mock` — modo inicial padrão (`"mock"` ou `"staging"`).

Por ser uma SPA 100% client-side, **nenhum segredo, Bearer token privado, API key ou _client secret_ deve ser colocado em arquivos `.env*`**.
