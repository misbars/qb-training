// فحص صلاحيات المدرب على الخادم المحلي، بنداءاتٍ مباشرة لا بالواجهة:
// الواجهة ترشّح، والخادم هو الحَكَم، فالفحص يكلّمه كما يكلّمه متطفّل.
//
//   node scripts/dev-accounts.mjs && node scripts/dev-trainer-data.mjs
//   node scripts/check-trainer.mjs            ← والخادم يعمل على 8787
//
// يخرج برمز 1 عند أول بندٍ يسقط.
import { execFileSync } from 'node:child_process';
const BASE = process.env.BASE || 'http://localhost:8787';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) { console.error('للخادم المحلي وحده'); process.exit(1) }

let fails = 0;
const ok = (cond, label) => { console.log((cond ? '  ✓ ' : '  ✗ ') + label); if (!cond) fails++ };

async function login(email) {
  const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'dal-local' }) });
  if (!r.ok) throw new Error('تعذّر الدخول ' + email + ': ' + r.status);
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  const call = async (path, role, body) => {
    const res = await fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: { cookie, 'X-Role': role, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    return res.json();
  };
  return call;
}

const tr = await login('test3@qb.org.sa');
const snap = await tr('/api/data', 'trainer');
const ver = (col, id) => (snap.vers && snap.vers[col] && snap.vers[col][id]) || 0;

console.log('أ) المتدربون');
const en = snap.enrolls.filter(e => e.courseId === 'c1');
ok(en.length === 6 && en.every(e => e.userId), `أسماء المسجلين في دورته c1 تصله (${en.filter(e => e.userId).length}/6)`);
ok(en.filter(e => e.att).length === 4, 'حضور c1 يصله');
const otherEn = snap.enrolls.filter(e => e.courseId && e.courseId !== 'c1');
ok(otherEn.length > 0 && otherEn.every(e => !e.userId), 'تسجيلات دورات غيره بلا أسماء');
ok(snap.libenr.length > 0 && snap.libenr.every(e => e.libId === 'L4'), `تسجيلات دورته المسجلة L4 وحدها (${snap.libenr.length})`);
ok(snap.progress.every(p => ['L4a', 'L4b'].includes(p.lessonId)), 'تقدّم المشاهدة على دروسه وحدها');
ok(snap.readprog.length > 0 && snap.readprog.every(p => p.readingId === 'R1'), 'قرّاء مادته R1 وحدها');

console.log('ب) التعليقات');
const cms = snap.comments.map(c => c.id).sort();
ok(!cms.includes('cm_other_trainer'), 'تعليق دورة مدرب آخر (L1) لا يصله');
ok(['cm1', 'cm2', 'cm3'].every(id => cms.includes(id)), 'تعليقات برامجه تصله');
const anon = snap.comments.find(c => c.id === 'cm2');
ok(anon && !anon.userId, 'التعليق المجهول بلا هوية');
// الصفّ لا يصله، فيُقرأ من القاعدة المحلية كما هو، ولا يتغيّر فيه إلا الرد والحالة:
// فلا يُرفض لحقلٍ زائد، بل لأن التعليق ليس على برنامجه
const raw = JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command',
  "SELECT data FROM rows WHERE col='comments' AND id='cm_other_trainer'"], { stdio: ['ignore', 'pipe', 'ignore'] }).toString())[0].results[0].data;
const other = { ...JSON.parse(raw), status: 'answered', replies: [{ by: 'u_trainer1', text: 'رد متطفّل', at: new Date().toISOString() }] };
/* الصفّ الذي لا يصله يُعامَل كأنه غير موجود: لا تعارض يحمل إصداره ولا
   بياناته، فلا يُعرف وجوده بتجربة الإصدارات. ولا يُكتب فوقه بأي إصدار. */
const send = base => tr('/api/sync', 'trainer', { ops: [{ col: 'comments', id: 'cm_other_trainer', data: other, base }] }).then(r => (r.results || [])[0] || {});
const c0 = await send(0);
ok(c0.ok === false && c0.data == null && !c0.ver, 'الرفض لا يكشف تعليق المدرب الآخر ولا إصداره');
const res1 = await send(1);
ok(res1.ok === false && res1.data == null && !res1.ver, 'الرد على تعليق دورة مدرب آخر يُرفض بأي إصدار: ' + (res1.reason || JSON.stringify(res1)).slice(0, 60));
const kept = JSON.parse(JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command',
  "SELECT data FROM rows WHERE col='comments' AND id='cm_other_trainer'"], { stdio: ['ignore', 'pipe', 'ignore'] }).toString())[0].results[0].data);
ok(!(kept.replies || []).some(r => r.text === 'رد متطفّل'), 'تعليق المدرب الآخر لم يتغيّر');
const mine = snap.comments.find(c => c.id === 'cm3');
const r2 = await tr('/api/sync', 'trainer', { ops: [{ col: 'comments', id: 'cm3', data: { ...mine, status: mine.status === 'answered' ? 'in_progress' : 'answered' }, base: ver('comments', 'cm3') }] });
ok(((r2.results || [])[0] || {}).ok === true, 'تغيير حالة تعليق على برنامجه يُقبل');

console.log('ج) الدرجات والتقييمات');
const ts = snap.tests.filter(t => t.refId === 'c1');
ok(ts.length === 8 && ts.every(t => t.score > 0), `اختبارات c1 القبلية والبعدية تصله (${ts.length})`);
ok(snap.tests.every(t => ['c1', 'L4'].includes(t.refId)), 'لا اختبارات من برامج غيره');
ok(snap.attempts.length > 0 && snap.attempts.every(a => a.libId === 'L4' && !('answers' in a)), 'محاولات L4 بلا إجابات');
const sv = snap.surveys;
ok(sv.length > 0 && sv.every(s => ['c1', 'L4'].includes(s.refId)), `استبيانات برامجه وحدها (${sv.length})`);
ok(sv.every(s => !s.userId && !s.note && !/u_/.test(s.id)), 'الاستبيان بلا هوية صاحبه ولا ملاحظته');
const cp = snap.completions.filter(c => c.refId === 'L4');
ok(cp.length > 0 && cp.every(c => c.userId), 'إتمامات دورته المسجلة بأسمائها');

console.log('د) الموظف لم يتغيّر عليه شيء');
const emp = await login('test1@qb.org.sa');
const es = await emp('/api/data', 'employee');
ok(es.enrolls.filter(e => e.courseId === 'c1').every(e => !e.userId || e.userId === 'u_fahad'), 'الموظف لا يرى أسماء مسجلي c1');
ok(es.surveys.every(s => s.userId === 'u_fahad'), 'الموظف لا يرى استبيانات غيره');

console.log('هـ) ملفات المدربين');
const HIDE = ['exp', 'quals', 'email', 'phone', 'docs', 'mgrRatings'];
const bare = t => HIDE.every(k => !(k in t));
const t2e = es.trainers.find(t => t.id === 't2');
ok(es.trainers.length > 1 && es.trainers.every(bare), 'الموظف لا يستلم تقييم الإدارة ولا الوثائق ولا الجوال والبريد');
ok(t2e && t2e.name && t2e.title && t2e.bio && Array.isArray(t2e.cats), 'والدليل يبقى له: الاسم واللقب والنبذة والمجالات');
const tm = await login('test4@qb.org.sa');
const tms = await tm('/api/data', 'trainmgr');
// بعض الملفات بلا الحقل أصلًا (t_sulaiman من هجرة)، فيُفحص ما فيه بيانات
const t2m = tms.trainers.find(t => t.id === 't2');
ok(t2m && (t2m.mgrRatings || []).length > 0 && (t2m.docs || []).length > 0 && 'phone' in t2m, 'إدارة التدريب تستلم تقييماتها والوثائق والجوال');
const own = snap.trainers.find(t => t.id === 't1'), t2t = snap.trainers.find(t => t.id === 't2');
ok(own && 'mgrRatings' in own && 'docs' in own && 'quals' in own, 'المدرب يستلم ملفه كاملًا');
ok(t2t && bare(t2t), 'ولا يستلم تقييم مدرب آخر ولا بياناته الخاصة');

console.log(fails ? `\nسقط ${fails}` : '\nكلها نجحت');
process.exit(fails ? 1 : 0);
