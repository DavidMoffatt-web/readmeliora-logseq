import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import test from 'node:test';

test('no regular expression looks behind, as older versions of iOS cannot read it', () => {
	const files = globSync('{core,src}/**/*.ts');
	assert.ok(files.length > 10);
	assert.deepEqual(
		files.filter((file) => /\(\?<[=!]/.test(readFileSync(file, 'utf8'))),
		[]
	);
});
