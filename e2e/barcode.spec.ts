import { expect, test } from './fixtures';

test('procurar por código de barras escrito', async ({ app }) => {
  await app.getByTestId('search-scan').click();
  await app.getByTestId('scan-code').fill('5601049132995');
  await app.getByTestId('scan-lookup').click();
  await expect(app.getByTestId('result-count')).toContainText('2 preços');
  await expect(app.getByTestId('offer-0')).toContainText('Mimosa');
});
