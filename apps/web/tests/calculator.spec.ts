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
    await page.getByLabel('Bundesland des Beschäftigungsorts').selectOption('tyrol');
    await page.getByLabel('Monatliches Bruttogehalt').fill('3500');
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.locator('.small-badge')).toHaveText('2027 · experimentell');
    const net2027 = await page.getByTestId('net-amount').textContent();
    // Low income 2027 needs the employment start; the core refuses to guess.
    await page.getByLabel('Monatliches Bruttogehalt').fill('2400');
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.getByRole('heading', {name:'Berechnung nicht möglich'})).toBeVisible();
    await expect(page.getByText('employmentStart', {exact:false})).toBeVisible();
    await expect(page.getByTestId('net-amount')).toHaveCount(0);
    await page.getByLabel('Beginn des Dienstverhältnisses').selectOption('from-2027-01-01');
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.getByTestId('net-amount')).toBeVisible();
    // Disputed ALV band for new 2027 employments: honest refusal with a readable reason, no amounts.
    await page.getByLabel('Monatliches Bruttogehalt').fill('2600');
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.getByRole('heading', {name:'Noch nicht verfügbar'})).toBeVisible();
    await expect(page.getByText('nicht eindeutig geklärt', {exact:false})).toBeVisible();
    await expect(page.getByTestId('net-amount')).toHaveCount(0);
    await page.getByLabel('Beginn des Dienstverhältnisses').selectOption('on-or-before-2026-12-31');
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.getByTestId('net-amount')).toBeVisible();
    // Details: a child for part of the year produces differing months.
    await page.getByLabel('Monatliches Bruttogehalt').fill('3500');
    await page.locator('summary', {hasText:'Weitere Faktoren'}).click();
    await page.getByRole('button', {name:'Kind hinzufügen'}).click();
    await page.getByLabel('Kind 1: Anteil').selectOption('0.75');
    await page.getByLabel('Kind 1 unter 18 von').selectOption('7');
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.getByRole('heading', {name:'Monate mit unterschiedlichem Ergebnis'})).toBeVisible();
    await expect(page.getByRole('cell', {name:'Jul–Dez'})).toBeVisible();
    await expect(page.getByText('Familienbonus 75/25', {exact:false})).toBeVisible();
    await expect(page.getByTestId('net-amount')).toHaveText(net2027!);
    await page.getByRole('button', {name:'Kind 1 entfernen'}).click();
    // 75/25 is not available in 2026: the option disappears and resets.
    await page.getByLabel('Berechnungsjahr').selectOption('2026');
    await page.getByRole('button', {name:'Kind hinzufügen'}).click();
    await expect(page.getByLabel('Kind 1: Anteil').locator('option')).toHaveCount(2);
    await page.getByRole('button', {name:'Kind 1 entfernen'}).click();
    await page.getByLabel('Sachbezug pro Monat (bewertet)').fill('1.000,00');
    await page.getByRole('button', {name:'Netto berechnen'}).click();
    await expect(page.getByRole('alert')).toContainText('Sachbezug und Freibetrag');
    await page.getByLabel('Sachbezug pro Monat (bewertet)').fill('');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
    await page.screenshot({path:`test-results/details-${viewport.width}.png`, fullPage:true});
    await page.reload();
    await expect(page.getByLabel('Berechnungsjahr')).toHaveValue('2026');
    await expect(page.getByTestId('net-amount')).toHaveCount(0);
    expect(await page.evaluate(() => ({local:localStorage.length, session:sessionStorage.length}))).toEqual({local:0,session:0});
  });
}
