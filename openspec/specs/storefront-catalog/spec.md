# storefront-catalog Specification

## Purpose

Permite que visitantes explorem o catálogo de eletrônicos e periféricos de computador da LightShop em dispositivos móveis e desktop, gerenciem itens e quantidades no carrinho e sigam para o checkout com tema claro padrão e suporte a tema escuro.

## Requirements

### Requirement: Vitrine responsiva com identidade LightShop
O sistema SHALL exibir uma vitrine responsiva (mobile e desktop) com a identidade visual da LightShop (produtos eletrônicos e periféricos de computador), listando cada produto com imagem otimizada, nome, descrição, categoria e preço formatado em BRL (`pt-BR`).

#### Scenario: Renderização do catálogo em desktop e mobile
- **WHEN** a pessoa usuária acessa a rota inicial `/`
- **THEN** o sistema exibe a vitrine da LightShop com o catálogo de produtos organizados em grade responsiva (1 coluna em mobile, múltiplas colunas em desktop)
- **AND** cada cartão apresenta imagem estática com texto alternativo descritivo, título, descrição curta e preço formatado em Real brasileiro (`R$`)

#### Scenario: Filtro opcional por categoria
- **WHEN** a pessoa usuária seleciona uma categoria do catálogo (ex.: "Todos", "Periféricos", "Áudio & Vídeo", "Conectividade")
- **THEN** a vitrine atualiza os produtos exibidos mantendo a acessibilidade e sem recarregar a página

### Requirement: Gestão de seleção de produtos e carrinho
O sistema SHALL permitir adicionar produtos ao carrinho, ajustar quantidades (incrementar, decrementar ou definir mínimo de 1), remover itens e visualizar subtotal e total geral atualizados reativamente em BRL.

#### Scenario: Adicionar produto ao carrinho
- **WHEN** a pessoa usuária aciona o botão de adicionar ao carrinho em um produto
- **THEN** o item é incluído no carrinho (ou tem sua quantidade incrementada se já estiver presente)
- **AND** o contador de itens no cabeçalho e o total do pedido são atualizados imediatamente

#### Scenario: Ajustar quantidade e remover item
- **WHEN** a pessoa usuária incrementa ou decrementa a quantidade de um item no carrinho
- **THEN** o subtotal da linha e o total do pedido são recalculados
- **AND** ao decrementar uma quantidade para zero ou acionar a remoção, o item é excluído do carrinho

#### Scenario: Carrinho vazio
- **WHEN** não há itens no carrinho
- **THEN** o painel do carrinho exibe estado vazio informativo com atalho para retornar ao catálogo
- **AND** o botão para avançar ao checkout permanece indisponível ou bloqueia o avanço até que ao menos um produto seja selecionado

### Requirement: Painel lateral de carrinho acessível
O sistema SHALL exibir o resumo rápido do carrinho em um painel lateral (drawer) que segue o contrato padronizado de fechamento (`closeEvent` e `handleClose()`), permitindo revisar itens e navegar diretamente para o checkout.

#### Scenario: Abrir e fechar o drawer do carrinho
- **WHEN** a pessoa usuária aciona o ícone/botão do carrinho no cabeçalho
- **THEN** o painel lateral exibe todos os itens selecionados, controles de quantidade, total em BRL e o botão "Ir para o checkout"
- **AND** ao fechar pelo botão, Escape ou máscara, o componente emite o evento de fechamento padronizado e restaura o foco ao acionador

### Requirement: Alternância de tema claro e escuro
O sistema SHALL inicializar sempre em tema claro (`light`) por padrão, independentemente do tema do sistema operacional, e suportar alternância manual entre tema claro e tema escuro respeitando os tokens de design (`--color-primary`, `--color-secondary`, `--color-tertiary`) com contraste WCAG AA.

#### Scenario: Inicialização padrão em tema claro
- **WHEN** a aplicação é aberta pela primeira vez (mesmo quando `prefers-color-scheme: dark` está ativo)
- **THEN** o tema inicial aplicado é `light` com as classes e tokens correspondentes ao modo claro

#### Scenario: Alternar entre tema claro e escuro
- **WHEN** a pessoa usuária aciona o controle de tema no cabeçalho
- **THEN** a interface alterna imediatamente entre os esquemas claro e escuro em todos os componentes (layout e componentes PrimeNG)
- **AND** o texto acessível e o ícone do botão refletem o modo ativo/destino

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
