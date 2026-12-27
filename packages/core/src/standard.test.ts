// SPDX-License-Identifier: LGPL-3.0-only
import { describe,it,expect } from 'vitest';
import { Decimal } from 'decimal.js';
import { calculate, type ExperimentalResult } from './index.js';
function result(grossMonthly:string,region:'vienna'|'other'='other') { const r=calculate({year:2026,grossMonthly,region}); expect(r.status).toBe('experimental'); return r as ExperimentalResult; }
describe('2026 component calculations (not independent payroll approval)',()=>{
 it('reproduces hand-derived 3500 standard components',()=>{
  const r=result('3500');
  expect(r.monthly).toEqual({gross:'3500.00',socialInsurance:'632.45',incomeTax:'406.72',net:'2460.83'});
  expect(r.specialPayments.first).toEqual({gross:'3500.00',socialInsurance:'597.45',incomeTax:'136.95',net:'2765.60'});
  expect(r.specialPayments.second.incomeTax).toBe('174.15');
 });
 it('uses the annual special SV ceiling chronologically, not two monthly caps',()=>{
  expect(result('8000').breakdown.specialInsuranceBases).toEqual(['8000.00','5860.00']);
  expect(result('12500').breakdown.specialInsuranceBases).toEqual(['12500.00','1360.00']);
 });
 it('models Wien only in ordinary housing contribution',()=>{
  const a=result('3500'),b=result('3500','vienna');
  expect(b.breakdown.monthlySocialInsurance.housing).toBe('26.25');
  expect(a.breakdown.monthlySocialInsurance.housing).toBe('17.50');
  expect(b.specialPayments).toEqual(a.specialPayments);
 });
 it.each([['2225','0.00'],['2225.01','22.25'],['2427','24.27'],['2427.01','48.54'],['2630','52.60'],['2630.01','77.59']])('ALV boundary %s', (g,expected)=>{
  expect(result(g).breakdown.monthlySocialInsurance.unemployment).toBe(expected);
 });
 it.each(['1999.99','12500.01','1000'])('rejects unimplemented ranges %s',grossMonthly=>{
  expect(calculate({year:2026,grossMonthly,region:'other'}).status).toBe('unsupported');
 });
 it('isolates Decimal settings from consuming applications',()=>{
  const before=Decimal.precision; Decimal.set({precision:3});
  try {expect(result('3500').monthly.net).toBe('2460.83');} finally {Decimal.set({precision:before});}
 });
 it('maintains monetary invariants across supported interval',()=>{
  for(let gross=2000;gross<=12500;gross+=137){
   const r=result(String(gross));
   const parts=[r.monthly,r.specialPayments.first,r.specialPayments.second,r.annual];
   for(const a of parts) expect(new Decimal(a.gross).minus(a.socialInsurance).minus(a.incomeTax).toFixed(2)).toBe(a.net);
   for(const key of ['gross','socialInsurance','incomeTax','net'] as const) expect(new Decimal(r.monthly[key]).mul(12).plus(r.specialPayments.first[key]).plus(r.specialPayments.second[key]).toFixed(2)).toBe(r.annual[key]);
  }
 });
});
