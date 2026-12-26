// SPDX-License-Identifier: MIT
import { existsSync, readFileSync } from 'node:fs';
for (const path of ['LICENSE','LICENSES/MIT.txt','LICENSES/LGPL-3.0-only.txt','LICENSES/GPL-3.0-only.txt','CONTRIBUTING.md','DCO','.github/CODEOWNERS']) {
  if (!existsSync(path) || readFileSync(path,'utf8').trim().length < 10) throw new Error(`Missing policy file: ${path}`);
}
console.log('Project policy files present. This is not a legal or payroll validation.');
