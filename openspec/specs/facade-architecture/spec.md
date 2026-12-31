# facade-architecture Specification

## Purpose

Desacopla os componentes de página e container da LightShop dos serviços de estado e infraestrutura por meio de uma camada de Facades tipada por domínio, preservando integralmente o comportamento, os contratos e a acessibilidade existentes.

## Requirements

### Requirement: Camada de Facades por domínio com estado somente leitura
O sistema SHALL organizar a orquestração entre a interface e os serviços em classes Facade (`*.facade.ts`) por domínio, usando `inject()`, expondo apenas estado somente leitura (`asReadonly()` ou `computed()`) e métodos de ação claros, com nomes em inglês, tipagem estrita sem `any` e sem código morto.

#### Scenario: Estado reativo encapsulado em somente leitura
- **WHEN** um componente consome qualquer Facade da aplicação
- **THEN** o componente acessa exclusivamente sinais somente leitura (`Signal` / `computed`) e métodos públicos de ação
- **AND** sinais graváveis (`WritableSignal`) permanecem privados dentro da própria Facade

#### Scenario: Convenção de nomenclatura e tipagem estrita
- **WHEN** os arquivos e classes Facade são inspecionados e compilados com `tsc --noEmit`
- **THEN** nomes de arquivos, classes, métodos, propriedades, variáveis e tipos estão em inglês
- **AND** não há uso de `any` nem injeções ou métodos não utilizados

### Requirement: Desacoplamento de componentes container e preservação de componentes apresentacionais
Os componentes de página e container MUST NOT injetar diretamente serviços de estado ou infraestrutura, consumindo apenas a Facade do seu domínio. Componentes puramente apresentacionais SHALL permanecer desacoplados, comunicando-se somente via `input()` e `output()`.

#### Scenario: Injeção exclusiva de Facade em componentes container e páginas
- **WHEN** os imports e chamadas `inject()` de `App`, `StoreHeaderComponent`, `CartDrawer`, `GatewayConfigDialog`, `StorefrontPage` e `CheckoutPage` são inspecionados
- **THEN** cada componente injeta somente sua respectiva Facade (`ShellFacade`, `CartFacade`, `GatewayFacade`, `StorefrontFacade` ou `CheckoutFacade`)
- **AND** nenhuma chamada direta a `CartService`, `ThemeService`, `GatewaySessionService`, `PaymentService`, `MessageService`, `Router` ou `DOCUMENT` permanece nesses componentes

#### Scenario: Manutenção de componente apresentacional puro
- **WHEN** `PaymentStatusCard` é inspecionado e testado
- **THEN** o componente não injeta serviços nem Facades e recebe/emite dados exclusivamente via `input()` e `output()`

### Requirement: Escopo de injeção e preservação de lazy loading
Facades compartilhadas do shell SHALL ser singletons (`@Service()`) em `src/app/core/facades/` (`@facades/*`), enquanto Facades de página SHALL usar `@Injectable()` com escopo de componente em `src/app/pages/<feature>/facades/`, preservando o code-splitting da rota `/checkout` e reinicialização de estado a cada visita.

#### Scenario: Reinicialização de estado ao revisitar uma página
- **WHEN** a pessoa usuária sai de `/checkout` e retorna posteriormente para `/checkout`
- **THEN** uma nova instância de `CheckoutFacade` é criada com estado transitório limpo (`uiState = 'idle'`, `isBusy = false`, `transaction = undefined`, `gatewayError = undefined`, `copiedMessage = ''`)
- **AND** o estado global do carrinho e da sessão da gateway é preservado pelas Facades singleton correspondentes

#### Scenario: Preservação do code-splitting da rota checkout
- **WHEN** o build de produção é executado via `npm run build`
- **THEN** `CheckoutPage` e `CheckoutFacade` permanecem no chunk lazy-loaded da rota `/checkout` sem vazar para o bundle inicial

### Requirement: Preservação integral de comportamento e contratos existentes
A refatoração para o padrão Facade MUST NOT alterar regras de negócio, contratos de dados, payloads REST, sanitização de metadados de cartão, rotas, layout, estilos, tema inicial claro, notificações toast PrimeNG, contratos `DrawerOutput`/`closeEvent`/`handleClose()`, fluxos de erro ou conformidade WCAG AA.

#### Scenario: Preservação de contratos de overlay PrimeNG
- **WHEN** `CartDrawer` ou `GatewayConfigDialog` é fechado via botão, Escape, máscara ou confirmação
- **THEN** ambos continuam expondo `closeEvent = output<DrawerOutput<T>>()` e `handleClose()` com emissão idempotente e comportamento idêntico

#### Scenario: Preservação de segurança e fluxos de pagamento
- **WHEN** um checkout é submetido em modo Mock Local ou Staging após a refatoração
- **THEN** apenas metadados não sensíveis (sem PAN completo e sem CVV) são enviados em `metadata`
- **AND** os estados visuais, toasts (`success`/`error`), fallback Pix com `aria-live="polite"`, mapeamento de erros (`401`, `422`, `429`, `503`, `400/413/500`, `0`) e proteção contra duplo envio permanecem inalterados
