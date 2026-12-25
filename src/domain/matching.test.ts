import { offer } from '@/test/factories';

import { assignGroups, isSameProduct } from './matching';

const pd = (v = {}) =>
  offer({ chain: 'pingodoce', brand: 'Milhafre', name: 'Manteiga com Sal', ...v });
const au = (v = {}) =>
  offer({ chain: 'auchan', brand: 'MILHAFRE', name: 'MANTEIGA MILHAFRE C/SAL 250G', ...v });

describe('isSameProduct', () => {
  it('matches brand, size and words written differently', () => {
    expect(isSameProduct(pd(), au())).toBe(true);
  });
  it('trusts barcodes over names', () => {
    expect(isSameProduct(pd({ ean: '1' }), au({ ean: '2' }))).toBe(false);
    expect(isSameProduct(pd({ ean: '1' }), au({ ean: '1', name: 'Outro nome' }))).toBe(true);
  });
  it.each([
    ['another size', { quantity: { amount: 0.5, unit: 'kg' } }],
    ['another brand', { brand: 'Mimosa' }],
    ['another variant', { name: 'MANTEIGA MILHAFRE S/SAL 250G' }],
    ['unknown size', { quantity: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(isSameProduct(pd(), au(change))).toBe(false);
  });
  it('chunks and pieces of tuna are different cans', () => {
    const can = { brand: 'Bom Petisco', quantity: { amount: 0.078, unit: 'kg' } };
    expect(
      isSameProduct(
        pd({ ...can, name: 'Atum Posta em Azeite' }),
        au({ ...can, name: 'ATUM EM AZEITE BOM PETISCO 120(78)G' }),
      ),
    ).toBe(false);
  });
  it('never treats own brands as the same product', () => {
    expect(isSameProduct(pd({ brand: 'Auchan' }), au({ brand: 'Auchan' }))).toBe(false);
  });
  it('never matches inside one chain', () => {
    expect(isSameProduct(pd(), pd({ id: 'other' }))).toBe(false);
  });
});

describe('assignGroups', () => {
  it('joins an offer without barcode to the one that has it', () => {
    const [a, b] = assignGroups([pd({ id: 'a' }), au({ id: 'b', ean: '5601' })]);
    expect(a.group).toBe('ean:5601');
    expect(b.group).toBe('ean:5601');
  });
  it('leaves ambiguous offers alone', () => {
    const [a] = assignGroups([
      pd({ id: 'a' }),
      au({ id: 'b', ean: '1' }),
      au({ id: 'c', ean: '2' }),
    ]);
    expect(a.group).toBe('a');
  });
  it('gives a group to one offer per chain only', () => {
    const [a, b] = assignGroups([pd({ id: 'a' }), pd({ id: 'b' }), au({ id: 'c', ean: '1' })]);
    expect([a.group, b.group]).toEqual(['ean:1', 'b']);
  });
});
