// فحص قواعد الزيارات: كشف «جهات زارها الزملاء» ونوع الزيارة.
// التشغيل: node scripts/test-visits.mjs
import { readFilter, authorize } from '../src/rules.js';

let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('✗', m) } else console.log('✓', m) };

const emp = id => ({ user: { id, roles: ['employee'] }, role: 'employee' });
const ctx = { team: () => [], isComm: () => false, commOn: () => false, commOnFor: () => false, salt: 's' };
const full = st => ({
  id: 'vs_1', userId: 'u_a', status: st, org: 'جمعية مكنون', kind: 'org', date: '2026-11-02', demo: false,
  place: 'الرياض', goals: 'هدف سري', people: 'فلان', topics: 'محاور', results: 'نتائج', recs: 'توصيات',
  mgrNote: 'ملاحظة الرئيس', attach: ['f_1'], decisions: [{ action: 'approve', note: 'ملاحظة', by: 'u_m' }],
  statusLog: [{ by: 'u_m' }], durMin: 90, start: '09:00', end: '10:30', at: '2026-10-01T00:00:00Z'
});

// ١) زميل يرى المعتمد والمنفّذ والمغلق بأربعة حقول فقط
for (const st of ['approved', 'reported', 'closed']) {
  const o = readFilter(emp('u_b'), 'visits', full(st), ctx);
  ok(o && Object.keys(o).sort().join() === ['date', 'demo', 'id', 'kind', 'org', 'userId'].join(), `زميل يرى «${st}» بالجهة والنوع والزائر والتاريخ فقط`);
  const leaked = ['goals', 'place', 'people', 'topics', 'results', 'recs', 'mgrNote', 'attach', 'decisions', 'statusLog', 'durMin', 'start', 'end', 'status']
    .filter(k => o && k in o);
  ok(!leaked.length, `«${st}»: لا تقرير ولا هدف ولا ملاحظات ولا مرفقات${leaked.length ? ' — تسرّب: ' + leaked : ''}`);
}
// ٢) ما لم يُعتمد لا يصل
for (const st of ['draft', 'pending_comm', 'pending_lm', 'submitted', 'returned', 'rejected'])
  ok(readFilter(emp('u_b'), 'visits', full(st), ctx) === null, `زميل لا يرى «${st}»`);
// ٣) صاحبها يراها كاملة
ok(readFilter(emp('u_a'), 'visits', full('closed'), ctx).goals === 'هدف سري', 'صاحب الزيارة يراها كاملة');
// ٤) الرئيس المباشر لفريقه كاملة
ok(readFilter({ user: { id: 'u_m' }, role: 'linemgr' }, 'visits', full('approved'), { ...ctx, team: () => ['u_a'] }).goals === 'هدف سري', 'الرئيس يرى زيارة فريقه كاملة');

// ٥) نوع الزيارة
const mk = (kind, status) => ({ id: 'vs_2', userId: 'u_a', status, org: 'جهة', kind, decisions: [{ action: 'submit' }] });
ok(authorize(emp('u_a'), 'visits', null, mk('org', 'pending_lm'), false, ctx) === true, 'إرسال «زيارة جهة» مقبول');
ok(authorize(emp('u_a'), 'visits', null, mk('expert', 'pending_lm'), false, ctx) === true, 'إرسال «زيارة خبير» مقبول');
ok(authorize(emp('u_a'), 'visits', null, mk(undefined, 'pending_lm'), false, ctx) !== true, 'الإرسال بلا نوع مرفوض');
ok(authorize(emp('u_a'), 'visits', null, mk('trip', 'pending_lm'), false, ctx) !== true, 'نوعٌ غير معروف مرفوض');
ok(authorize(emp('u_a'), 'visits', null, mk(undefined, 'draft'), false, ctx) === true, 'المسوّدة تُحفظ بلا نوع');
ok(authorize(emp('u_a'), 'visits', mk(undefined, 'returned'), mk(undefined, 'pending_lm'), false, ctx) !== true, 'إعادة الإرسال بلا نوع مرفوضة');

console.log(bad ? `\n${bad} فشل` : '\nكلها سليمة');
process.exit(bad ? 1 : 0);
