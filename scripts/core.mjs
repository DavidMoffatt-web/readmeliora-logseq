// Replaces core/ with the newest one from the Obsidian plugin's repository, where it is kept and tested.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const from = mkdtempSync(join(tmpdir(), 'readmeliora-core-'));
execFileSync('git', ['clone', '-q', '--depth', '1', 'https://github.com/DavidMoffatt-web/readmeliora-notes-plugins', from], { stdio: 'inherit' });
rmSync('core', { recursive: true });
cpSync(join(from, 'core'), 'core', { recursive: true });
rmSync(from, { recursive: true });
execFileSync('git', ['status', '--short', 'core'], { stdio: 'inherit' });
