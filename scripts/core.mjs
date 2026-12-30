// Replaces core/ and its lint rules with the newest ones from the Obsidian plugin's repository, where they are kept and tested.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const from = mkdtempSync(join(tmpdir(), 'readmeliora-core-'));
execFileSync('git', ['clone', '-q', '--depth', '1', 'https://github.com/DavidMoffatt-web/readmeliora-obsidian', from], { stdio: 'inherit' });
for (const folder of ['core', 'test/lint']) {
	rmSync(folder, { recursive: true });
	cpSync(join(from, folder), folder, { recursive: true });
}
rmSync(from, { recursive: true });
execFileSync('git', ['status', '--short', 'core', 'test/lint'], { stdio: 'inherit' });
