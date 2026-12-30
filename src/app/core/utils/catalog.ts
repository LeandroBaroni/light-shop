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
    name: 'Teclado Mecânico Compacto K75',
    category: 'Periféricos',
    shortDescription: 'Layout 75% com switches táteis hot-swap, conexão tri-mode e teclas PBT.',
    description:
      'Desenvolvido para produtividade e programação, oferece resposta tátil precisa, bateria de longa duração e compatibilidade com Windows, macOS e Linux.',
    price: 429.9,
    image: '/images/products/teclado-mecanico-rgb.svg',
    imageAlt: 'Ilustração do Teclado Mecânico Compacto K75 com teclas em destaque ametista e ciano',
    specs: ['Layout 75%', 'Hot-swap', 'Bluetooth / USB-C'],
    badge: 'Mais vendido'
  },
  {
    id: 'ls-mouse-wireless',
    slug: 'mouse-wireless-pro',
    name: 'Mouse Sem Fio Ergonômico Pro',
    category: 'Periféricos',
    shortDescription: 'Sensor óptico de 26.000 DPI, peso ultraleve e recarga rápida via USB-C.',
    description:
      'Formato confortável para longas jornadas no computador, com cliques silenciosos, receptor 2.4 GHz de baixa latência e memória onboard.',
    price: 279.9,
    image: '/images/products/mouse-wireless-pro.svg',
    imageAlt: 'Ilustração do Mouse Sem Fio Ergonômico Pro branco com scroll iluminado em ciano',
    specs: ['26.000 DPI', '63 g', 'USB-C'],
    badge: 'Destaque'
  },
  {
    id: 'ls-headset-studio',
    slug: 'headset-studio-wireless',
    name: 'Headset Studio Wireless ANC',
    category: 'Áudio & Vídeo',
    shortDescription: 'Cancelamento ativo de ruído, microfone removível e até 40h de autonomia.',
    description:
      'Ideal para chamadas de vídeo, edição e jogos, entrega áudio equilibrado com drivers de 50 mm e almofadas em espuma de memória.',
    price: 549.9,
    image: '/images/products/headset-studio-wireless.svg',
    imageAlt: 'Ilustração do Headset Studio Wireless ANC com haste acolchoada e microfone flexível',
    specs: ['Drivers 50 mm', 'ANC', '40h bateria'],
    badge: 'Novo'
  },
  {
    id: 'ls-webcam-4k',
    slug: 'webcam-4k-autofocus',
    name: 'Webcam 4K Autofocus Ultra',
    category: 'Áudio & Vídeo',
    shortDescription: 'Lente de vidro 4K/30fps com correção automática de luz e tampa de privacidade.',
    description:
      'Garante nitidez profissional em reuniões e transmissões com foco automático rápido e microfone estéreo duplo com redução de ruído.',
    price: 369.9,
    image: '/images/products/webcam-4k-autofocus.svg',
    imageAlt: 'Ilustração da Webcam 4K Autofocus Ultra com lente escura e detalhe em ciano',
    specs: ['4K 30fps', 'Autofocus', 'USB-C Plug & Play']
  },
  {
    id: 'ls-hub-usbc',
    slug: 'hub-usbc-8em1',
    name: 'Hub USB-C 8-em-1 Alumínio',
    category: 'Conectividade',
    shortDescription: 'HDMI 4K@60Hz, Power Delivery 100W, Ethernet Gigabit, USB 3.2 e leitor SD.',
    description:
      'Expanda todas as portas do seu notebook ou desktop com corpo em alumínio dissipador de calor e transferência estável de dados.',
    price: 239.9,
    image: '/images/products/hub-usbc-8em1.svg',
    imageAlt: 'Ilustração do Hub USB-C 8-em-1 em corpo metálico escuro com múltiplas portas',
    specs: ['HDMI 4K', 'PD 100W', 'Gigabit LAN']
  },
  {
    id: 'ls-ssd-nvme-1tb',
    slug: 'ssd-nvme-externo-1tb',
    name: 'SSD Externo NVMe 1TB Portátil',
    category: 'Conectividade',
    shortDescription: 'Leitura até 1.050 MB/s via USB 3.2 Gen 2 com carcaça resistente a impactos.',
    description:
      'Armazene backups, projetos e bibliotecas de mídia com alta velocidade em um formato compacto que cabe no bolso.',
    price: 499.9,
    image: '/images/products/ssd-nvme-externo-1tb.svg',
    imageAlt: 'Ilustração do SSD Externo NVMe 1TB portátil em acabamento escuro com borda ametista',
    specs: ['1 TB NVMe', '1.050 MB/s', 'USB 3.2 Gen 2']
  }
];
