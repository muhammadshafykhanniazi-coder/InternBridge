// How complete a student's profile is. Each item is worth the same share.
// Kept as a plain function so it is easy to unit test and to show on the dashboard.
const ITEMS = [
  { key: 'phone', label: 'Phone number', done: (p) => Boolean(p.phone) },
  { key: 'cnic', label: 'CNIC', done: (p) => Boolean(p.cnic) },
  { key: 'skills', label: 'At least 3 skills', done: (p) => Array.isArray(p.skills) && p.skills.length >= 3 },
  { key: 'cv', label: 'CV uploaded (PDF)', done: (p) => Boolean(p.cvFileKey) },
  { key: 'photo', label: 'Profile photo', done: (p) => Boolean(p.photoFileKey) },
];

function profileCompleteness(profile) {
  if (!profile) return { percent: 0, items: ITEMS.map(({ key, label }) => ({ key, label, done: false })) };
  const items = ITEMS.map(({ key, label, done }) => ({ key, label, done: done(profile) }));
  const percent = Math.round((items.filter((i) => i.done).length / items.length) * 100);
  return { percent, items };
}

module.exports = { profileCompleteness, COMPLETENESS_ITEMS: ITEMS.map((i) => i.key) };
