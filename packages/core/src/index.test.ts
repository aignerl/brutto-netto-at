// SPDX-License-Identifier: LGPL-3.0-only
import { describe, it, expect } from 'vitest';
import { calculate } from './index.js';
const input = { year: 2026, grossMonthly: '3500.00', region: 'other' as const };
describe('public calculation boundary', () => {
  it('supports an explicitly experimental 2026 standard case', () => {
    expect(calculate(input).status).toBe('experimental');
  });
  it('rejects unverified years instead of falling back', () => {
    const result = calculate({ ...input, year: 2027 });
    expect(result.status).toBe('unsupported');
    expect(result).not.toHaveProperty('monthly');
  });
  it.each(['', '-1', 'Infinity', 'NaN', '1e100', '3,500', '0', '3500.001'])('rejects invalid amount %s', (grossMonthly) => {
    expect(calculate({ ...input, grossMonthly }).status).toBe('invalid');
  });
  it('rejects invalid runtime regions', () => {
    expect(calculate({ ...input, region: 'unknown' as 'other' }).status).toBe('invalid');
  });
  it('does not silently ignore unsupported fields', () => {
    expect(calculate({ ...input, children: 2 } as typeof input).status).toBe('invalid');
  });
});
