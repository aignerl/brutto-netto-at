// SPDX-License-Identifier: MIT
import { test, expect } from '@playwright/test';
for (const viewport of [{ width: 1440, height: 1100 }, { width: 390, height: 844 }]) {
  test(`calculator workflow ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Vom Brutto zum Netto.' })).toBeVisible();
    await page.getByLabel('Monatliches Bruttogehalt').fill('3500,50');
    await page.getByRole('button', { name: 'Netto berechnen' }).click();
    // The full core is developed independently; both explicit unsupported and
    // experimental are honest states, but an invalid/error response is not.
    await expect(page.getByText('Berechnung nicht möglich', {exact:true})).toHaveCount(0);
    const tabs = page.getByRole('group', {name:'Ergebniszeitraum'});
    if (await tabs.count()) {
      const monthly = await page.getByTestId('net-amount').textContent();
      await tabs.getByRole('button', {name:'Gesamtes Jahr'}).click();
      await expect(page.getByTestId('net-amount')).not.toHaveText(monthly!);
      await tabs.getByRole('button', {name:'13. Bezug', exact:true}).click();
      await tabs.getByRole('button', {name:'14. Bezug', exact:true}).click();
      await tabs.getByRole('button', {name:'Laufender Monat', exact:true}).click();
    } else await expect(page.getByRole('heading', {name:'Noch nicht verfügbar'})).toBeVisible();
    await page.screenshot({path:`test-results/result-${viewport.width}.png`, fullPage:true});
    await page.getByLabel('Monatliches Bruttogehalt').fill('3.500,00');
    await expect(page.getByTestId('net-amount')).toHaveCount(0);
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.getByRole('alert')).toContainText('Keine Tausendertrennzeichen');
    await page.getByLabel('Berechnungsjahr').selectOption('2027');
    await page.getByLabel('Monatliches Bruttogehalt').fill('3500');
    await page.getByRole('button', {name:'Verfügbarkeit prüfen'}).click();
    await expect(page.getByRole('heading', {name:'Noch nicht verfügbar'})).toBeVisible();
    await expect(page.getByTestId('net-amount')).toHaveCount(0);
    await page.getByText('Weitere Faktoren', {exact:false}).first().click();
    await expect(page.getByLabel('Kinder und Familienentlastungen')).toBeDisabled();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
    await page.screenshot({path:`test-results/unsupported-${viewport.width}.png`, fullPage:true});
    await page.reload();
    await expect(page.getByLabel('Berechnungsjahr')).toHaveValue('2026');
    await expect(page.getByTestId('net-amount')).toHaveCount(0);
    expect(await page.evaluate(() => ({local:localStorage.length, session:sessionStorage.length}))).toEqual({local:0,session:0});
  });
}
