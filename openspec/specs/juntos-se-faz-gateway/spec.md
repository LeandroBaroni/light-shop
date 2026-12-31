# juntos-se-faz-gateway Specification

## Purpose

Integra o front-end da LightShop com a API REST v1 Staging da gateway Juntos Se Faz de forma segura (sem back-end e sem credenciais embutidas), oferecendo modo mock transparente e mapeamento explícito de erros.

## Requirements

### Requirement: Configuração segura de sessão e token em memória
O sistema MUST NOT embutir, versionar, registrar em logs ou persistir (ex.: `localStorage`, `sessionStorage`, cookies ou código-fonte) tokens privados, client secrets ou credenciais administrativas. O token de staging da Juntos Se Faz SHALL ser informado opcionalmente pela pessoa usuária via diálogo padronizado (`closeEvent` e `handleClose()`) e mantido exclusivamente em memória durante a sessão atual.

#### Scenario: Configurar token de staging pela interface
- **WHEN** a pessoa usuária abre a configuração da gateway, informa um token Bearer de staging válido na interface e confirma
- **THEN** o token é armazenado apenas em memória (sinal de sessão) e enviado no cabeçalho `Authorization: Bearer <token>` apenas nas requisições destinadas à URL base da gateway Staging
- **AND** o valor do token é exibido em campo mascarado e pode ser limpo imediatamente pela interface

#### Scenario: Recarregar a página
- **WHEN** a pessoa usuária recarrega ou fecha a aba do navegador
- **THEN** nenhum token permanece salvo em `localStorage`, `sessionStorage` ou cookies

#### Scenario: Abrir diálogo de configuração sem token
- **WHEN** o usuário inicia a aplicação sem informar token de staging
- **THEN** a interface exibe claramente o indicador de modo ativo (Demonstração/Mock) e informa que nenhum token está configurado, sem impedir a exploração do fluxo

#### Scenario: Selecionar modo Staging sem token no diálogo
- **WHEN** a pessoa usuária seleciona o modo Staging Juntos Se Faz no diálogo de configuração com o campo de token vazio (ou apenas espaços)
- **THEN** o diálogo exibe um aviso acessível alertando que nenhum Bearer token foi informado para autenticar requisições ao Staging

#### Scenario: Modo Staging ativo sem token em memória no cabeçalho
- **WHEN** o modo Staging Juntos Se Faz está ativo na sessão sem Bearer token configurado em memória
- **THEN** o indicador de modo no cabeçalho exibe alerta visual e rótulo acessível sinalizando que o modo Staging está sem token

### Requirement: Verificação de disponibilidade do ambiente Staging
O sistema SHALL permitir verificar a disponibilidade do ambiente Staging da Juntos Se Faz por meio de `GET /health` na URL base `https://www.juntosefaz.com.br/gateway/api/v1`, exibindo o status retornado ou o motivo de indisponibilidade/bloqueio CORS.

#### Scenario: Ambiente Staging disponível
- **WHEN** a pessoa usuária aciona "Verificar status do Staging" e a API responde com sucesso em `GET /health`
- **THEN** a interface exibe indicador de disponibilidade com o ambiente/status retornado

#### Scenario: Indisponibilidade ou bloqueio CORS no health check
- **WHEN** `GET /health` falha com erro `503` ou erro de rede/CORS (`status 0`)
- **THEN** a interface informa claramente a indisponibilidade ou limitação de CORS no navegador e mantém disponível a opção de usar o modo Demonstração/Mock

#### Scenario: Verificar status respeitando exatamente o campo de token do diálogo
- **WHEN** a pessoa usuária aciona "Verificar status do Staging" com o campo de token vazio (mesmo existindo um token previamente salvo na sessão)
- **THEN** a requisição `GET /health` é disparada sem cabeçalho `Authorization`
- **AND** ao concluir (com sucesso ou erro), o token e a URL base anteriores da sessão são restaurados

### Requirement: Criação de pedido e pagamento na API REST v1
O sistema SHALL enviar transações para a API REST v1 da Juntos Se Faz (`https://www.juntosefaz.com.br/gateway/api/v1`) usando `POST /orders` e/ou `POST /payments` com `amount` positivo e finito, `currency: "BRL"`, `reference`, `method`, `name`, `email`, `description` e `metadata`. Dados sensíveis de cartão (PAN completo e CVV) MUST NOT ser persistidos ou enviados em `metadata`, apenas metadados não sensíveis (ex.: últimos 4 dígitos).

#### Scenario: Iniciar pagamento em modo Staging com token
- **WHEN** a pessoa usuária envia um checkout válido em modo Staging com token configurado
- **THEN** o serviço envia o payload tipado (com `amount` positivo finito, `currency: "BRL"`, `reference`, `method`, `name`, `email`, `description` e `metadata`) com o cabeçalho `Authorization: Bearer <token>`
- **AND** normaliza e expõe os metadados retornados (`id`, `status`, `environment`, `simulated` e `pix_code` quando aplicável)

#### Scenario: Rejeitar valor inválido antes do envio
- **WHEN** o valor total (`amount`) não é um número positivo e finito
- **THEN** a requisição não é disparada ou retorna erro explícito de valor inválido

### Requirement: Ações de ciclo de vida do pagamento
O sistema SHALL suportar as ações de ciclo de vida da gateway sobre um pagamento criado: `POST /payments/:id/confirm`, `POST /payments/:id/approve`, `POST /payments/:id/decline`, `POST /payments/:id/cancel`, `POST /payments/:id/expire` e `POST /payments/:id/retry`, atualizando o estado visual com o retorno recebido.

#### Scenario: Executar ação de confirmação, aprovação, recusa, cancelamento ou expiração
- **WHEN** a pessoa usuária aciona uma das ações disponíveis para o pagamento atual (ex.: confirmar, aprovar, recusar, cancelar ou expirar)
- **THEN** o sistema chama o endpoint correspondente `/payments/:id/<acao>` (ou a simulação local claramente marcada quando em modo Mock)
- **AND** atualiza o pagamento exibido com o novo `status` e metadados retornados

#### Scenario: Tentar novamente após falha, recusa ou expiração
- **WHEN** o pagamento está em estado `declined`, `failed` ou `expired` e a pessoa usuária aciona "Tentar novamente"
- **THEN** o sistema chama `POST /payments/:id/retry` (ou equivalente em modo Mock) e reflete o novo estado retornado

### Requirement: Exibição e cópia do código Pix simulado
O sistema SHALL exibir o `pix_code` (ex.: `SIMULATED_PIX_NOT_PAYABLE_...`) quando o pagamento for via Pix, com indicação explícita de que se trata de ambiente simulado não pagável e botão para copiar o código para a área de transferência.

#### Scenario: Copiar código Pix simulado
- **WHEN** o pagamento Pix retorna um `pix_code` e a pessoa usuária aciona o botão "Copiar código Pix"
- **THEN** o conteúdo é copiado para a área de transferência (com fallback seguro se a API Clipboard estiver indisponível)
- **AND** a interface confirma a cópia com feedback visual e anúncio acessível (`aria-live="polite"`)
- **AND** o aviso "Código simulado — não pagável em bancos reais" permanece visível

### Requirement: Modo Demonstração/Mock transparente
O sistema SHALL disponibilizar um modo de demonstração/mock claramente identificado na interface quando nenhum token de staging for informado ou quando a pessoa usuária optar pelo fallback após bloqueio de CORS/limitação de chamada autenticada no navegador. O modo mock MUST sinalizar visual e textualmente em todos os estados que não representa uma aprovação real da gateway Juntos Se Faz.

#### Scenario: Executar checkout sem token de staging
- **WHEN** a pessoa usuária finaliza um pedido sem token configurado e com o modo Demonstração/Mock ativo
- **THEN** o sistema executa localmente o fluxo simulado exibindo rótulo persistente "Modo Mock Local (sem comunicação real com a gateway)"
- **AND** gera um `pix_code` prefixado com `SIMULATED_PIX_NOT_PAYABLE_` para pagamentos Pix e permite testar todas as transições de ciclo de vida

#### Scenario: Fallback após bloqueio de CORS ou erro de rede
- **WHEN** uma requisição ao Staging falha com `status 0` (erro de rede/CORS)
- **THEN** o sistema exibe a causa provável (CORS ou conectividade no navegador) sem mascarar a falha como aprovação real
- **AND** oferece uma ação explícita para alternar para o modo Demonstração/Mock transparente

### Requirement: Mapeamento explícito de erros da API
O sistema SHALL mapear explicitamente os erros da API da Juntos Se Faz para mensagens legíveis em português contendo código amigável e orientação de recuperação: `401 invalid_token`, `422 invalid_amount`, `429 rate_limit`, `503 sandbox_unavailable`, `400/413/500 request_error` e erro de rede/CORS (`status 0`).

#### Scenario: Erro 401 token inválido
- **WHEN** a API retorna HTTP `401`
- **THEN** o erro é classificado como `invalid_token` com mensagem orientando revisar o token de staging ou alternar para o modo Mock

#### Scenario: Erro 422 valor inválido
- **WHEN** a API retorna HTTP `422`
- **THEN** o erro é classificado como `invalid_amount` com mensagem detalhando o ajuste necessário no valor ou dados enviados

#### Scenario: Erro 429 limite de requisições
- **WHEN** a API retorna HTTP `429`
- **THEN** o erro é classificado como `rate_limit` com mensagem orientando aguardar antes de tentar novamente

#### Scenario: Erro 503 sandbox indisponível
- **WHEN** a API retorna HTTP `503`
- **THEN** o erro é classificado como `sandbox_unavailable` com mensagem informando indisponibilidade temporária do ambiente Staging

#### Scenario: Erros 400, 413 ou 500
- **WHEN** a API retorna HTTP `400`, `413` ou `500`
- **THEN** o erro é classificado como `request_error` preservando o status HTTP e uma descrição segura da falha (sem expor tokens ou stack traces)

### Requirement: Notificações toast de sucesso e erro em requisições
O sistema SHALL exibir notificações toast (`severity: 'success'` ou `'error'`) para o retorno de requisições da gateway (`GET /health`, criação de pedido/pagamento e ações de ciclo de vida).

#### Scenario: Requisição concluída com sucesso
- **WHEN** `GET /health` retorna disponível, um pagamento é criado ou uma ação de ciclo de vida resulta em sucesso (`pending`, `confirmed`, `approved`, `cancelled`)
- **THEN** o sistema exibe toast com `severity: 'success'` resumindo o resultado

#### Scenario: Erro ou falha na requisição
- **WHEN** ocorre erro HTTP/CORS, indisponibilidade no health check ou resultado de falha/recusa/expiração (`declined`, `failed`, `expired`)
- **THEN** o sistema exibe toast com `severity: 'error'` apresentando a mensagem mapeada ou motivo da falha
