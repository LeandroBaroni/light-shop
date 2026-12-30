# payment-lifecycle-ui Specification

## Purpose

Apresenta de forma clara, acessível e sem duplo envio todos os estados visuais do ciclo de vida do pagamento durante o checkout e após a resposta da gateway.

## Requirements

### Requirement: Cobertura explícita de todos os estados visuais
O sistema SHALL representar explicitamente na interface do checkout os estados: `idle`, `loading`, `pending`, `approved` / `confirmed`, `cancelled` e `declined` / `failed` / `expired` / erro de requisição.

#### Scenario: Estado idle
- **WHEN** a pessoa usuária está preenchendo ou revisando o checkout antes de enviar
- **THEN** o formulário e o resumo do pedido permanecem editáveis e interativos

#### Scenario: Estado loading com proteção contra duplo envio
- **WHEN** o sistema envia a criação do pagamento ou uma ação de ciclo de vida
- **THEN** o estado visual muda para `loading` com indicador de carregamento acessível (`aria-busy="true"`)
- **AND** os botões de envio e ação ficam desabilitados impedindo duplo envio até a conclusão da chamada

#### Scenario: Estado pending com metadados e ações de simulação
- **WHEN** um pagamento é iniciado e retorna estado `pending` (ou equivalente em espera)
- **THEN** a interface exibe `id`, `status`, `environment`, `simulated` (destacando quando verdadeiro), origem (`Gateway Staging` ou `Modo Mock Local`) e, para Pix, o `pix_code` com aviso não pagável e botão copiar
- **AND** disponibiliza controles claros para acionar as operações de ciclo de vida (`/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`)

#### Scenario: Estado approved ou confirmed
- **WHEN** o pagamento transiciona para `approved` ou `confirmed`
- **THEN** a interface exibe um comprovante resumido contendo identificador, referência, método, valor total em BRL, status, ambiente e indicador se é transação simulada/mock
- **AND** disponibiliza a opção "Novo pedido" que limpa o estado de pagamento e permite retornar à vitrine ou refazer uma compra

#### Scenario: Estado cancelled
- **WHEN** o pagamento é cancelado pela pessoa usuária ou via ação `/cancel`
- **THEN** a interface exibe confirmação visual de cancelamento com referência e `id`
- **AND** oferece ações para retomar o checkout ou iniciar um novo pedido

#### Scenario: Estado declined, failed, expired ou erro de requisição
- **WHEN** o pagamento retorna `declined`, `failed`, `expired` ou ocorre erro mapeado na requisição
- **THEN** a interface exibe feedback de falha claro com o código/motivo e orientação de recuperação
- **AND** oferece ação de tentar novamente (via `/retry` quando há pagamento criado) e opção de ajustar dados do checkout

### Requirement: Acessibilidade WCAG AA e compatibilidade com AXE
O sistema SHALL cumprir requisitos mínimos WCAG AA e compatibilidade com verificações automatizadas AXE em todas as telas, drawers, diálogos e estados de pagamento.

#### Scenario: Semântica, landmarks e contraste
- **WHEN** qualquer página ou estado de pagamento é renderizado em tema claro ou escuro
- **THEN** há landmarks semânticos (`header`, `main`, `footer`), hierarquia válida de cabeçalhos, labels associados a todos os inputs, botões com nome acessível e contraste mínimo WCAG AA (4.5:1 para texto normal)

#### Scenario: Gestão de foco e regiões ao vivo
- **WHEN** o estado do pagamento muda ou um erro/feedback de cópia ocorre
- **THEN** uma região `aria-live` (`polite` para progresso/sucesso/cópia e `assertive`/`role="alert"` para erros) anuncia a atualização para tecnologias assistivas
- **AND** notificações toast PrimeNG (`success` / `error`) reforçam visualmente o resultado de cada requisição da gateway
- **AND** diálogos e drawers gerenciam foco adequadamente na abertura e no fechamento
