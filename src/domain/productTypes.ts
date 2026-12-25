import { normalize, withoutBrand } from './text';
import type { Quantity, Unit } from './types';

export interface ProductType {
  id: string;
  names: { pt: string; en: string };
  /** What one cart unit means when the user does not care about the brand. */
  reference: Quantity;
  /** The product name must start with this: in Portuguese the noun comes first. */
  starts: RegExp;
  /** Must also appear somewhere in the name. */
  also?: RegExp;
  not?: RegExp;
}

const t = (
  id: string,
  pt: string,
  en: string,
  amount: number,
  unit: Unit,
  starts: RegExp,
  also?: RegExp,
  not?: RegExp,
): ProductType => ({ id, names: { pt, en }, reference: { amount, unit }, starts, also, not });

const PLANT = /soja|aveia|amendoa|arroz|coco|vegetal/;
const SPECIAL_MILK =
  /soja|aveia|coco|chocolate|po|condensado|crescimento|infantil|corporal|limpeza|cabra|solar|desmaquilhante|proteina|creme|lactente|transicao/;

/**
 * Everyday products that can be compared across brands. Also decides which
 * product pages the nightly collection visits first (pipeline/select.ts).
 */
export const PRODUCT_TYPES: readonly ProductType[] = [
  t(
    'butter',
    'Manteiga',
    'Butter',
    0.25,
    'kg',
    /^manteiga/,
    undefined,
    /amendoim|caju|cacau|amendoa|avela|corporal|karite|frutos|ghee|pistac/,
  ),
  t(
    'milk-semi',
    'Leite meio-gordo',
    'Semi-skimmed milk',
    1,
    'l',
    /^leite/,
    /meio gordo|m gordo/,
    SPECIAL_MILK,
  ),
  t('milk-skimmed', 'Leite magro', 'Skimmed milk', 1, 'l', /^leite/, /magro/, SPECIAL_MILK),
  t(
    'milk-whole',
    'Leite gordo',
    'Whole milk',
    1,
    'l',
    /^leite/,
    /\bgordo/,
    /meio|m gordo|soja|aveia|coco|chocolate|po\b|condensado|cabra/,
  ),
  t(
    'eggs',
    'Ovos',
    'Eggs',
    12,
    'un',
    /^ovos?\b/,
    undefined,
    /chocolate|pascoa|codorniz|kinder|brinquedo|estrelados|moles|surpresa|recheio|liquido/,
  ),
  t(
    'rice',
    'Arroz',
    'Rice',
    1,
    'kg',
    /^arroz/,
    /agulha|carolino|branco|extra longo/,
    /doce|frito|pronto|tufado|cozido|microondas|marisco|pato|frango/,
  ),
  t(
    'spaghetti',
    'Esparguete',
    'Spaghetti',
    0.5,
    'kg',
    /^(massa )?esparguete|^spaghetti/,
    undefined,
    /bolonhesa|carbonara|fresc|konjac|pronto/,
  ),
  t(
    'flour',
    'Farinha de trigo',
    'Wheat flour',
    1,
    'kg',
    /^farinha/,
    /trigo|t55|t65|fina/,
    /lactea|sem gluten/,
  ),
  t(
    'sugar',
    'Açúcar branco',
    'White sugar',
    1,
    'kg',
    /^acucar/,
    undefined,
    /amarelo|mascavado|baunilh|coco|po\b|demerara|cana|gel|saquetas/,
  ),
  t(
    'salt',
    'Sal',
    'Salt',
    1,
    'kg',
    /^sal\b/,
    undefined,
    /maquina|loica|banho|frutos|himalaia|ervas|amoniaco|nasal|liquido/,
  ),
  t(
    'olive-oil',
    'Azeite',
    'Olive oil',
    0.75,
    'l',
    /^azeite/,
    undefined,
    /spray|trufa|alho|corporal|aromatizado|azeitona/,
  ),
  t(
    'sunflower-oil',
    'Óleo alimentar',
    'Cooking oil',
    1,
    'l',
    /^oleo/,
    /alimentar|girassol|fritar|fritos/,
    /corporal|motor|capilar/,
  ),
  t(
    'tuna',
    'Atum em conserva',
    'Canned tuna',
    0.12,
    'kg',
    /^atum/,
    /oleo|azeite|natural|posta|lata|conserva|agua/,
    /fresco|bife|salada|pasta|pate|gato/,
  ),
  t(
    'beans',
    'Feijão cozido',
    'Cooked beans',
    0.4,
    'kg',
    /^feijao/,
    /cozido|lata|frasco|conserva/,
    /verde|feijoada|congelad/,
  ),
  t(
    'chickpeas',
    'Grão cozido',
    'Cooked chickpeas',
    0.4,
    'kg',
    /^grao/,
    /cozido|lata|frasco|conserva/,
    /seco/,
  ),
  t(
    'coffee-ground',
    'Café moído',
    'Ground coffee',
    0.25,
    'kg',
    /^cafe/,
    /moido|moagem/,
    /capsula|soluvel|descafeinado/,
  ),
  t(
    'yogurt-plain',
    'Iogurte natural',
    'Plain yogurt',
    0.5,
    'kg',
    /^iogurte/,
    /natural/,
    new RegExp(`${PLANT.source}|liquido|morango|mel`),
  ),
  t(
    'cheese-slices',
    'Queijo flamengo',
    'Flamengo cheese',
    0.2,
    'kg',
    /^queijo/,
    /flamengo/,
    /vegan|snack|palitos|ralado/,
  ),
  t('ham', 'Fiambre', 'Cooked ham', 0.2, 'kg', /^fiambre/, undefined, /vegan|vegetal|gato|cao/),
  t(
    'bread-sliced',
    'Pão de forma',
    'Sliced bread',
    0.5,
    'kg',
    /^pao (de )?forma/,
    undefined,
    /sem gluten/,
  ),
  t(
    'banana',
    'Banana',
    'Bananas',
    1,
    'kg',
    /^bananas?\b/,
    undefined,
    /chips|desidratad|papa|pure|seca|bebida|flor|rodelas|fritar|assar/,
  ),
  t(
    'apple',
    'Maçã',
    'Apples',
    1,
    'kg',
    /^macas?\b/,
    undefined,
    /pure|desidratad|sumo|chips|assada|polpa|fatias|cha\b/,
  ),
  t(
    'orange',
    'Laranja',
    'Oranges',
    1,
    'kg',
    /^laranjas?\b/,
    undefined,
    /sumo|doce|desidratad|refrigerante|cristalizad|pedacos/,
  ),
  t(
    'potato',
    'Batata',
    'Potatoes',
    1,
    'kg',
    /^batatas?\b/,
    undefined,
    /frita|doce|palha|congelad|pre|chips|gratinad|noisette|pure|onduladas|snack|assar|lisas|sabor|gomos|pala/,
  ),
  t(
    'onion',
    'Cebola',
    'Onions',
    1,
    'kg',
    /^cebolas?\b/,
    undefined,
    /frita|roxa|picada|congelad|po\b|caramelizad|pickles|molho|desidratad|cebolinha|granulad|rodelas|cortada/,
  ),
  t(
    'carrot',
    'Cenoura',
    'Carrots',
    1,
    'kg',
    /^cenouras?\b/,
    undefined,
    /ralada|ripada|congelad|baby|sumo|palitos|lata|cozida/,
  ),
  t(
    'chicken',
    'Frango inteiro',
    'Whole chicken',
    1,
    'kg',
    /^frango/,
    /inteiro|limpo|campo|churrasco/,
    /assado|nuggets|peito|perna|asa|coxa|bife|panad|recheado/,
  ),
  t(
    'water',
    'Água sem gás',
    'Still water',
    1.5,
    'l',
    /^agua/,
    /mineral|nascente|natural|sem gas|garraf/,
    /com gas|gaseificada|coco|sabor|colonia|micelar|toilette|oxigenada|destilada|termal|tonica|rosas/,
  ),
  t(
    'dish-soap',
    'Detergente da loiça',
    'Washing-up liquid',
    0.75,
    'l',
    /^detergente/,
    /loica/,
    /maquina|capsulas|pastilhas|po\b/,
  ),
  t(
    'laundry',
    'Detergente da roupa',
    'Laundry detergent',
    30,
    'un',
    /^detergente/,
    /roupa|doses/,
    /loica|manual/,
  ),
  t(
    'toilet-paper',
    'Papel higiénico',
    'Toilet paper',
    12,
    'un',
    /^papel higienico/,
    undefined,
    /humido|suporte/,
  ),
];

const BY_ID = new Map(PRODUCT_TYPES.map((p) => [p.id, p]));
export const productType = (id: string): ProductType | undefined => BY_ID.get(id);

/** Product type of a name, or undefined when it is not an everyday staple. */
export function classify(name: string, brand = ''): string | undefined {
  const n = withoutBrand(normalize(name), normalize(brand));
  return PRODUCT_TYPES.find(
    (p) => p.starts.test(n) && (!p.also || p.also.test(n)) && !p.not?.test(n),
  )?.id;
}
