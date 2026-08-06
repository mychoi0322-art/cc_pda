import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dateRangeForView } from './schedule-filters.js';

test('dateRangeForView builds today, week, and month UTC ranges', () => {
  const now = new Date('2026-08-06T12:00:00.000Z');

  assert.deepEqual(dateRangeForView('today', now), {
    from: '2026-08-06',
    to: '2026-08-07',
  });
  assert.deepEqual(dateRangeForView('week', now), {
    from: '2026-08-06',
    to: '2026-08-13',
  });
  assert.deepEqual(dateRangeForView('month', now), {
    from: '2026-08-01',
    to: '2026-09-01',
  });
});
