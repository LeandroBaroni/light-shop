# quality-and-docs Specification

## Purpose

Assegura a verificabilidade técnica da aplicação por meio de testes automatizados com Vitest, metadados HTML em português e documentação completa incluindo segurança client-side e uso de Inteligência Artificial.

## Requirements

### Requirement: Testes automatizados com Vitest
O sistema SHALL possuir suíte de testes unitários e de integração executável via `npm test` cobrindo as Facades por domínio, as validações do checkout, o serviço da gateway, as transições de estado do pagamento, o fallback mock, utilitários e verificações básicas de acessibilidade, exigindo **100% de cobertura** em `statements`, `branches`, `functions` e `lines` (por arquivo) validada automaticamente pelo Vitest com `@vitest/coverage-v8` e thresholds configurados em `vitest.config.ts` e `angular.json`.

#### Scenario: Cobertura de validações do checkout
- **WHEN** a suíte de testes é executada
- **THEN** verifica validação de nome, e-mail, CPF/CNPJ (válido, inválido e formatado), referência, exibição condicional de cartão (`pix` vs `credit_card`, sem `debit_card`), algoritmo de Luhn, validade `MM/AA`, CVV e bloqueio de envio inválido

#### Scenario: Cobertura do PaymentService e mapeamento de erros
- **WHEN** os testes do serviço de pagamento executam com cliente HTTP simulado
- **THEN** validam chamadas a `GET /health`, `POST /orders`, `POST /payments` e endpoints de ciclo de vida (`/confirm`, `/approve`, `/decline`, `/cancel`, `/expire`, `/retry`) com cabeçalho `Authorization` em memória
- **AND** validam o mapeamento de erros `401 invalid_token`, `422 invalid_amount`, `429`, `503 sandbox_unavailable`, `400/413/500 request_error` e `status 0` (CORS/rede), além do modo mock fallback e dos envelopes/ramos auxiliares

#### Scenario: Cobertura de transições de estado e acessibilidade básica
- **WHEN** os testes de componentes e fluxo são executados
- **THEN** validam transições `idle` → `loading` → `pending` → `approved`/`confirmed`/`cancelled`/`declined`/`expired`, tema inicial `light`, catálogo de eletrônicos/periféricos, disparo de toasts PrimeNG (`success`/`error`) e presença de labels, `role="alert"`, `aria-invalid`, `aria-live` e controles de ação com nomes acessíveis

#### Scenario: Testes unitários isolados para todas as Facades
- **WHEN** os testes das Facades (`ShellFacade`, `CartFacade`, `GatewayFacade`, `StorefrontFacade` e `CheckoutFacade`) são executados
- **THEN** todas as dependências externas (serviços, HTTP, `MessageService`, `Router`, `DOCUMENT`, Clipboard) são isoladas com mocks tipados (`vi.fn()`, `vi.spyOn()`)
- **AND** os testes cobrem cenários de sucesso, estados de carregamento (`loading`), estados vazios, fluxos de erro e todos os ramos condicionais

#### Scenario: Verificação rígida de 100% de cobertura sem exclusões arbitrárias
- **WHEN** `npm test -- --watch=false --coverage` é executado
- **THEN** o Vitest utiliza o provedor V8 (`@vitest/coverage-v8`) com thresholds configurados em 100% para `statements`, `branches`, `functions` e `lines` (com `perFile: true`)
- **AND** a execução falha se qualquer métrica em qualquer arquivo coberto ficar abaixo de 100%
- **AND** o código de produção não utiliza comentários `/* v8 ignore */` ou `/* c8 ignore */` sem justificativa explícita para código inatingível de framework

### Requirement: Metadados HTML em português
O arquivo `src/index.html` SHALL declarar `lang="pt-BR"`, `class="light"`, `data-theme="light"`, título da marca LightShop e metadados adequados para loja de eletrônicos e periféricos de computador.

#### Scenario: Inspecionar documento HTML raiz
- **WHEN** a aplicação é compilada ou aberta no navegador
- **THEN** o elemento `<html>` possui `lang="pt-BR"` e `<title>` e `<meta name="description">` identificam a loja LightShop

### Requirement: Documentação completa e transparente no README
O arquivo `README.md` SHALL documentar visão geral, arquitetura de pastas (incluindo a camada de Facades compartilhadas e por feature), decisões técnicas (incluindo adoção do padrão Facade), instruções de instalação/execução (`npm run dev`, `npm run build`, `npm test` e `npm test -- --watch=false --coverage`), configuração segura do token de staging na interface, segurança client-side (limitações de tokens Bearer/CORS e modo mock identificado) e uma seção obrigatória sobre o uso de Inteligência Artificial.

#### Scenario: Seção de segurança client-side e modo mock
- **WHEN** uma pessoa avaliadora lê o `README.md`
- **THEN** encontra explicação clara de por que não há credenciais no repositório, como informar e limpar o token apenas em memória, limitações de Bearer/CORS em SPAs e como o modo mock é sinalizado

#### Scenario: Seção obrigatória de uso de Inteligência Artificial
- **WHEN** uma pessoa avaliadora lê o `README.md`
- **THEN** encontra a documentação das ferramentas de IA utilizadas, etapas e funcionalidades auxiliadas e como o código gerado foi revisado, validado e testado

#### Scenario: Documentação da arquitetura Facade e cobertura
- **WHEN** uma pessoa avaliadora lê o `README.md`
- **THEN** encontra a estrutura de pastas `core/facades/` e `pages/*/facades/`, a justificativa técnica do padrão Facade e o comando para validar 100% de cobertura com Vitest
