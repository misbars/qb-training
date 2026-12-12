// بيانات متدربين لبرامج «تجربة ٣» (المدرب t1) على القاعدة المحلية وحدها.
//
//   node scripts/dev-trainer-data.mjs     ← بعد dev-accounts.mjs
//
// البذرة تسجّل ستةً في دورته الحضورية c1 بلا حضورٍ ولا اختبارات ولا
// استبيانات، ولا أحد في دورته المسجلة L4 ولا مادته R1. فكانت أعمدة
// «قبلي/بعدي/الرضا» في لوحة المدرب «—» دائمًا، لا يُعرف أهي فارغة أم
// محجوبة. هذا يملؤها بأرقامٍ تُرى، ويضع تعليقًا على دورة مدربٍ آخر (L1)
// ليُفحص أن المدرب لا يراه ولا يردّ عليه.
//
// لا وضعَ للتجربة ولا للإنتاج: --local مكتوبةٌ في الأمر نفسه.
import { execFileSync } from 'node:child_process';

if (process.argv.length > 2) { console.error('لا وسائط لهذا الملف'); process.exit(1) }

const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const at = new Date().toISOString();
const d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const sql = [];
const put = o => {
  const [col, row] = o;
  sql.push(`UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq';`,
    `INSERT INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES(${q(col)},${q(row.id)},${q(JSON.stringify({ demo: true, ...row }))},1,(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),0,${q(at)},'dev-trainer-data')
     ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, ver=rows.ver+1, seq=excluded.seq, deleted=0, at=excluded.at, by=excluded.by;`);
};
const merge = (col, id, set) => sql.push(`UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq';`,
  `UPDATE rows SET data=json_set(data,${set}), ver=ver+1, seq=(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'), at=${q(at)}, by='dev-trainer-data' WHERE col=${q(col)} AND id=${q(id)};`);

// الدورة الحضورية c1: حضورٌ واختبارٌ قبلي وبعدي واستبيان
const C1 = [['u_khalid', 48, 86, 5], ['u_munira', 55, 92, 4], ['u_rakan', 40, 74, 4], ['u_saud', 62, 81, null]];
for (const [u, pre, post, rate] of C1) {
  merge('enrolls', `en_${u}_c1`, `'$.att',json('true'),'$.status','completed'`);
  put(['tests', { id: `ts_pre_${u}_c1`, userId: u, ref: 'c', refId: 'c1', kind: 'pre', score: pre, at: d(-20) }]);
  put(['tests', { id: `ts_post_${u}_c1`, userId: u, ref: 'c', refId: 'c1', kind: 'post', score: post, at: d(-19) }]);
  put(['completions', { id: `cp_${u}_c1`, userId: u, kind: 'c', refId: 'c1', date: d(-19), hours: 6, cert: '' }]);
  if (rate) put(['surveys', { id: `sv_${u}_c1`, userId: u, ref: 'c', refId: 'c1', at: d(-18), content: rate, trainer: 5, org: rate, relevance: 4, apply: rate, note: 'ملاحظة خاصة من المتدرب' }]);
}

// الدورة المسجلة L4 (درسان، 15 ثانية لكلٍّ): تسجيل وتقدّم ومحاولات
const L4 = [['u_khalid', 2, [60, 85]], ['u_hind', 2, [90]], ['u_fahad', 1, []]];
for (const [u, lessons, scores] of L4) {
  put(['libenr', { id: `le_${u}_L4`, userId: u, libId: 'L4', at: d(-15) + 'T09:00:00Z' }]);
  ['L4a', 'L4b'].slice(0, lessons).forEach(l =>
    put(['progress', { id: `${u}|${l}`, userId: u, lessonId: l, watched: [[0, 15]], pos: 15, max: 15, dur: 15, plays: 1, updated: d(-10) + 'T10:00:00Z' }]));
  scores.forEach((s, i) => put(['attempts', { id: `at_${u}_L4_${i}`, userId: u, libId: 'L4', kind: 'post', n: i + 1, score: s, passed: s >= 70, at: d(-9 + i), answers: [{ q: 'سؤال', a: 'إجابة المتدرب' }] }]));
  if (scores.some(s => s >= 70)) {
    put(['tests', { id: `ts_l_${u}_L4`, userId: u, ref: 'l', refId: 'L4', kind: 'post', score: Math.max(...scores), at: d(-8) }]);
    put(['completions', { id: `cp_${u}_L4`, userId: u, kind: 'l', refId: 'L4', date: d(-8), hours: 1, cert: '' }]);
    put(['surveys', { id: `sv_${u}_L4`, userId: u, ref: 'l', refId: 'L4', at: d(-8), content: 4, trainer: 5, org: 4, relevance: 5, apply: 4, note: '' }]);
  }
}

// المادة المقروءة R1: قارئان، أحدهما أتمّ
put(['readprog', { id: 'u_khalid|R1', userId: 'u_khalid', readingId: 'R1', pages: Object.fromEntries(Array.from({ length: 54 }, (_, i) => [i + 1, 30])), last: 54, quiz: {}, tries: [], done: true, doneAt: d(-5) + 'T12:00:00Z', startedAt: d(-12) + 'T12:00:00Z' }]);
put(['readprog', { id: 'u_munira|R1', userId: 'u_munira', readingId: 'R1', pages: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i + 1, 30])), last: 20, quiz: {}, tries: [], done: false, doneAt: null, startedAt: d(-6) + 'T12:00:00Z' }]);

// تعليقٌ على دورة مدربٍ آخر (L1 للمدرب t5): لا يراه «تجربة ٣» ولا يردّ عليه
put(['comments', { id: 'cm_other_trainer', userId: 'u_khalid', targetType: 'lib', targetId: 'L1', kind: 'question', text: 'سؤال لمدرب دورة أخرى', anon: false, status: 'new', replies: [], statusLog: [], at: d(-3) + 'T08:00:00Z' }]);

execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', sql.join('\n')], { stdio: ['ignore', 'ignore', 'inherit'] });
console.log('بيانات متدربي «تجربة ٣» على القاعدة المحلية: c1 (4 حضروا)، L4 (3 مسجلين)، R1 (قارئان)، وتعليق على L1 لمدرب آخر.');
