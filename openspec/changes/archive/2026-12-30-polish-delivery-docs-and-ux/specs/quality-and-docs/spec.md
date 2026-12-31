# Spec Delta

## ADDED Requirements

### Requirement: Arquivo de exemplo de configuração pública (.env.example)
O repositório SHALL disponibilizar um arquivo `.env.example` na raiz contendo exclusivamente parâmetros públicos de navegador (`PUBLIC_GATEWAY_BASE_URL` e `PUBLIC_GATEWAY_DEFAULT_MODE`), sem segredos, tokens privados ou _client secrets_.

#### Scenario: Inspecionar variáveis públicas e aviso de segurança
- **WHEN** uma pessoa avaliadora abre o arquivo `.env.example` na raiz do repositório
- **THEN** encontra `PUBLIC_GATEWAY_BASE_URL=https://www.juntosefaz.com.br/gateway/api/v1` e `PUBLIC_GATEWAY_DEFAULT_MODE=mock`
- **AND** encontra comentários explícitos alertando que nenhum segredo, token privado ou _client secret_ deve ser configurado no front-end

## MODIFIED Requirements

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

#### Scenario: Consistência factual com o código e ativos reais
- **WHEN** uma pessoa avaliadora compara o `README.md` com o repositório
- **THEN** o documento referencia a versão real do PrimeNG (`21.1.10`), o formato real das imagens do catálogo em `public/images/products/` (`.jpg`) e a quantidade atual de produtos (`20` itens)

#### Scenario: Passo a passo do fluxo completo de pagamentos
- **WHEN** uma pessoa avaliadora lê a documentação do fluxo de pagamento no `README.md`
- **THEN** encontra o percurso completo da vitrine (`/`) até o carrinho, `/checkout`, `POST /orders`, `POST /payments`, estado `pending`/Pix e ações `/confirm`, `/approve`, `/decline`, `/cancel`, `/expire` e `/retry`, além do fallback em modo Mock

#### Scenario: Checklist da Seção 10 e documentação do .env.example
- **WHEN** uma pessoa avaliadora verifica o checklist de entrega no `README.md`
- **THEN** encontra a documentação do `.env.example` (somente parâmetros públicos, sem segredos) e os itens de banco de dados, Swagger UI e API hospedada explicitamente registrados como "Não aplicável (aplicação 100% front-end sem back-end próprio)", referenciando `https://www.juntosefaz.com.br/gateway`
