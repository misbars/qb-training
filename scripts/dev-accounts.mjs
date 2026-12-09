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
const extra = process.argv.slice(2).filter(a => a !== '--staging');
if (extra.length) { console.error('وسيطٌ غير معروف:', extra.join(' ')); process.exit(1) }

export const LOCAL_PASSWORD = 'dal-local';

// الصفة ← الحساب. «مدير الجمعية» ليس في البذرة فيُنشأ هنا.
const ACCOUNTS = [
  ['الموظف',          'u_fahad',      'fahad.alotaibi@qb.org.sa'],
  ['الرئيس المباشر',  'u_abdulaziz',  'abdulaziz.alsubaie@qb.org.sa'],
  ['المدرب',          'u_trainer1',   'abdulrahman.alshathri@qb.org.sa'],
  ['إدارة التدريب',   'u_noura',      'noura.alrashed@qb.org.sa'],
  ['مدير الجمعية',    'u_gm',         'gm@qb.org.sa'],
  ['مسؤول النظام',    'u_admin',      'admin@qb.org.sa'],
];
const GM = { id: 'u_gm', name: 'مدير الجمعية (حساب تجريبي)', email: 'gm@qb.org.sa', roles: ['gm'],
  deptId: null, jobId: null, managerId: null, title: 'مدير الجمعية', empNo: 'GM-001', active: true, demo: true };

const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const at = new Date().toISOString();
const sql = [
  // رقمُ التسلسل يتقدّم مع الصف كما يفعل الخادم، فتلتقطه المزامنة
  `UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq' AND NOT EXISTS (SELECT 1 FROM rows WHERE col='users' AND id='u_gm');`,
  `INSERT OR IGNORE INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES('users','u_gm',${q(JSON.stringify(GM))},1,(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),0,${q(at)},'dev-accounts');`,
];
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

const args = STAGING
  ? ['wrangler', 'd1', 'execute', 'DB', '--env', 'staging', '--remote', '--command', sql.join('\n')]
  : ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', sql.join('\n')];
execFileSync('npx', args, { stdio: ['ignore', 'ignore', 'inherit'] });

console.log(STAGING ? '\nحسابات بيئة التجربة (احفظها الآن، لا تُطبع مرة ثانية):' : '\nحسابات الخادم المحلي:');
for (const [label, email, pw] of out) console.log(`  ${label.padEnd(16)} ${email.padEnd(34)} ${pw}`);
