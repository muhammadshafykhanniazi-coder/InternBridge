const { bucketize } = require('../../src/services/analyticsService');
const { auditQuery } = require('../../src/validators/analytics.validators');

test('bucketize puts totals in 10-mark buckets, 100 in the last one', () => {
  const b = bucketize([0, 49.5, 50, 69, 70, 89.5, 90, 100]);
  expect(b.map((x) => x.count)).toEqual([2, 1, 1, 1, 1, 2]);
  expect(b.map((x) => x.label)).toEqual(['0-49', '50-59', '60-69', '70-79', '80-89', '90-100']);
});

test('audit query defaults and limits', () => {
  expect(auditQuery.parse({})).toMatchObject({ page: 1, limit: 25 });
  expect(auditQuery.safeParse({ limit: '500' }).success).toBe(false);
  expect(auditQuery.parse({ from: '2026-12-01' }).from).toBeInstanceOf(Date);
});
