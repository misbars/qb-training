// حسابُ دخولٍ لكل صفة، لتفحص كلُّ محادثةٍ بعين صفتها.
//
//   node scripts/dev-accounts.mjs            ← القاعدة المحلية: كلمة مرور ثابتة معروفة
//   node scripts/dev-accounts.mjs --staging  ← قاعدة التجربة: كلمات عشوائية تُطبع مرة
//
// ولا وضعَ ثالث: لا يعرف هذا الملف اسم قاعدة الإنتاج ولا يقبل غير هذين.
// وكلمة المرور المحلية مكتوبة هنا عمدًا: القاعدة المحلية في جهازك وحدك.
// أما التجربة فعلى رابطٍ عام، فلا تُكتب كلماتها في المستودع أبدًا.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';

const STAGING = process.argv.includes('--staging');
// --only 7 أو --only 1,7: لا تُمسّ إلا هذه الحسابات، فتبقى كلمات مرور الباقين
const oi = process.argv.indexOf('--only');
const ONLY = oi > 0 ? String(process.argv[oi + 1] || '').split(',').map(Number).filter(Boolean) : null;
const extra = process.argv.slice(2).filter((a, i, all) => a !== '--staging' && a !== '--only' && all[i - 1] !== '--only');
if (extra.length) { console.error('وسيطٌ غير معروف:', extra.join(' ')); process.exit(1) }

export const LOCAL_PASSWORD = 'dal-local';

// الصفة ← الحساب. لا أسماء أشخاص: «تجربة ١» إلى «تجربة ٧»، وبريدها test1…test7.
// وتبقى على صفوف البذرة نفسها ليرى الرئيسُ فريقًا والمدربُ برامج؛ نغيّر
// الاسم والبريد وحدهما. و«مدير الجمعية» ليس في البذرة فيُنشأ هنا.
const ACCOUNTS = [
  ['الموظف',          'u_fahad',      1],
  ['الرئيس المباشر',  'u_abdulaziz',  2],
  ['المدرب',          'u_trainer1',   3],
  ['إدارة التدريب',   'u_noura',      4],
  ['مدير الجمعية',    'u_gm',         5],
  ['مسؤول النظام',    'u_admin',      6],
  // معتمد الاتصال المؤسسي: بدونه يُرفض إرسال أي زيارة، فلا يُمشى مسارها
  ['معتمد الاتصال',   'u_amal',       7],
].filter(([, , n]) => !ONLY || ONLY.includes(n))
 .map(([label, id, n]) => [label, id, `test${n}@qb.org.sa`, 'تجربة ' + '٠١٢٣٤٥٦٧٨٩'[n]]);
const GM = { id: 'u_gm', name: 'تجربة ٥', email: 'test5@qb.org.sa', roles: ['gm'],
  deptId: null, jobId: null, managerId: null, title: 'مدير الجمعية', empNo: 'GM-001', active: true, demo: true };

const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const at = new Date().toISOString();
// كل تعديلٍ يأخذ رقم تسلسلٍ جديدًا كما يفعل الخادم، فتلتقطه المزامنة
const bump = `UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq';`;
const cur = `(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq')`;
const sql = [
  `UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq' AND NOT EXISTS (SELECT 1 FROM rows WHERE col='users' AND id='u_gm');`,
  `INSERT OR IGNORE INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES('users','u_gm',${q(JSON.stringify(GM))},1,${cur},0,${q(at)},'dev-accounts');`,
];
const rename = (col, id, set) => sql.push(bump,
  `UPDATE rows SET data=json_set(data,${set}), ver=ver+1, seq=${cur}, at=${q(at)}, by='dev-accounts' WHERE col=${q(col)} AND id=${q(id)};`);
for (const [, id, email, name] of ACCOUNTS) rename('users', id, `'$.name',${q(name)},'$.email',${q(email)}`);
if (ACCOUNTS.some(a => a[1] === 'u_amal')) rename('users', 'u_amal', `'$.commApprover',json('true')`);
// والمدرب يظهر للموظفين في قائمة المدربين باسمه هناك أيضًا
if (ACCOUNTS.some(a => a[1] === 'u_trainer1')) rename('trainers', 't1', `'$.name',${q('تجربة ٣')},'$.email','test3@qb.org.sa'`);
const out = [];
for (const [label, id, email] of ACCOUNTS) {
  const pw = STAGING ? 'Qb-' + crypto.randomBytes(5).toString('hex') : LOCAL_PASSWORD;
  const salt = crypto.randomBytes(8).toString('hex');
  const hash = crypto.pbkdf2Sync(pw, salt, 100000, 32, 'sha256').toString('hex');
  sql.push(`INSERT INTO auth(user_id,email,salt,hash,fails,locked_until,must_change) VALUES(${q(id)},${q(email)},${q(salt)},${q(hash)},0,0,0)
    ON CONFLICT(user_id) DO UPDATE SET email=excluded.email, salt=excluded.salt, hash=excluded.hash, fails=0, locked_until=0, must_change=0;`);
  out.push([label, email, pw]);
}
sql.push(`DELETE FROM sessions WHERE user_id IN (${ACCOUNTS.map(a => q(a[1])).join(',')});`);
sql.push(`CREATE TABLE IF NOT EXISTS login_fails(user_id TEXT NOT NULL, ip TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, ip));`,
  `DELETE FROM login_fails WHERE user_id IN (${ACCOUNTS.map(a => q(a[1])).join(',')});`);

const args = STAGING
  ? ['wrangler', 'd1', 'execute', 'DB', '--env', 'staging', '--remote', '--command', sql.join('\n')]
  : ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', sql.join('\n')];
execFileSync('npx', args, { stdio: ['ignore', 'ignore', 'inherit'] });

console.log(STAGING ? '\nحسابات بيئة التجربة (احفظها الآن، لا تُطبع مرة ثانية):' : '\nحسابات الخادم المحلي:');
for (const [label, email, pw] of out) console.log(`  ${label.padEnd(16)} ${email.padEnd(34)} ${pw}`);
