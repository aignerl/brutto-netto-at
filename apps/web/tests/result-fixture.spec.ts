// SPDX-License-Identifier: MIT
// Synthetic UI-only fixture, NOT a payroll expectation or published result.
import { test, expect } from '@playwright/test';
test('synthetic contract fixture renders every breakdown without overflow', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.route('**/src/adapter.ts', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const fixture = {
      status:'experimental', year:2026, ruleVersion:'synthetic-ui-fixture', currency:'EUR',
      monthly:{gross:'999999999.00', socialInsurance:'100.00',incomeTax:'200.00',net:'999999699.00'},
      specialPayments:{first:{gross:'999999999.00',socialInsurance:'100.00',incomeTax:'300.00',net:'999999599.00'},second:{gross:'999999999.00',socialInsurance:'100.00',incomeTax:'400.00',net:'999999499.00'}},
      annual:{gross:'13999999986.00',socialInsurance:'1400.00',incomeTax:'3100.00',net:'13999995486.00'},
      warnings:['Synthetische UI-Testdaten, keine Lohnberechnung.'],sources:[{title:'Testquelle',url:'https://example.org/'}]
    };
    await route.fulfill({response,body:source.replace(/import\s*\{\s*calculate\s*\}\s*from\s*["'][^"']+["'];?/,`const calculate = () => (${JSON.stringify(fixture)});`)});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'Netto berechnen'}).click();
  await expect(page.getByTestId('net-amount')).toContainText('999.999.699');
  const tabs=page.getByRole('group',{name:'Ergebniszeitraum'});
  await tabs.getByRole('button',{name:'13. Bezug',exact:true}).click();
  await expect(page.getByTestId('net-amount')).toContainText('999.999.599');
  await tabs.getByRole('button',{name:'14. Bezug',exact:true}).click();
  await expect(page.getByTestId('net-amount')).toContainText('999.999.499');
  await tabs.getByRole('button',{name:'Gesamtes Jahr'}).click();
  await expect(page.getByTestId('net-amount')).toContainText('13.999.995.486');
  await page.getByText('Regelwerk & Quellen').click();
  await expect(page.getByText('synthetic-ui-fixture')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  await page.screenshot({path:'test-results/synthetic-annual-390.png',fullPage:true});
});
