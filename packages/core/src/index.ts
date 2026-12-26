// SPDX-License-Identifier: LGPL-3.0-only
/** Explicit development contract. No payroll rules are implemented. */
export interface CalculationRequest { year: number; grossMonthly: string }
export interface UnsupportedResult {
  status: 'not-implemented';
  year: number;
  message: string;
}
export function calculate(request: CalculationRequest): UnsupportedResult {
  return { status: 'not-implemented', year: request.year,
    message: 'No validated payroll calculation is implemented.' };
}
