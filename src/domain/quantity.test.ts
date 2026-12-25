import { parseQuantity, unitPrice } from './quantity';

describe('parseQuantity', () => {
  it.each([
    ['MANTEIGA MILHAFRE C/SAL 250G', 0.25, 'kg'],
    ['Emb. 250 g', 0.25, 'kg'],
    ['0.26 Kg ', 0.26, 'kg'],
    ['iogurte 6x50g', 0.3, 'kg'],
    ['Pack 8 x 1 l;', 8, 'l'],
    ['cerveja 33cl', 0.33, 'l'],
    ['azeite 0,75 L', 0.75, 'l'],
    ['gel banho 1lt', 1, 'l'],
    ['ovos classe M 12 un', 12, 'un'],
    ['croissants 6 un 360g', 0.36, 'kg'],
    ['56 Dos ', 56, 'un'],
    ['Detergente Roupa Woolite 30D', 30, 'un'],
    ['60 doses - 60 Anwendung', 60, 'un'],
    ['84 Anwendung', 84, 'un'],
    ['Pack de 12 - 12 Stck.', 12, 'un'],
    ['18 Ro ', 18, 'un'],
    ['PAPEL HIGIÉNICO SCOTTEX ORIGINAL 16R', 16, 'un'],
    ['PAPEL HIGIÉNICO SCOTTEX MEGAROLO 36=72R', 36, 'un'],
    ['Papel Higiénico Super 18+6 Rolos', 24, 'un'],
    ['ATUM POSTA RAMIREZ 385(250)G', 0.25, 'kg'],
  ])('%s', (text, amount, unit) => {
    expect(parseQuantity(text)).toEqual({ amount, unit });
  });

  it.each(['Manteiga', '', '0 g', 'Coca-Cola Zero'])('nothing in "%s"', (text) => {
    expect(parseQuantity(text)).toBeUndefined();
  });

  it('does not read a unit inside a word', () => {
    expect(parseQuantity('T55 2 grandes')).toBeUndefined();
  });
});

test('unitPrice', () => {
  expect(unitPrice(1.75, { amount: 0.25, unit: 'kg' })).toBe(7);
  expect(unitPrice(1.75)).toBeUndefined();
});
