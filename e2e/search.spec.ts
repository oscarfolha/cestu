import { expect, search, test } from './fixtures';

test('manteiga: todas as marcas e lojas, da mais barata para a mais cara', async ({ app }) => {
  await search(app, 'manteiga');
  await expect(app.getByTestId('result-count')).toContainText('6 preços');
  await expect(app.getByTestId('offer-0')).toContainText('Lidl');
  await expect(app.getByTestId('offer-0')).toContainText('Manteiga dos Açores');
  await expect(app.getByTestId('offer-0')).toContainText(/7,00\s€\/kg/);
  await expect(app.getByTestId('offer-0')).toContainText('Promoção');
  await expect(app.getByTestId('offer-1')).toContainText('Pingo Doce');
  await expect(app.getByTestId('offer-4')).toContainText('Preço antigo');
  await expect(app.getByTestId('offer-5')).toContainText('Bolacha');
});

test('filtrar por supermercado', async ({ app }) => {
  await search(app, 'manteiga');
  await app.getByTestId('chain-auchan').click();
  await expect(app.getByTestId('result-count')).toContainText('1 preço');
  await expect(app.getByTestId('offer-0')).toContainText('Auchan');
});

test('o mesmo produto em várias lojas', async ({ app }) => {
  await search(app, 'mimosa');
  await app.getByTestId('offer-0').click();
  await expect(app.getByTestId('price-pingodoce')).toContainText('2,50');
  await expect(app.getByTestId('price-auchan')).toContainText('2,70');
  await expect(app.getByText(/Sem preço em: Lidl, Aldi, Continente, Mercadona/)).toBeVisible();
});

test('sem resultados, oferece registar o preço', async ({ app }) => {
  await search(app, 'caviar');
  await expect(app.getByText('Sem preços para “caviar”')).toBeVisible();
  await app.getByTestId('empty-register').click();
  await expect(app.getByTestId('register-name')).toHaveValue('caviar');
});
