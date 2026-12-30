export type ProductCategory = 'Todos' | 'Periféricos' | 'Áudio & Vídeo' | 'Conectividade';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Exclude<ProductCategory, 'Todos'>;
  shortDescription: string;
  description: string;
  price: number;
  image: string;
  imageAlt: string;
  specs: readonly string[];
  badge?: string;
}
