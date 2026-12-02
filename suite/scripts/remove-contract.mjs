// Remove contract: `node scripts/remove-contract.mjs --contract <id>`. Runs only after a person approves its delete
// gate. Deletes contracts/<id>/ (the original, its versions, review and redlines), the contract's issues and
// obligations rows, and its row. The app's History can't bring the files back.
import { existsSync, rmSync } from 'node:fs';
import { args, change, done, fail, inside, records } from '../lib/desk.mjs';

const { contract } = args();
if (!contract || !/^[a-z0-9][a-z0-9-]*$/.test(contract)) fail('Give the contract to remove, such as --contract acme-msa.');
const rows = records();
const row = (rows.contracts ?? []).find((item) => item.id === contract);
const dir = `contracts/${contract}`;
if (!row && !existsSync(dir)) fail(`There's no contract "${contract}".`);

const issues = (rows.issues ?? []).filter((issue) => issue.contract === contract);
const obligations = (rows.obligations ?? []).filter((item) => item.contract === contract);
if (existsSync(dir)) rmSync(inside(dir, { under: 'contracts' }), { recursive: true, force: true });
for (const issue of issues) change('issues', 'delete', issue.id);
for (const item of obligations) change('obligations', 'delete', item.id);
if (row) change('contracts', 'delete', contract);
done(`Removed ${row?.title ?? contract}, with ${issues.length} issue${issues.length === 1 ? '' : 's'} and ${obligations.length} obligation${obligations.length === 1 ? '' : 's'}.`, { contract });
