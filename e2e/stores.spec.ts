import { expect, search, tab, test } from './fixtures';

test.use({ geolocation: { latitude: 38.7369, longitude: -9.1427 }, permissions: ['geolocation'] });

test('lojas perto de mim, com Google Maps e Waze', async ({ app, context }) => {
  await tab(app, 'Lojas');
  await app.getByTestId('stores-locate').click();
  await expect(app.getByTestId('stores-near')).toHaveText('Perto da tua localização');
  await expect(app.getByTestId('store-0')).toContainText(/cerca de \d+(,\d)? km/);
  for (const [button, url] of [
    ['store-0-maps', /google\.com\/maps\/dir\/\?api=1&destination=3\d\.\d+,-\d/],
    ['store-0-waze', /waze\.com\/ul\?ll=3\d\.\d+,-\d+\.\d+&navigate=yes/],
  ] as const) {
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      app.getByTestId(button).click(),
    ]);
    await popup.waitForURL(url);
    await popup.close();
  }
});

test('filtrar as lojas por supermercado', async ({ app }) => {
  await tab(app, 'Lojas');
  await app.getByTestId('stores-locate').click();
  await app.getByTestId('stores-chain-mercadona').click();
  await expect(app.getByTestId('store-0')).toContainText(/mercadona/i);
});

test('sem localização, escolhe o concelho e a viagem entra no total', async ({ app }) => {
  await tab(app, 'Lojas');
  await app.getByTestId('stores-place').fill('evora');
  await app.getByTestId('place-evora').click();
  await expect(app.getByTestId('stores-near')).toContainText('Évora');
  await tab(app, 'Preços');
  await search(app, 'manteiga');
  await app.getByTestId('add-any').click();
  await tab(app, 'Carrinho');
  await app.getByTestId('cart-compare').click();
  await expect(app.getByTestId('best-plan')).toContainText('Viagem (estimativa)');
  await expect(app.getByTestId('best-plan').getByText('Waze')).toBeVisible();
});
