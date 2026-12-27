import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TEXT_WAITING } from '../core/library.ts';
import {
	LIBRARY_PROPERTIES,
	PAGE_PROPERTIES,
	joinBlock,
	libraryProperties,
	pageIsUntouched,
	pageProperties,
	planFullText,
	planPlaceholder,
	splitBlock,
	updatedProperties,
	type Block
} from '../src/blocks.ts';
import { SERVER, note } from './fixtures.ts';

test('a status property is only removed when the Item was deleted', () => {
	const page = note({ kind: 'page', key: 'page:x', status: null, read: null });
	const existing = updatedProperties('status:: library', pageProperties(page, SERVER)) ?? '';
	assert.match(existing, /status:: library/);
	const removed = updatedProperties('status:: library', pageProperties({ ...page, removed: true }, SERVER)) ?? '';
	assert.doesNotMatch(removed, /status::/);
});

test('a deleted Item keeps what its page said about it, but not its link and status', () => {
	const gone = note({ removed: true, title: 'Untitled', url: null, site: null, savedAt: null, labels: [], path: null, status: null, read: null, type: null, wordCount: null, highlights: [] });
	const page = joinBlock('', pageProperties(note({ title: 'Slow', url: 'https://a.example/x', labels: ['Work'], status: 'library', read: true }), SERVER));
	const after = splitBlock(updatedProperties(page, pageProperties(gone, SERVER)) ?? '').properties;
	assert.equal(after.get('full-title'), 'Slow');
	assert.equal(after.get('source'), 'https://a.example/x');
	assert.equal(after.get('labels'), 'Work');
	assert.equal(after.get('readmeliora-removed'), 'true');
	assert.ok(!after.has('readmeliora') && !after.has('status'));
});

const ownershipNotes = [
	note({ type: 'pdf', picture: 'https://x/y.jpg', wordCount: 0, read: true }),
	note({ url: null, site: null, savedAt: null, status: null, read: null, labels: [], path: null }),
	note({ status: 'archive' }),
	note({ removed: true, type: 'book', picture: 'https://x/y.jpg', wordCount: 3 }),
	note({ removed: true, highlights: [] })
];

test('every property a Library builder writes counts as the plugin’s', () => {
	for (const item of ownershipNotes) {
		// The link to the Highlight Page is the writer's to add.
		const page = libraryProperties(item, SERVER).set('highlights', '[[x]]');
		assert.ok(pageIsUntouched([{ uuid: 'p', content: joinBlock('', page), children: [] }]), [...page.keys()].join());
		// What a Highlight Page's block is kept to; `status` is handled apart, as it may be the user's.
		for (const name of pageProperties(item, SERVER).keys()) assert.ok(name === 'status' || PAGE_PROPERTIES.includes(name), name);
		for (const name of libraryProperties(item, SERVER).keys()) assert.ok(name === 'status' || LIBRARY_PROPERTIES.includes(name), name);
	}
});

const block = (content: string, children: Block[] = []): Block => ({ uuid: content, content, children });
const head = [...libraryProperties(note(), SERVER)].map(([name, value]) => `${name}:: ${value}`).join('\n');

test('a Library Page is untouched only as the plugin wrote it', () => {
	const paragraphs = ['one', 'two'];
	const parent = planFullText([], paragraphs).add ?? '';
	const text = block(parent, paragraphs.map((p) => block(p)));
	const waiting = block(planPlaceholder([], TEXT_WAITING).add ?? '');
	assert.ok(pageIsUntouched([block(head), text]));
	assert.ok(pageIsUntouched([block(`${head}\nhighlights:: [[x]]`), waiting, block('')]));
	assert.ok(!pageIsUntouched([block(head), text, block('mine')]));
	assert.ok(!pageIsUntouched([block(`${head}\nrating:: 5`), text]));
	assert.ok(!pageIsUntouched([block(head.replace('status:: inbox', 'status:: mine')), text]));
	assert.ok(!pageIsUntouched([block(head), block(`${parent}\nid:: 1`, text.children)]));
	assert.ok(!pageIsUntouched([block(head), block(parent, [block('one mine'), block('two')])]));
	assert.ok(!pageIsUntouched([block(head), block(waiting.content, [block('mine')])]));
	assert.ok(!pageIsUntouched([block('mine'), block(head)]));
});

test('a placeholder written on is left as the user’s when the text arrives', () => {
	const waiting = block(planPlaceholder([], TEXT_WAITING).add ?? '');
	assert.deepEqual(planPlaceholder([waiting], TEXT_WAITING), { remove: [], release: [], add: null });
	assert.deepEqual(planPlaceholder([waiting], null).remove, [waiting.uuid]);
	const written = block(`${waiting.content} mine`);
	assert.deepEqual(planPlaceholder([written], null).release, [{ uuid: written.uuid, content: `${TEXT_WAITING} mine` }]);
});
