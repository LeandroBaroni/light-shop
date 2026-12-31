# Spec Delta

## MODIFIED Requirements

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
