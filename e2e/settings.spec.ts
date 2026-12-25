import { expect, tab, test } from './fixtures';

test('mudar para inglês, e a escolha fica guardada', async ({ app }) => {
  await tab(app, 'Definições');
  await app.getByText('English').click();
  await expect(app.getByText('Supermarket status', { exact: true })).toBeVisible();
  await app.reload();
  // The browser stays on this tab.
  await expect(app.getByText('Supermarket status', { exact: true })).toBeVisible();
  await tab(app, 'Prices');
  await expect(app.getByText('What do you need?')).toBeVisible();
});

test('estado de cada supermercado', async ({ app }) => {
  await tab(app, 'Definições');
  await expect(app.getByTestId('status-pingodoce')).toContainText('4 preços, hoje às');
  await expect(app.getByTestId('status-lidl')).toContainText('1 preço, hoje às');
  await expect(app.getByTestId('status-aldi')).toContainText('A última recolha falhou');
  await expect(app.getByTestId('status-continente')).toContainText('Sem recolha automática');
});

test('atualizar agora: sucesso e falha', async ({ app }) => {
  await tab(app, 'Definições');
  await app.getByTestId('settings-refresh').click();
  await expect(app.getByTestId('refresh-ok')).toBeVisible();
  await app.route('**/test-catalog.json', (route) => route.fulfill({ status: 404 }));
  await app.getByTestId('settings-refresh').click();
  await expect(app.getByTestId('refresh-error')).toContainText('HTTP 404');
});
