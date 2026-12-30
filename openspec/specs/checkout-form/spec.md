# checkout-form Specification

## Purpose

Coleta e valida no cliente os dados do comprador, o método de pagamento e os dados fictícios de cartão antes de iniciar uma transação de staging ou demonstração.

## Requirements

### Requirement: Coleta e validação dos dados do comprador
O sistema SHALL coletar e validar nome completo, e-mail, documento fictício (CPF ou CNPJ formatado) e referência do pedido, exibindo mensagens de erro claras em português.

#### Scenario: Dados obrigatórios e formato de e-mail inválidos
- **WHEN** a pessoa usuária tenta enviar o formulário com nome vazio/curto, e-mail inválido, documento ausente ou referência vazia
- **THEN** o envio é bloqueado
- **AND** cada campo inválido exibe mensagem inline específica vinculada via atributos de acessibilidade (`aria-invalid` e `aria-describedby`)

#### Scenario: Formatação e validação de CPF/CNPJ fictício
- **WHEN** a pessoa usuária digita dígitos no campo de documento
- **THEN** o valor é formatado automaticamente como CPF (`000.000.000-00`) para até 11 dígitos ou CNPJ (`00.000.000/0000-00`) para 12 a 14 dígitos
- **AND** o validador aceita apenas CPF ou CNPJ com dígitos verificadores válidos, rejeitando sequências repetidas e formatos incompletos

#### Scenario: Preenchimento padrão da referência do pedido
- **WHEN** a pessoa usuária acessa o checkout pela primeira vez ou inicia um novo pedido
- **THEN** o campo de referência do pedido é pré-preenchido com um identificador único legível (ex.: `LS-YYYYMMDD-XXXX`) que pode ser editado pela pessoa usuária

### Requirement: Seleção do método de pagamento
O sistema SHALL oferecer a seleção explícita exclusivamente entre os métodos `'pix'` e `'credit_card'`, alinhados ao tipo `PaymentMethods`.

#### Scenario: Selecionar método Pix
- **WHEN** a pessoa usuária seleciona Pix como método de pagamento
- **THEN** os campos de cartão ficam ocultos e não bloqueiam a validação ou o envio do formulário
- **AND** o formulário informa que o pagamento será gerado como código Pix simulado não pagável

#### Scenario: Selecionar cartão de crédito
- **WHEN** a pessoa usuária seleciona `credit_card`
- **THEN** os campos fictícios de cartão (número, titular, validade `MM/AA` e CVV) tornam-se visíveis e obrigatórios para envio
- **AND** um aviso explícito destaca que somente dados fictícios devem ser utilizados no ambiente de staging

### Requirement: Validação dos campos fictícios de cartão
O sistema SHALL validar os dados de cartão apenas quando o método selecionado for `credit_card`, aplicando máscara de exibição, validação de algoritmo de Luhn, nome do titular, validade futura no formato `MM/AA` e CVV numérico de 3 ou 4 dígitos.

#### Scenario: Número de cartão inválido pelo algoritmo de Luhn
- **WHEN** a pessoa usuária informa um número de cartão que falha na verificação de comprimento ou no algoritmo de Luhn com método `credit_card`
- **THEN** o campo exibe erro específico de número de cartão inválido e impede o envio

#### Scenario: Validade expirada ou malformada
- **WHEN** a pessoa usuária informa validade fora do formato `MM/AA`, mês inválido (fora de `01`–`12`) ou data anterior ao mês atual
- **THEN** o campo de validade exibe mensagem de erro e impede o envio

#### Scenario: CVV inválido
- **WHEN** a pessoa usuária informa CVV com menos de 3 ou mais de 4 dígitos numéricos
- **THEN** o campo de CVV exibe mensagem de erro e impede o envio

#### Scenario: Dados fictícios válidos com cartão
- **WHEN** a pessoa usuária preenche todos os dados do comprador e um conjunto fictício válido de cartão (número aprovado em Luhn, titular, validade futura e CVV válido)
- **THEN** o formulário torna-se válido e permite iniciar a solicitação de pagamento

### Requirement: Bloqueio de envio inválido e resumo acessível de erros
O sistema SHALL impedir o envio de formulários inválidos ou com carrinho vazio e apresentar um resumo acessível de erros listando os problemas pendentes com navegação/foco para correção.

#### Scenario: Tentativa de envio com múltiplos erros
- **WHEN** a pessoa usuária aciona o botão de finalizar pedido enquanto há campos inválidos
- **THEN** todos os campos são marcados como tocados
- **AND** nenhuma requisição HTTP de pagamento é disparada
- **AND** um resumo de erros com `role="alert"` é exibido listando cada campo pendente com ação para mover o foco até ele
