# Design

## Context

Veja `proposal.md` (seção *Why*) para a motivação completa. O estado atual observado diretamente no repositório impõe as seguintes restrições e fatos técnicos:

- `package.json` declara `"primeng": "^21.1.10"` (versão instalada `21.1.10`), mas o `README.md` ainda menciona PrimeNG `22` / `22.1.7`.
- `src/app/core/utils/catalog.ts` contém `20` produtos, todos referenciando imagens `.jpg` em `public/images/products/`.
- `src/app/core/facades/gateway.facade.ts` (linhas 57–59) protege `this.gatewaySession.setToken(draftToken)` com `if (draftToken.trim())`, fazendo com que testar `GET /health` com o campo vazio reutilize silenciosamente o token anterior da sessão.
- `src/app/components/gateway-config-dialog/` não exibe alerta específico quando `draftMode() === 'staging'` e `draftToken()` está vazio.
- `src/app/core/facades/shell.facade.ts` expõe apenas `isMockMode` e `isStagingMode`, sem informar ao `StoreHeaderComponent` se existe token em memória.
- `src/app/components/store-header/store-header.component.html` (linha 17) aplica `hidden ... sm:flex` no `<nav aria-label="Navegação principal">`, ocultando os links `Catálogo` e `Checkout` em viewports `< 640px`.
- `vitest.config.ts` impõe cobertura rígida de **100%** em `statements`, `branches`, `functions` e `lines` com `perFile: true` (provedor V8).

## Goals / Non-Goals

**Goals:**
- Documentar `.env.example` e reconciliar `README.md` com o estado real do repositório e com todos os itens do checklist da Seção 10.
- Garantir que `GatewayFacade.verifyStagingHealth` teste `GET /health` usando exatamente o valor informado no campo de token do diálogo (inclusive vazio), restaurando sempre a sessão anterior no `finally`.
- Alertar claramente a pessoa usuária tanto no `GatewayConfigDialog` quanto no `StoreHeaderComponent` quando o modo `Staging Juntos Se Faz` estiver selecionado/ativo sem Bearer token em memória, respeitando a arquitetura Facade (`ShellFacade`).
- Tornar a navegação principal (`Catálogo` e `Checkout`) visível e acessível em viewports mobile (`< 640px`) sem duplicar o DOM nem introduzir estado JavaScript desnecessário.
- Manter 100% de cobertura por arquivo no Vitest, tipagem estrita e build de produção limpo.

**Non-Goals:**
- Introduzir parser/loader de arquivos `.env` no build Angular ou persistir variáveis sensíveis no navegador.
- Alterar contratos HTTP, `DrawerOutput<T>`, `closeEvent`, `handleClose()`, rotas ou serviços `PaymentService`/`GatewaySessionService`.
- Criar menu hambúrguer com estado adicional quando a navegação de 2 links cabe diretamente em uma segunda linha compacta no mobile.

## Decisions

### 1. `.env.example` como artefato de referência exclusivamente público
- **Decisão:** Criar `.env.example` na raiz do repositório com `PUBLIC_GATEWAY_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1` e `PUBLIC_GATEWAY_DEFAULT_MODE=mock`, acompanhado de comentários claros de que a aplicação é 100% front-end e nenhum segredo, token privado ou _client secret_ deve ser configurado ali.
- **Racional:** Os valores espelham `DEFAULT_GATEWAY_BASE_URL` e o modo inicial `'mock'` de `GatewaySessionService`. Não há necessidade de acoplar plugins de dotenv ao Angular CLI apenas para parâmetros públicos.
- **Alternativa descartada:** Adicionar injeção de variáveis via script de pré-build — aumentaria complexidade e risco de alguém colocar credenciais privadas no bundle do navegador.

### 2. Aplicação incondicional de `draftToken` em `GatewayFacade.verifyStagingHealth`
- **Decisão:** Remover o guarda `if (draftToken.trim())` em `src/app/core/facades/gateway.facade.ts`, chamando sempre `this.gatewaySession.setToken(draftToken)` antes de `firstValueFrom(this.paymentService.checkHealth())`. O bloco `finally` continua restaurando `previousUrl` e `previousToken` e desativando `checkingHealthSignal`.
- **Racional:** Como `GatewaySessionService.setToken` já executa `token.trim()`, passar string vazia ou apenas espaços limpa o token durante o health check, fazendo `PaymentService.buildHeaders` omitir `Authorization`. Ao finalizar (com sucesso ou erro), o estado anterior da sessão é restaurado de forma determinística.
- **Alternativa descartada:** Criar parâmetro extra em `PaymentService.checkHealth(tokenOverride)` — exigiria mudar a assinatura de um serviço já estável e duplicaria a lógica de override que já existe na Facade.

### 3. Alerta duplo de Staging sem token (Diálogo + Cabeçalho via `ShellFacade`)
- **Decisão:**
  - Em `GatewayConfigDialog` (`gateway-config-dialog.ts` + `.component.html`): adicionar o sinal computado `protected readonly showMissingStagingTokenWarning = computed(() => this.draftMode() === 'staging' && this.draftToken().trim().length === 0)` e renderizar um banner âmbar acessível (`role="status"` / `aria-live="polite"`, ícone `exclamation-triangle`, contraste WCAG AA em claro/escuro) informando que nenhum Bearer token foi informado para autenticar requisições ao Staging.
  - Em `ShellFacade` (`shell.facade.ts`): expor os sinais somente leitura `readonly hasGatewayToken = this.gatewaySession.hasToken;` e `readonly isStagingWithoutToken = computed(() => this.gatewaySession.isStagingMode() && !this.gatewaySession.hasToken());`.
  - Em `StoreHeaderComponent` (`store-header.component.html`): atualizar o botão indicador de modo para distinguir 3 estados — `isMockMode()` (âmbar padrão), `isStagingWithoutToken()` (alerta âmbar com rótulo `Staging (sem token)` em `sm+` / `Staging!` em `< sm` e `aria-label` explicativo) e Staging com token (teal).
- **Racional:** Preserva integralmente a especificação `facade-architecture` (nenhum componente injeta `GatewaySessionService` diretamente) e dá feedback imediato tanto antes de confirmar no diálogo quanto após aplicar o modo Staging sem token.
- **Alternativa descartada:** Bloquear a seleção ou o salvamento do modo Staging sem token — impediria testar respostas `401 invalid_token` reais da gateway quando desejado pela avaliação.

### 4. Navegação mobile responsiva em linha própria sem duplicação de DOM
- **Decisão:** Reorganizar o container interno do `<header>` em `store-header.component.html` com três filhos diretos usando ordenação flex responsiva:
  1. Link da marca `LightShop` (`order-1`).
  2. `<nav aria-label="Navegação principal">` com `Catálogo` (`/`) e `Checkout` (`/checkout`) usando `order-3 flex w-full items-center gap-2 border-0 border-t border-solid border-(--border-subtle) pt-2 sm:order-2 sm:mr-auto sm:w-auto sm:gap-4 sm:border-t-0 sm:pt-0`.
  3. Bloco de ações (badge de modo, alternância de tema e carrinho) com `order-2 flex items-center gap-2 sm:order-3`.
- **Racional:** Mantém um único `<nav>` semântico no DOM, evita JavaScript extra (zero novos ramos de cobertura) e garante acesso direto a `Catálogo` e `Checkout` em telas `< 640px` mantendo o alinhamento original em `sm+`.
- **Alternativa descartada:** Menu hambúrguer/drawer secundário — complexidade desnecessária para apenas dois links de navegação.

### 5. Reconciliação factual do `README.md` e checklist da Seção 10
- **Decisão:** Atualizar diretamente o `README.md` para:
  - Substituir menções incorretas de PrimeNG `22` / `22.1.7` por `21.1.10`.
  - Corrigir o formato das imagens em `public/images/products/` de SVG para `.jpg` e registrar a quantidade exata de `20` produtos no catálogo (`src/app/core/utils/catalog.ts`).
  - Documentar passo a passo o fluxo completo de pagamentos (`/` vitrine → carrinho → `/checkout` → `POST /orders` → `POST /payments` → estado `pending`/Pix e ações `/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`, `/retry` + fallback Mock).
  - Documentar o `.env.example` (apenas variáveis públicas, sem segredos).
  - Incluir tabela/checklist explícito da Seção 10 marcando banco de dados, Swagger UI e API hospedada como `"Não aplicável (aplicação 100% front-end sem back-end próprio)"` e referenciando `https://www.juntosefaz.com.br/gateway`.
  - Corrigir a descrição do shell `app.ts` removendo menção a "banner mock" inexistente no template atual.

### 6. Estratégia para manter 100% de cobertura por arquivo no Vitest
- **Decisão:** Atualizar os mocks e asserções em `gateway.facade.spec.ts`, `gateway-config-dialog.spec.ts`, `shell.facade.spec.ts` e `store-header.spec.ts` para exercitar todos os novos ramos de `computed()`, `@if` e ternários de template (`isStagingWithoutToken`, `showMissingStagingTokenWarning`, `draftToken` vazio/com espaços em `verifyStagingHealth` e links visíveis no `<nav>` mobile).
- **Racional:** Como `vitest.config.ts` usa `perFile: true` com threshold `100`, qualquer ramo não coberto quebra `npm test -- --watch=false --coverage`.

## Risks / Trade-offs

- **[Cabeçalho ligeiramente mais alto em mobile `< 640px`]** → Mitigação: usar `pt-2` e `py-1` compactos na segunda linha de navegação com borda sutil, mantendo boa ergonomia de toque sem desperdiçar viewport.
- **[Quebra de mocks existentes nos testes de `StoreHeaderComponent`]** → Mitigação: atualizar `shellFacadeMock` em `src/app/components/store-header/store-header.spec.ts` para incluir `hasGatewayToken` e `isStagingWithoutToken` cobrindo os 3 estados do badge.
- **[Divergência visual entre aviso de Staging sem token e modo Mock]** → Mitigação: manter textos e `aria-label` distintos (`Modo Mock Local` vs. `Staging (sem token)` / `Staging!`) e incluir ícone `exclamation-triangle` no alerta do diálogo.
