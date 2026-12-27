// Zips the built plugin as a GitHub release and the Logseq Marketplace expect it: one folder holding
// package.json, the icon, the README, the licence and dist/.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const staging = 'build/logseq-readmeliora';
rmSync('build', { recursive: true, force: true });
mkdirSync(staging, { recursive: true });
for (const file of ['icon.svg', 'README.md', 'LICENSE', 'dist']) cpSync(file, `${staging}/${file}`, { recursive: true });
// What is only for building the plugin is left out; its packages are in dist/.
const { scripts, dependencies, devDependencies, engines, ...manifest } = JSON.parse(readFileSync('package.json', 'utf8'));
writeFileSync(`${staging}/package.json`, `${JSON.stringify(manifest, null, '\t')}\n`);
execFileSync('zip', ['-r', '-q', resolve('build/logseq-readmeliora.zip'), 'logseq-readmeliora'], { cwd: 'build', stdio: 'inherit' });
console.log('build/logseq-readmeliora.zip');
