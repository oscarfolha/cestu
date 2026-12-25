import { expect, search, tab, test } from './fixtures';

test('registar um preço do Continente faz a loja entrar na comparação', async ({ app }) => {
  await search(app, 'mimosa');
  await app.getByTestId('offer-0').click();
  await app.getByTestId('product-register').click();
  await app.getByTestId('register-save').click();
  await expect(app.getByText('Escreve um preço entre 0,01 € e 999 €.')).toBeVisible();
  await app.getByTestId('register-price').fill('1,49');
  await app.getByTestId('register-save').click();
  await expect(app.getByTestId('price-continente')).toContainText('registado por ti');
  await app.getByTestId('product-add').click();
  await app.goBack();
  await tab(app, 'Carrinho');
  await app.getByTestId('cart-compare').click();
  await expect(app.getByTestId('best-chain')).toHaveText('Continente');
  await expect(app.getByTestId('best-total')).toContainText('1,49');
});

test('produto novo: pede nome e quantidade com unidade', async ({ app }) => {
  await search(app, 'caviar');
  await app.getByTestId('empty-register').click();
  await app.getByTestId('register-chain-mercadona').click();
  await app.getByTestId('register-quantity').fill('uma lata');
  await app.getByTestId('register-price').fill('9,90');
  await app.getByTestId('register-save').click();
  await expect(app.getByText(/Escreve a quantidade com a unidade/)).toBeVisible();
  await app.getByTestId('register-quantity').fill('50 g');
  await app.getByTestId('register-save').click();
  await expect(app.getByTestId('offer-0')).toContainText('Mercadona');
});
