import { Product, ProductCategory } from '@interfaces/product.interface';

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  'Todos',
  'Periféricos',
  'Áudio & Vídeo',
  'Conectividade'
];

export const LIGHTSHOP_CATALOG: readonly Product[] = [
  {
    id: 'ls-teclado-pro',
    slug: 'teclado-mecanico-rgb',
    name: 'Teclado Mecânico Custom Q6',
    category: 'Periféricos',
    shortDescription: 'Chassi em alumínio CNC, switches táteis hot-swap, knob giratório e teclas PBT.',
    description:
      'Desenvolvido para produtividade e programação, oferece resposta tátil precisa, layout completo com numérico e compatibilidade com Windows, macOS e Linux.',
    price: 429.9,
    image: '/images/products/teclado-mecanico-rgb.jpg',
    imageAlt: 'Teclado Mecânico Custom Q6 com teclas em azul-petróleo e amarelo sobre apoio de madeira',
    specs: ['Full-size', 'Hot-swap', 'Teclas PBT'],
    badge: 'Mais vendido'
  },
  {
    id: 'ls-mouse-wireless',
    slug: 'mouse-wireless-pro',
    name: 'Mouse Sem Fio Ergonômico Pro',
    category: 'Periféricos',
    shortDescription: 'Sensor óptico de precisão, receptor nano 5 GHz e formato ambidestro compacto.',
    description:
      'Formato confortável para longas jornadas no computador, com cliques silenciosos, receptor USB de baixa latência e bateria de longa duração.',
    price: 279.9,
    image: '/images/products/mouse-wireless-pro.jpg',
    imageAlt: 'Mouse Sem Fio Ergonômico Pro grafite acompanhado de receptor nano USB',
    specs: ['Wireless 5 GHz', 'Receptor Nano', 'Cliques suaves'],
    badge: 'Destaque'
  },
  {
    id: 'ls-headset-studio',
    slug: 'headset-studio-wireless',
    name: 'Headset Studio Wireless ANC',
    category: 'Áudio & Vídeo',
    shortDescription: 'Cancelamento ativo de ruído, arco acolchoado em malha e até 40h de autonomia.',
    description:
      'Ideal para chamadas de vídeo, edição e música, entrega áudio equilibrado com conchas em alumínio anodizado e almofadas em espuma de memória.',
    price: 549.9,
    image: '/images/products/headset-studio-wireless.jpg',
    imageAlt: 'Headset Studio Wireless ANC preto metálico com almofadas em tecido acústico',
    specs: ['Drivers Hi-Fi', 'ANC', '40h bateria'],
    badge: 'Novo'
  },
  {
    id: 'ls-webcam-4k',
    slug: 'webcam-4k-autofocus',
    name: 'Webcam 4K Autofocus Ultra',
    category: 'Áudio & Vídeo',
    shortDescription: 'Lente de vidro 4K/30fps com correção automática de luz e obturador de privacidade.',
    description:
      'Garante nitidez profissional em reuniões e transmissões com foco automático rápido e microfone integrado com redução de ruído.',
    price: 369.9,
    image: '/images/products/webcam-4k-autofocus.jpg',
    imageAlt: 'Webcam 4K Autofocus Ultra preta montada sobre borda de monitor com obturador de privacidade',
    specs: ['4K 30fps', 'Autofocus', 'USB-C Plug & Play']
  },
  {
    id: 'ls-hub-usbc',
    slug: 'hub-usbc-8em1',
    name: 'Hub USB-C 8-em-1 Alumínio',
    category: 'Conectividade',
    shortDescription: 'HDMI 4K@60Hz, Power Delivery 100W, USB 3.2 e leitor duplo de cartões SD/microSD.',
    description:
      'Expanda todas as portas do seu notebook ou desktop com corpo em alumínio dissipador de calor e transferência estável de dados.',
    price: 239.9,
    image: '/images/products/hub-usbc-8em1.jpg',
    imageAlt: 'Hub USB-C 8-em-1 em alumínio cinza espacial exibindo portas USB-C, USB-A e leitor SD',
    specs: ['HDMI 4K', 'PD 100W', 'Leitor SD/TF']
  },
  {
    id: 'ls-ssd-nvme-1tb',
    slug: 'ssd-nvme-externo-1tb',
    name: 'SSD Externo NVMe 1TB Portátil',
    category: 'Conectividade',
    shortDescription: 'Leitura até 1.050 MB/s via USB 3.2 Gen 2 com carcaça emborrachada IP55.',
    description:
      'Armazene backups, projetos e bibliotecas de mídia com alta velocidade em um formato compacto e resistente a respingos e impactos.',
    price: 499.9,
    image: '/images/products/ssd-nvme-externo-1tb.jpg',
    imageAlt: 'SSD Externo NVMe 1TB portátil texturizado em grafite com alça em destaque laranja',
    specs: ['1 TB NVMe', '1.050 MB/s', 'USB 3.2 Gen 2']
  },
  {
    id: 'ls-mousepad-speed',
    slug: 'mousepad-xxl-speed',
    name: 'Mousepad Desk Couro & Setup',
    category: 'Periféricos',
    shortDescription: 'Superfície de deslize suave em acabamento premium com base antiderrapante.',
    description:
      'Valoriza o visual da mesa e oferece rastreamento preciso para mouses ópticos em trabalho criativo ou uso diário.',
    price: 119.9,
    image: '/images/products/mousepad-xxl-speed.jpg',
    imageAlt: 'Mesa de trabalho em madeira com mousepad em couro caramelo, teclado compacto e monitor',
    specs: ['Acabamento premium', 'Base antiderrapante', 'Baixa fricção']
  },
  {
    id: 'ls-suporte-monitor',
    slug: 'suporte-monitor-articulado',
    name: 'Suporte Articulado VESA a Gás',
    category: 'Periféricos',
    shortDescription: 'Braço articulado com pistão a gás, rotação 360° e organizador de cabos.',
    description:
      'Libera espaço na bancada e permite ajustar altura, inclinação e profundidade de monitores ultrawide para uma postura ergonômica.',
    price: 349.9,
    image: '/images/products/suporte-monitor-articulado.jpg',
    imageAlt: 'Monitor ultrawide suspenso por suporte articulado VESA em alumínio sobre mesa de trabalho',
    specs: ['Até 34"', 'VESA 75/100', 'Pistão a gás'],
    badge: 'Ergonomia'
  },
  {
    id: 'ls-luminaria-monitor',
    slug: 'barra-luz-monitor-led',
    name: 'Luminária LED Smart RGB & Wireless',
    category: 'Periféricos',
    shortDescription: 'Anel de iluminação LED RGB com relógio digital integrado e carregador sem fio Qi.',
    description:
      'Combina iluminação ambiente personalizável para o setup, visor de horário e base de carregamento por indução de 15W para smartphone.',
    price: 259.9,
    image: '/images/products/barra-luz-monitor-led.jpg',
    imageAlt: 'Luminária LED circular RGB iluminada sobre mesa com smartphone carregando sem fio no centro',
    specs: ['LED RGB', 'Carregador Qi 15W', 'Relógio digital']
  },
  {
    id: 'ls-microfone-condensador',
    slug: 'microfone-condensador-usb',
    name: 'Microfone Condensador USB Studio',
    category: 'Áudio & Vídeo',
    shortDescription: 'Cápsula condensadora portátil, pedestal articulável integrado e conexão USB direta.',
    description:
      'Projetado para podcasts, reuniões e streaming com captação cristalina e base dobrável compacta que cabe facilmente na mochila.',
    price: 389.9,
    image: '/images/products/microfone-condensador-usb.jpg',
    imageAlt: 'Microfone Condensador USB Studio compacto prateado com grade metálica e pedestal dobrável',
    specs: ['Condensador', 'Plug & Play', 'Base dobrável'],
    badge: 'Destaque'
  },
  {
    id: 'ls-soundbar-compacta',
    slug: 'soundbar-compacta-stereo',
    name: 'Soundbar Compacta Stereo USB-C',
    category: 'Áudio & Vídeo',
    shortDescription: 'Acabamento em aço escovado com controles táteis frontais e áudio estéreo 2.1.',
    description:
      'Perfil discreto para posicionar abaixo do monitor ou TV, com conexão digital limpa e graves encorpados para filmes e jogos.',
    price: 299.9,
    image: '/images/products/soundbar-compacta-stereo.jpg',
    imageAlt: 'Soundbar compacta preta em acabamento escovado com controles centrais de volume e energia',
    specs: ['Áudio 2.1', 'Bluetooth', 'Controles táteis']
  },
  {
    id: 'ls-dock-thunderbolt',
    slug: 'dock-station-dual-4k',
    name: 'Docking Station Dual 4K Display',
    category: 'Conectividade',
    shortDescription: 'Estação de mesa em alumínio com dois vídeos 4K@60Hz, rede Gigabit e USB-C 100W.',
    description:
      'Transforme um único cabo USB-C em uma central completa de trabalho com múltiplas saídas de vídeo e portas traseiras de alta velocidade.',
    price: 689.9,
    image: '/images/products/dock-station-dual-4k.jpg',
    imageAlt: 'Docking Station Dual 4K em alumínio preto e prata posicionada abaixo de um monitor',
    specs: ['Dual 4K@60Hz', 'PD 100W', '10 Gbps'],
    badge: 'Pro'
  },
  {
    id: 'ls-adaptador-wifi6e',
    slug: 'adaptador-wifi-6e-usb',
    name: 'Adaptador Nano USB Wi-Fi 6E',
    category: 'Conectividade',
    shortDescription: 'Formato ultracompacto Plug & Play com suporte dual-band e baixa latência.',
    description:
      'Atualize notebooks e desktops antigos para conexões sem fio estáveis e de alta velocidade sem ocupar espaço na lateral do equipamento.',
    price: 169.9,
    image: '/images/products/adaptador-wifi-6e-usb.jpg',
    imageAlt: 'Adaptador Nano USB Wi-Fi preto compacto sobre superfície metálica',
    specs: ['Dual-Band', 'Ultra compacto', 'USB 3.0']
  },
  {
    id: 'ls-monitor-ultrawide',
    slug: 'monitor-ultrawide-qhd',
    name: 'Monitor Gamer Curvo 34" QHD',
    category: 'Periféricos',
    shortDescription: 'Painel curvo imersivo 144Hz com FreeSync HDR e bordas ultrafinas.',
    description:
      'Ideal para multitarefa, simuladores e edição de vídeo, com curvatura ergonômica e ampla cobertura de cores para máxima imersão.',
    price: 2199.9,
    image: '/images/products/monitor-ultrawide-qhd.jpg',
    imageAlt: 'Monitores curvos gamer em setup panorâmico exibindo simulador de corrida em alta definição',
    specs: ['Curvo 144Hz', 'QHD HDR', 'Bordas finas'],
    badge: 'Pro'
  },
  {
    id: 'ls-suporte-notebook',
    slug: 'suporte-notebook-aluminio',
    name: 'Suporte Ergonômico Notebook Alumínio',
    category: 'Periféricos',
    shortDescription: 'Estrutura sólida em alumínio anodizado com elevação de 15 cm e passa-cabos.',
    description:
      'Eleva a tela do notebook à altura dos olhos, melhora o fluxo de ar inferior e mantém os cabos organizados pela abertura traseira.',
    price: 189.9,
    image: '/images/products/suporte-notebook-aluminio.jpg',
    imageAlt: 'Notebook apoiado sobre suporte ergonômico de alumínio escovado em estúdio de produção',
    specs: ['Alumínio CNC', 'Passa-cabos', 'Base antiderrapante']
  },
  {
    id: 'ls-controle-wireless',
    slug: 'controle-wireless-pro',
    name: 'Controle Sem Fio Carbon Pro',
    category: 'Periféricos',
    shortDescription: 'Gatilhos texturizados, direcional híbrido preciso e conexão Bluetooth/USB-C.',
    description:
      'Compatível com PC, consoles e dispositivos móveis, possui empunhadura antideslizante e baixa latência para jogos competitivos.',
    price: 399.9,
    image: '/images/products/controle-wireless-pro.jpg',
    imageAlt: 'Controle sem fio preto fosco com botões coloridos e direcional texturizado',
    specs: ['Bluetooth / USB-C', 'Gatilhos texturizados', 'Multi-plataforma'],
    badge: 'Novo'
  },
  {
    id: 'ls-fone-tws-anc',
    slug: 'fone-tws-anc',
    name: 'Fone Intra-Auricular TWS ANC',
    category: 'Áudio & Vídeo',
    shortDescription: 'Cancelamento ativo híbrido, multiponto Bluetooth 5.3 e estojo de recarga USB-C.',
    description:
      'Áudio de alta resolução com suporte a LDAC, microfones com isolamento de voz em chamadas e até 24 horas combinadas com o estojo.',
    price: 649.9,
    image: '/images/products/fone-tws-anc.jpg',
    imageAlt: 'Estojo compacto preto fosco de fones intra-auriculares TWS com acabamento premium',
    specs: ['ANC Híbrido', 'Multiponto', '24h c/ estojo']
  },
  {
    id: 'ls-caixas-monitor',
    slug: 'caixas-monitor-estudio',
    name: 'Monitor de Referência Estúdio 5"',
    category: 'Áudio & Vídeo',
    shortDescription: 'Woofer de 5 polegadas, resposta plana de frequência e amplificação dedicada.',
    description:
      'Projetado para mixagem, edição de vídeo e audição crítica na mesa, entregando médios definidos e agudos transparentes sem coloração.',
    price: 1299.9,
    image: '/images/products/caixas-monitor-estudio.jpg',
    imageAlt: 'Caixa monitor de referência de estúdio preta com cone branco de 5 polegadas sobre mesa',
    specs: ['Woofer 5"', 'Resposta plana', 'Bi-amplificado']
  },
  {
    id: 'ls-carregador-gan',
    slug: 'carregador-gan-100w',
    name: 'Carregador USB-C GaN 96W Turbo',
    category: 'Conectividade',
    shortDescription: 'Carregamento rápido Power Delivery até 96W para notebooks, tablets e smartphones.',
    description:
      'Tecnologia de alta eficiência térmica em corpo compacto com pino dobrável e proteção contra sobrecarga e curto-circuito.',
    price: 289.9,
    image: '/images/products/carregador-gan-100w.jpg',
    imageAlt: 'Carregador de parede branco de alta potência 96W USB-C com plugue dobrável sobre madeira',
    specs: ['PD 96W', 'Bivolt 100–240V', 'Pino dobrável']
  },
  {
    id: 'ls-roteador-wifi6',
    slug: 'roteador-wifi6-ax3000',
    name: 'Roteador Wi-Fi 6 Tri-Band AX3000',
    category: 'Conectividade',
    shortDescription: 'Três antenas externas de alto ganho, 4 portas Gigabit LAN e porta USB 3.0.',
    description:
      'Cobertura ampla para home office e streaming 4K simultâneo, com Beamforming, QoS inteligente e segurança WPA3 integrada.',
    price: 579.9,
    image: '/images/products/roteador-wifi6-ax3000.jpg',
    imageAlt: 'Roteador Wi-Fi preto angular com três antenas externas articuladas e LEDs frontais',
    specs: ['AX3000', '3 Antenas', '4× Gigabit LAN'],
    badge: 'Destaque'
  }
];
