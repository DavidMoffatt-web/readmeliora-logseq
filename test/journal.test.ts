import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatJournalDate, journalDay } from '../src/journal-date.ts';

test('journal dates', () => {
	const date = new Date(2026, 11, 21);
	assert.equal(journalDay(date), 20261221);
	assert.equal(formatJournalDate(date, 'MMM do, yyyy'), 'Dec 21st, 2026');
	assert.equal(formatJournalDate(date, 'yyyy-MM-dd EEEE'), '2026-12-21 Monday');
	assert.equal(formatJournalDate(new Date(2026, 0, 12), 'do MMMM'), '12th January');
});
