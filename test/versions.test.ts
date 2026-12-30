import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const version = (name: string) => (JSON.parse(readFileSync(name, 'utf8')) as Record<string, string>).version;

test('package.json and package-lock.json name the same version', () => {
	assert.equal(version('package-lock.json'), version('package.json'));
});
