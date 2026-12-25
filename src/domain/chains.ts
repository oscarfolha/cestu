import type { ChainId } from './types';

export interface Chain {
  id: ChainId;
  /** Trade name. Not translated. */
  name: string;
  /** false = no automatic price collection; prices are typed in by the user. */
  automatic: boolean;
  /** Own brands (normalised). They are equivalents of each other, never the same product. */
  ownBrands: readonly string[];
}

export const CHAINS: Record<ChainId, Chain> = {
  pingodoce: {
    id: 'pingodoce',
    name: 'Pingo Doce',
    automatic: true,
    ownBrands: ['pingo doce', 'go bio', 'pura vida', 'ultra pro', 'be beauty', 'cuida bebe'],
  },
  auchan: {
    id: 'auchan',
    name: 'Auchan',
    automatic: true,
    ownBrands: ['auchan', 'polegar', 'cosmia', 'mmm'],
  },
  lidl: {
    id: 'lidl',
    name: 'Lidl',
    automatic: true,
    ownBrands: [
      'milbona',
      'cien',
      'w5',
      'solevita',
      'formil',
      'bellarom',
      'chef select',
      'combino',
    ],
  },
  aldi: {
    id: 'aldi',
    name: 'Aldi',
    automatic: true,
    ownBrands: ['milsani', 'aldi', 'gut bio', 'tandil', 'lyttos', 'moreno', 'delikato'],
  },
  continente: {
    id: 'continente',
    name: 'Continente',
    automatic: false,
    ownBrands: ['continente', 'e continente', 'my label'],
  },
  mercadona: {
    id: 'mercadona',
    name: 'Mercadona',
    automatic: false,
    ownBrands: ['hacendado', 'deliplus', 'bosque verde', 'compy'],
  },
};

const OWN_BRANDS = new Set(Object.values(CHAINS).flatMap((c) => c.ownBrands));

/** `brand` must already be normalised (see text.ts). */
export const isOwnBrand = (brand: string): boolean => OWN_BRANDS.has(brand);
