import { expect, search, tab, test } from './fixtures';

test('troca por uma marca equivalente mais barata, só com um toque do utilizador', async ({
  app,
}) => {
  await search(app, 'mimosa');
  await app.getByTestId('offer-0').click();
  await app.getByTestId('product-add').click();
  await app.goBack();
  await tab(app, 'Carrinho');
  await app.getByTestId('cart-compare').click();
  await expect(app.getByTestId('best-total')).toContainText('2,50');
  await expect(app.getByText(/poupas 0,60/)).toBeVisible();
  await app.getByTestId('swap-exact:ean:5601049132995').click();
  await expect(app.getByTestId('best-total')).toContainText('1,90');
});

test('aceitar qualquer marca', async ({ app }) => {
  await search(app, 'mimosa');
  await app.getByTestId('offer-0').click();
  await app.getByTestId('product-add').click();
  await app.goBack();
  await tab(app, 'Carrinho');
  await app.getByTestId('any-exact:ean:5601049132995').click();
  await app.getByTestId('cart-compare').click();
  await expect(app.getByTestId('best-chain')).toHaveText('Lidl');
});
