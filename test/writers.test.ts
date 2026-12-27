// The writer driven by the sync, over an in-memory graph.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { Client } from '../core/client.ts';
import { TEXT_WAITING, textPathFor } from '../core/library.ts';
import { runSync, type NoteWriter, type Progress, type SyncOptions } from '../core/sync.ts';
import type { SyncedNote } from '../core/types.ts';
import type { Settings } from '../src/settings.ts';
import { highlight, note } from './fixtures.ts';
import { fakeGraph } from './fakes/logseq.ts';

registerHooks({
	resolve(specifier, context, next) {
		if (specifier === '@logseq/libs') return { url: 'data:text/javascript,', shortCircuit: true };
		return next(specifier, context);
	}
});
const { GraphWriter } = await import('../src/graph-writer.ts');

const article = (changes: Partial<SyncedNote> = {}) =>
	note({ key: 'item:a', textPath: textPathFor('item:a'), textVersion: 'v1', ...changes });
const plain = (changes: Partial<SyncedNote> = {}) => article({ highlights: [], ...changes });
const gone = (highlights = 0) =>
	article({ removed: true, title: 'Untitled', url: null, site: null, savedAt: null, status: null, read: null, labels: [], path: null, textPath: null, textVersion: null, highlights: highlights ? [highlight()] : [] });

/** A server whose feed is whatever was last put in `feed`. */
function server() {
	const state = { feed: [] as SyncedNote[], text: 'First text.', fetched: 0, offline: false };
	const client = {
		highlights: async () => ({ full: false, hasMore: false, cursor: 'c', notes: state.feed }),
		note: async (key: string) => state.feed.find((n) => n.key === key) ?? null,
		itemText: async () => {
			if (state.offline) {
				const { ApiError } = await import('../core/client.ts');
				throw new ApiError('offline', 0);
			}
			state.fetched += 1;
			return { text: { id: 'a', title: 't', url: null, markdown: state.text, updatedAt: null, truncated: false }, etag: '' };
		}
	} as unknown as Client;
	return { state, client };
}

function syncer(writer: () => NoteWriter | Promise<NoteWriter>, client: Client) {
	let progress: Progress = { cursor: '', pendingText: [], texts: [], failed: [], scope: '' };
	return async (changes: Partial<SyncOptions> = {}) =>
		runSync({
			client,
			writer: await writer(),
			filter: { labels: [], onlyWithNotes: false },
			...progress,
			highlights: true,
			fullText: false,
			allItems: true,
			save: async (next) => void (progress = next),
			...changes
		});
}

function logseqApp(changes: Partial<Settings> = {}) {
	const graph = fakeGraph();
	Object.assign(globalThis, { logseq: graph.api });
	const { state, client } = server();
	const settings: Settings = {
		server: 'https://readmeliora.com',
		folder: 'ReadMeliora',
		highlights: true,
		syncMinutes: 0,
		deletedHighlights: 'remove',
		filter: { labels: [], onlyWithNotes: false },
		fullText: false,
		allItems: true,
		dailyNote: false,
		templates: { name: '', header: '', highlight: '' },
		...changes
	};
	const sync = syncer(() => GraphWriter.open(settings, 'g', () => {}), client);
	const library = 'ReadMeliora/Library/On slow mornings';
	const highlightPage = 'ReadMeliora/Highlights/On slow mornings';
	const blocks = (name = library) => graph.page(name)?.blocks ?? [];
	const all = (name = library) => JSON.stringify(blocks(name));
	return { graph, state, sync, library, highlightPage, blocks, all };
}

test('a Library Page waits for its text, is filled, linked, and refilled on a new version', async () => {
	const l = logseqApp();
	l.state.offline = true;
	l.state.feed = [article()];
	await l.sync();
	assert.match(l.blocks()[1].content, /^readmeliora-placeholder:: [0-9a-f]{8}\nThe text has not been fetched/);
	assert.match(l.blocks()[0].content, /highlights:: \[\[ReadMeliora\/Highlights\/On slow mornings\]\]/);
	assert.match(l.blocks(l.highlightPage)[0].content, /full-text:: \[\[ReadMeliora\/Library\/On slow mornings\]\]/);
	l.state.offline = false;
	await l.sync();
	assert.deepEqual(l.blocks().map((block) => block.content.split('\n').at(-1)), [l.blocks()[0].content.split('\n').at(-1), 'Full text']);
	assert.equal(l.blocks()[1].children[0].content, 'First text.');
	await l.sync();
	assert.equal(l.state.fetched, 1);
	l.state.text = 'Second text.';
	l.state.feed = [article({ textVersion: 'v2' })];
	await l.sync();
	assert.equal(l.blocks().length, 2);
	assert.equal(l.blocks()[1].children[0].content, 'Second text.');
});

test('a deleted Item’s page is deleted unless the user wrote on it', async () => {
	const l = logseqApp();
	l.state.feed = [article()];
	await l.sync();
	l.state.feed = [gone(1)];
	await l.sync();
	assert.equal(l.graph.page(l.library), undefined);
	assert.doesNotMatch(l.all(l.highlightPage), /full-text/);

	const own = logseqApp();
	own.state.feed = [plain()];
	await own.sync();
	await own.graph.Editor.appendBlockInPage(own.library, 'mine');
	own.state.feed = [gone()];
	await own.sync();
	assert.match(own.all(), /mine/);
	assert.match(own.blocks()[0].content, /status:: deleted/);
	assert.doesNotMatch(own.blocks()[0].content, /readmeliora-text-id/);

	const kept = logseqApp({ deletedHighlights: 'keep' });
	kept.state.offline = true;
	kept.state.feed = [plain()];
	await kept.sync();
	kept.state.feed = [gone()];
	await kept.sync();
	assert.match(kept.blocks()[0].content, /readmeliora-text-id[\s\S]*status:: deleted/);
	assert.match(kept.blocks()[1].content, /Deleted in ReadMeliora/);
});

test('the user’s own status property is left as it is', async () => {
	const l = logseqApp();
	l.state.feed = [article()];
	await l.sync();
	const [first] = l.blocks();
	await l.graph.Editor.updateBlock(first.uuid, first.content.replace('status:: inbox', 'status:: to quote'));
	l.state.feed = [article({ read: true })];
	await l.sync();
	assert.match(l.blocks()[0].content, /status:: to quote/);
	assert.match(l.blocks(l.highlightPage)[0].content, /status:: library/);
});

/** Swaps a fake's method for one that fails, until the returned function puts it back. */
function breaking<T extends object>(target: T, name: keyof T): () => void {
	const real = target[name];
	target[name] = (async () => {
		throw new Error('boom');
	}) as T[keyof T];
	return () => void (target[name] = real);
}

test('a page left without its properties is taken over, and counts as made', async () => {
	const l = logseqApp();
	l.state.feed = [article()];
	const mend = breaking(l.graph.Editor, 'appendBlockInPage');
	assert.equal((await l.sync()).failed, 1);
	mend();
	const result = await l.sync();
	assert.deepEqual([result.failed, result.created], [0, 2]);
	assert.deepEqual([...l.graph.pages.values()].map((page) => page.name).sort(), [l.highlightPage, l.library]);
	assert.match(l.blocks()[0].content, /readmeliora-text-id:: item:a/);
});

test('a page with only empty blocks is taken over, one with anything on it is not', async () => {
	const blank = logseqApp();
	await blank.graph.Editor.createPage(blank.library);
	await blank.graph.Editor.appendBlockInPage(blank.library, '');
	blank.state.feed = [plain()];
	await blank.sync();
	assert.equal(blank.graph.pages.size, 1);
	assert.match(blank.blocks()[0].content, /readmeliora-text-id:: item:a/);

	for (const nested of [false, true]) {
		const own = logseqApp();
		await own.graph.Editor.createPage(own.library);
		const block = await own.graph.Editor.appendBlockInPage(own.library, nested ? '' : 'mine');
		if (nested) await own.graph.Editor.insertBlock(block.uuid, 'mine', { sibling: false, before: false });
		own.state.feed = [plain()];
		await own.sync();
		assert.equal(own.blocks().length, 1);
		assert.ok(own.graph.page(`${own.library} 2`));
	}
});

test('text that could not be added is written again, and the placeholder stays until then', async () => {
	// Failing outright, and adding nothing without saying so.
	for (const silent of [false, true]) {
		const l = logseqApp();
		l.state.feed = [article()];
		const real = l.graph.Editor.insertBatchBlock;
		l.graph.Editor.insertBatchBlock = async () => {
			if (!silent) throw new Error('boom');
		};
		assert.equal((await l.sync()).waiting, 1);
		assert.ok(l.all().includes(TEXT_WAITING));
		l.graph.Editor.insertBatchBlock = real;
		l.state.feed = [];
		assert.equal((await l.sync()).waiting, 0);
		assert.equal(l.blocks().length, 2);
		assert.equal(l.blocks()[1].children[0].content, 'First text.');
		assert.ok(!l.all().includes(TEXT_WAITING));
	}
});

test('text added only in part is written again whole', async () => {
	const l = logseqApp();
	l.state.text = 'One.\n\nTwo.\n\nThree.';
	l.state.feed = [article()];
	const real = l.graph.Editor.insertBatchBlock;
	l.graph.Editor.insertBatchBlock = async (uuid, batch) => {
		await real(uuid, batch.slice(0, 1));
		throw new Error('boom');
	};
	assert.equal((await l.sync()).waiting, 1);
	l.graph.Editor.insertBatchBlock = real;
	await l.sync();
	assert.equal(l.blocks().length, 2);
	assert.deepEqual(l.blocks()[1].children.map((block) => block.content), ['One.', 'Two.', 'Three.']);
	assert.ok(!l.all().includes(TEXT_WAITING));
});

test('text the user changed is not fetched again, and is kept beside a newer one', async () => {
	const l = logseqApp();
	l.state.feed = [article()];
	await l.sync();
	await l.graph.Editor.updateBlock(l.blocks()[1].children[0].uuid, 'mine');
	await l.sync();
	assert.equal(l.state.fetched, 1);
	l.state.text = 'Second text.';
	l.state.feed = [article({ textVersion: 'v2' })];
	await l.sync();
	assert.deepEqual(l.blocks().slice(1).map((block) => block.children[0].content), ['mine', 'Second text.']);
});

test('An empty text becomes a link, and is fetched once', async () => {
	const link = '[Open in ReadMeliora](https://readmeliora.com/app/library/a)';
	const l = logseqApp();
	l.state.text = '';
	l.state.feed = [article()];
	await l.sync();
	await l.sync();
	assert.equal(l.state.fetched, 1);
	assert.equal(l.blocks()[1].children[0].content, link);
	assert.ok(!l.all().includes(TEXT_WAITING));
	l.state.text = 'Now there is text.';
	l.state.feed = [article({ textVersion: 'v2' })];
	await l.sync();
	assert.equal(l.blocks().length, 2);
	assert.equal(l.blocks()[1].children[0].content, 'Now there is text.');
});

test('nothing is written once the graph is switched, even mid page', async () => {
	const writes = ['createPage', 'deletePage', 'appendBlockInPage', 'insertBlock', 'insertBatchBlock', 'updateBlock', 'removeBlock'] as const;
	// The graph changes after each write in turn, through making, updating and deleting pages.
	const steps = [
		[article({ highlights: ['h1', 'h2'].map((id) => highlight({ id })) })],
		[article({ read: true, textVersion: 'v2', highlights: [highlight({ id: 'h2', note: 'n' })] })],
		[gone(1)]
	];
	let switched = 0;
	for (let limit = 1; limit === 1 || switched === limit - 1; limit += 1) {
		const l = logseqApp();
		let count = 0;
		let late = 0;
		l.graph.api.App.getCurrentGraph = async () => ({ url: count < limit ? 'g' : 'other' });
		for (const name of writes) {
			const real = l.graph.Editor[name] as (...args: unknown[]) => Promise<unknown>;
			Object.assign(l.graph.Editor, {
				[name]: async (...args: unknown[]) => {
					if (count >= limit) late += 1;
					count += 1;
					return real(...args);
				}
			});
		}
		for (const [index, feed] of steps.entries()) {
			l.state.feed = feed;
			l.state.text = `Text ${index}.`;
			await l.sync().catch((cause: Error) => assert.match(cause.message, /graph was changed/));
		}
		assert.equal(late, 0, `after write ${limit}`);
		switched = Math.min(count, limit);
	}
});
