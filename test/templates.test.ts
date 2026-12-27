import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOGSEQ_HIGHLIGHT_TEMPLATE, Renderer } from '../core/templates.ts';
import { SERVER, highlight, note } from './fixtures.ts';

test('the default Logseq block', () => {
	const renderer = new Renderer({}, LOGSEQ_HIGHLIGHT_TEMPLATE);
	assert.equal(
		renderer.highlight(highlight({ tags: ['a'], page: 4 }), note(), SERVER, null),
		`> A kettle takes its time.\n\nPage 4 · [Open in ReadMeliora](${SERVER}/app/library/abc?highlight=h1)\nTags: a`
	);
});
