import { expect, search, tab, test } from './fixtures';

test('carrinho: diz a loja mais barata e o que falta nas outras', async ({ app }) => {
  await search(app, 'manteiga');
  await app.getByTestId('add-any').click();
  await search(app, 'leite meio gordo');
  await app.getByTestId('add-any').click();
  await tab(app, 'Carrinho');
  await app.getByTestId('more-any:milk-semi').click();
  await expect(app.getByTestId('count-any:milk-semi')).toHaveText('2');
  await app.getByTestId('cart-compare').click();

  // 1.90 + 2 x 0.85
  await expect(app.getByTestId('best-chain')).toHaveText('Pingo Doce');
  await expect(app.getByTestId('best-total')).toContainText('3,60');
  await expect(app.getByTestId('ranked-auchan')).toContainText('4,30');
  await expect(app.getByTestId('incomplete-lidl')).toContainText('Leite meio-gordo');
  // 1.75 + 2 x 0.80
  await expect(app.getByTestId('split-plan')).toContainText('Auchan + Lidl');
  await expect(app.getByTestId('split-plan')).toContainText('3,35');
});

test('o carrinho sobrevive a fechar a app', async ({ app }) => {
  await search(app, 'manteiga');
  await app.getByTestId('add-any').click();
  await app.reload();
  await tab(app, 'Carrinho');
  await expect(app.getByTestId('count-any:butter')).toHaveText('1');
  await app.getByTestId('less-any:butter').click();
  await expect(app.getByText('O carrinho está vazio')).toBeVisible();
});

test('preços antigos só entram se o utilizador quiser', async ({ app }) => {
  await search(app, 'manteiga antiga');
  await app.getByTestId('offer-0').click();
  await app.getByTestId('product-add').click();
  await app.goBack();
  await tab(app, 'Carrinho');
  await app.getByTestId('cart-compare').click();
  await expect(app.getByText('Nenhuma loja tem tudo com preço recente')).toBeVisible();
  await app.getByTestId('use-stale').click();
  await expect(app.getByTestId('stale-warning')).toBeVisible();
  await expect(app.getByTestId('best-chain')).toHaveText('Aldi');
});
