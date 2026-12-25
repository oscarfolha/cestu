import { classify, PRODUCT_TYPES } from './productTypes';

describe('classify', () => {
  it.each([
    ['Manteiga dos Açores', '', 'butter'],
    ['MANTEIGA MILHAFRE C/SAL 250G', 'Milhafre', 'butter'],
    ['MIMOSA Leite UHT Meio Gordo 1L', 'Mimosa', 'milk-semi'],
    ['Leite Meio-gordo', 'MIMOSA', 'milk-semi'],
    ['Leite Magro', '', 'milk-skimmed'],
    ['Ovos Classe M', '', 'eggs'],
    ['Arroz Agulha', '', 'rice'],
    ['Papel Higiénico Folha Dupla', '', 'toilet-paper'],
  ])('%s is %s %s', (name, brand, type) => {
    expect(classify(name, brand)).toBe(type);
  });

  it.each([
    'Feijão Manteiga em Lata',
    'Bolacha de Manteiga',
    'Manteiga de Amendoim',
    'Leite de Coco',
    'Leite Condensado Magro',
    'Batata Doce',
    'Ovo de Chocolate Kinder',
    'Croissants com Manteiga',
  ])('%s is not the staple', (name) => {
    expect(['butter', 'milk-semi', 'milk-skimmed', 'potato', 'eggs']).not.toContain(classify(name));
  });

  // Seen in the first real collection (2026-12-25).
  it.each([
    'Grão de Bico Extra 1 kg',
    'Banana Blossom (Flor de Bananeira)',
    'Banana Rodelas 200 g',
    'Banana para Fritar',
    'Laranja Kiwi Morango Pedaços',
    'Cebola Cortada às Rodelas',
    'Cenoura Ripada Embalada',
    'Ovo Inteiro Líquido',
    'Sal para Lavagem Nasal',
    'Queijo Flamengo Ralado',
    'Frango do Campo Recheado',
    'Detergente Manual de Roupa em Pó',
  ])('%s is not an everyday staple', (name) => {
    expect(classify(name)).toBeUndefined();
  });

  it('recognises its own Portuguese name when it needs no detail', () => {
    for (const id of ['butter', 'eggs', 'olive-oil', 'banana']) {
      const type = PRODUCT_TYPES.find((p) => p.id === id)!;
      expect(classify(type.names.pt)).toBe(id);
    }
  });

  it('has unique ids', () => {
    expect(new Set(PRODUCT_TYPES.map((p) => p.id)).size).toBe(PRODUCT_TYPES.length);
  });
});
