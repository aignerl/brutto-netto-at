// SPDX-License-Identifier: MIT
import { calculate } from '../../dist/index.js';
// Run npm run build first. No server, browser or network required.
const result = calculate({ year: 2026, grossMonthly: process.argv[2] ?? '3500.00', region: 'other' });
console.log(JSON.stringify(result, null, 2));
if (result.status !== 'experimental') process.exitCode = 1;
