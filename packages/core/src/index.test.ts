// SPDX-License-Identifier: LGPL-3.0-only
import { describe, it, expect } from 'vitest';
import { calculate } from './index.js';
describe('development boundary', () => {
  it('never fabricates salary results', () => {
    const result = calculate({ year: 2027, grossMonthly: '3500.00' });
    expect(result.status).toBe('not-implemented');
    expect(result.year).toBe(2027);
    expect(result).not.toHaveProperty('net');
  });
});
