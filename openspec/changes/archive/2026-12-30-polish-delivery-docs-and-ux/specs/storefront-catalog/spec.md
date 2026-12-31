# Spec Delta

## MODIFIED Requirements

### Requirement: Navegação lazy-loaded para o checkout
O sistema SHALL permitir navegar da vitrine ou do drawer do carrinho para a rota dedicada `/checkout` carregada sob demanda (lazy loading), preservando os itens do carrinho.

#### Scenario: Avançar para o checkout com itens selecionados
- **WHEN** a pessoa usuária aciona "Ir para o checkout" com ao menos um produto no carrinho
- **THEN** o sistema navega para `/checkout` fechando o drawer do carrinho se estiver aberto
- **AND** o resumo do pedido na página de checkout exibe exatamente os itens, quantidades e total em BRL selecionados

#### Scenario: Acessar rota inexistente
- **WHEN** a pessoa usuária acessa um caminho desconhecido da aplicação
- **THEN** o sistema redireciona para a vitrine `/`

#### Scenario: Navegar entre Catálogo e Checkout em viewports mobile
- **WHEN** a pessoa usuária acessa a aplicação em uma viewport mobile (`< 640px`)
- **THEN** a navegação principal no cabeçalho (`Catálogo` para `/` e `Checkout` para `/checkout`) permanece visível e acessível sem exigir abertura de menu oculto
- **AND** em viewports desktop (`>= 640px`) os links permanecem alinhados na barra superior principal
