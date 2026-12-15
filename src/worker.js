// منصة التطوير والتدريب — خادم Cloudflare Workers + D1
// دخول حقيقي، صلاحيات تُفحص في الخادم، حفظ على مستوى السجل مع كشف التعارض، ومزامنة حية.
import { authorize, changed, readFilter, validate, stamp, suggestRow, hmacHex, watchView } from './rules.js';
import { restoreBackup } from './restore.js';
import { sanadApi, SANAD_SCHEMA } from './sanad.js';
import SCHEMA from '../migrations/0001_init.sql';
import SEED from '../migrations/0002_seed.sql';

// تهيئة ذاتية: إن لم تكن الجداول موجودة تُنشأ وتُعبّأ بالبيانات الأولية (آمنة للتكرار)
let READY = false;
async function ensureReady(db) {
  if (READY) return;
  const t = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='meta'").first();
  if (!t) {
    const stmts = s => s.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('--'));
    await db.batch(stmts(SCHEMA).map(q => db.prepare(q)));
    const seed = stmts(SEED);
    for (let i = 0; i < seed.length; i += 80) await db.batch(seed.slice(i, i + 80).map(q => db.prepare(q)));
  }
  // جدول محاولات الدخول لكل حسابٍ ومصدر (الهجرة 0007)؛ يُنشأ هنا أيضًا لقاعدةٍ لم تُهاجَر
  await db.prepare('CREATE TABLE IF NOT EXISTS login_fails(user_id TEXT NOT NULL, ip TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, ip))').run();
  // جدولا سَنَد (الهجرة 0008): المحادثات والاستهلاك، خارج «rows» عمدًا
  await db.batch(SANAD_SCHEMA.map(q => db.prepare(q)));
  READY = true;
}

const COLS = ['users','depts','jobs','comps','assess','courses','libs','enrolls','completions','surveys','attempts','progress','tests','mgrEvals','kpis','kpiMeas','kpiLinks','programs','plans','trainers','mails','audit','nominations','libenr','readings','readprog','comments','extreq','visits','retakes','files','tracks','trackprog','settings'];
const ROLE_PRI = ['sysadmin','trainmgr','gm','linemgr','trainer','employee'];
const SESSION_DAYS = 14;
const enc = new TextEncoder();
const now = () => new Date().toISOString();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));

async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}
const tempPassword = () => 'Qb-' + rand(4);

// ===== رمز التحقق من الشهادة =====
// الرقم المتسلسل وحده يسهل تخمينه، فيُشتق لكل شهادة رمز من سرّ الخادم لا يمكن توقّعه.
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const b32 = bytes => [...bytes].map(b => B32[b >> 3] + B32[((b & 7) << 2) | 0]).join('').slice(0, 16);
async function vSecret(S) {
  let r = await S.db.prepare("SELECT v FROM meta WHERE k='vsecret'").first();
  if (!r) {
    await S.db.prepare("INSERT OR IGNORE INTO meta(k,v) VALUES('vsecret',?)").bind(rand(24)).run();
    r = await S.db.prepare("SELECT v FROM meta WHERE k='vsecret'").first();
  }
  return r.v;
}
async function vCode(S, id) {
  const key = await crypto.subtle.importKey('raw', enc.encode(await vSecret(S)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('cert:' + id));
  return b32(new Uint8Array(sig).slice(0, 6)).slice(0, 10);
}


/* ===== ترويسات الأمان =====
   المنصة كانت تُقدَّم بلا أي ترويسة حماية: قابلة للوضع داخل إطار في موقع
   آخر، وبلا سياسة محتوى تمنع تحميل نص برمجي من مصدر غريب لو حُقِن. */
const CSP = [
  "default-src 'self'",
  // الصفحة نص برمجي داخلي واحد، فيبقى unsafe-inline؛ والمصادر الخارجية محصورة
  "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://www.youtube.com https://s.ytimg.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://i.ytimg.com https://*.ytimg.com",
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://cdnjs.cloudflare.com",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests"
].join('; ');

const SEC_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
};

function secure(res) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(SEC_HEADERS)) h.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}

class Store {
  constructor(db) { this.db = db }
  async row(col, id) { const r = await this.db.prepare('SELECT * FROM rows WHERE col=? AND id=?').bind(col, id).first(); return r ? { ...r, obj: JSON.parse(r.data) } : null }
  async all(col) { const { results } = await this.db.prepare('SELECT data FROM rows WHERE col=? AND deleted=0').bind(col).all(); return results.map(r => JSON.parse(r.data)) }
  async user(id) { const r = await this.row('users', id); return r && !r.deleted ? r.obj : null }
  async log(uid, role, kind, col, rowId, ok, detail) {
    await this.db.prepare('INSERT INTO events(at,user_id,role,kind,col,row_id,ok,detail) VALUES(?,?,?,?,?,?,?,?)').bind(now(), uid || '', role || '', kind, col || '', rowId || '', ok ? 1 : 0, String(detail || '').slice(0, 500)).run();
  }
  async seq() { const r = await this.db.prepare("SELECT v FROM meta WHERE k='seq'").first(); return r ? +r.v : 0 }
}

async function session(req, S) {
  const m = /(?:^|;\s*)qbs=([a-f0-9]+)/.exec(req.headers.get('Cookie') || ''); if (!m) return null;
  const s = await S.db.prepare('SELECT s.*, a.must_change FROM sessions s LEFT JOIN auth a ON a.user_id = s.user_id WHERE s.token=?').bind(m[1]).first(); if (!s) return null;
  if (Date.now() - s.created > SESSION_DAYS * 864e5) { await S.db.prepare('DELETE FROM sessions WHERE token=?').bind(s.token).run(); return null }
  const u = await S.user(s.user_id); if (!u || u.active === false) return null;
  let role = req.headers.get('X-Role');
  if (!role || !u.roles.includes(role)) role = ROLE_PRI.find(r => u.roles.includes(r));
  return { token: s.token, user: u, role, mustChange: !!s.must_change };
}

// سياق الترشيح: فريق الرئيس المباشر يُحسب مرة واحدة لكل طلب
async function readCtx(ses, S) {
  /* الفريق لا يشمل صاحبه. ومن جُعل رئيسَ نفسه — سهوًا في شاشة
     المستخدمين — كان يدخل فريقه، وكل قاعدةٍ تقول «إن كان في فريقك»
     تصير «إن كان أنت»: فيقيّم نفسه تقييم رئيسه، ويعتمد تسجيله،
     ويكتب تقييم أثره. */
  const teamIds = ses.role === 'linemgr'
    ? (await S.all('users')).filter(u => u.managerId === ses.user.id && u.id !== ses.user.id).map(u => u.id) : [];
  // مسار الزيارة يبدأ بالاتصال المؤسسي متى كان مفعَّلًا وله معتمد؛ يُقرأ هنا
  // مرة واحدة لأن قاعدة الصلاحيات تحتاجه لتمنع تخطّي المحطة الأولى
  const st = await setts(S);
  const users = await S.all('users');
  const today = new Date().toISOString().slice(0, 10);
  const approvers = users.filter(u => u.active !== false && u.commApprover === true);
  const commOn = st.commApproval !== false && approvers.length > 0;
  // المفوَّض يعتمد كما يعتمد الأصيل، ما لم ينتهِ تفويضه
  const isComm = ses.user.commApprover === true && ses.user.active !== false
    || approvers.some(u => u.commDeleg && u.commDeleg.to === ses.user.id && u.commDeleg.until >= today);
  // المعرّف المبهم كان قابلًا للعكس بجدول (فضاء المعرّفات صغير ومعروف)؛ يُملَّح بسرّ الخادم
  // نطاق التفويض: زملاء الإدارة نفسها أو مرؤوسو المفوِّض، ونشطون
  // الهيكل إدارةٌ فوق أقسام، والموظف مسجَّلٌ في قسمه. فمقارنة القسم
  // وحده تضيق على إدارةٍ من ثلاثة أشخاص موزّعين على قسمين: يصير المعتمد
  // لا يجد في «إدارته» أحدًا يفوّضه. فالنطاق: القسم، أو الإدارة الحاضنة،
  // أو من يرأسه المفوِّض مباشرةً.
  const depts = await S.all('depts');
  const dirOf = id => { const d = depts.find(x => x.id === id); return d ? (d.parent || d.id) : null };
  const sameUnit = id => {
    const t = users.find(u => u.id === id);
    if (!t || t.active === false || t.id === ses.user.id) return false;
    if (t.managerId === ses.user.id) return true;
    if (!t.deptId || !ses.user.deptId) return false;
    if (t.deptId === ses.user.deptId) return true;
    const a = dirOf(t.deptId), b = dirOf(ses.user.deptId);
    return !!a && a === b;
  };
  // المحطة المبدئية تُطوى حين يكون معتمدها الوحيد هو الرئيس المباشر نفسه،
  // فلا يُعتمد الطلب مرتين من شخصٍ واحد. ولو كان معه مفوَّضٌ أو معتمدٌ ثانٍ
  // بقيت المحطة، لأن غيره قد يكون هو الناظر فيها.
  const effective = () => {
    const m = new Map();
    approvers.forEach(u => {
      m.set(u.id, u);
      const d = u.commDeleg;
      if (d && d.to && d.until >= today) {
        const t = users.find(x => x.id === d.to);
        if (t && t.active !== false) m.set(t.id, t);
      }
    });
    return [...m.values()];
  };
  const commOnFor = uid => {
    if (!commOn) return false;
    // ولا يعتمد أحدٌ طلبه: إن لم يبقَ معتمدٌ غير صاحب الطلب طُويت المحطة
    const t = users.find(u => u.id === uid), ap = effective().filter(a => a.id !== uid);
    return !(!ap.length || (t && t.managerId && ap.length === 1 && ap[0].id === t.managerId));
  };
  /* برامج المدرب: ما أُسند إلى ملفه (trainerId) من دورات مسجلة ومواد
     ومقروءة ودورات حضورية، ودروسُ دوراته المسجلة (التقدّم يُسجَّل بالدرس).
     عليها وحدها تُفتح له سجلاتُ متدربيه وتعليقاتهم في rules.js. */
  /* ولكل من له ملف مدرب، بأي صفةٍ دخل: لا يقيّم برنامجه في استبانة الرضا */
  let tprog = null;
  if (ses.user.trainerId) {
    const tid = ses.user.trainerId, mine = rs => rs.filter(r => r && r.trainerId === tid);
    const libs = mine(await S.all('libs'));
    tprog = { lib: new Set(libs.map(l => l.id)), reading: new Set(mine(await S.all('readings')).map(r => r.id)),
      course: new Set(mine(await S.all('courses')).map(c => c.id)),
      lesson: new Set(libs.flatMap(l => (l.modules || []).flatMap(m => (m.lessons || []).map(x => x.id)))) };
  }
  // اعتماد الرئيس المباشر للتسجيل: حين يكون مفعَّلًا لا يسجّل من له رئيسٌ نفسَه مباشرةً
  const lmApproval = !!st.lmApproval;
  // إنجازات صاحب الطلب: استبانة الرضا والتقييم البعدي بعد الإتمام وحده
  const { results: mc } = await S.db.prepare("SELECT data FROM rows WHERE col='completions' AND deleted=0 AND json_extract(data,'$.userId')=?").bind(ses.user.id).all();
  const comps = new Set(mc.map(r => { try { const o = JSON.parse(r.data); return o.kind + '|' + o.refId } catch (e) { return '' } }));
  // مفتاح المعرّفات المبهمة مشتقٌّ لغرضه، فلا يُستعمل سرّ الشهادات نفسه مباشرةً
  const salt = hex(await crypto.subtle.digest('SHA-256', enc.encode('opaque|' + await vSecret(S))));
  return { team: () => teamIds, commOn: () => commOn, commOnFor, isComm: () => isComm, sameUnit, tprog, lmApproval: () => lmApproval,
    myComp: (k, id) => comps.has(k + '|' + id), salt };
}

async function snapshot(ses, S) {
  const { results } = await S.db.prepare('SELECT col,id,data,ver,by FROM rows WHERE deleted=0').all();
  const ctx = await readCtx(ses, S);
  const out = { seq: await S.seq(), vers: {}, suggests: [], watch: [] };
  for (const c of COLS) { out[c] = c === 'settings' ? {} : []; out.vers[c] = {} }
  const seeded = [];
  for (const r of results) {
    // المشاهدة المحتسبة في الخادم تُقرأ ولا تُكتب: خارج COLS، فلا تقبلها المزامنة
    if (r.col === 'watch') { const v = watchView(ses, JSON.parse(r.data), ctx); if (v) out.watch.push(v); continue }
    /* البيانات التجريبية (المزروعة، أو التي حمّلها مسؤول النظام) بلا صفوف
       مشاهدة: تُشتقّ لها من صفوف تقدّمها لتقارير الإشراف. ويُشترط أن كاتب
       الصف غير صاحبه: ما يكتبه الموظف في صفّه لا يُشتقّ منه شيء، ولو
       وسمه «تجريبي». وصاحب الصف لا يُرسل له المشتقّ: يرى ما احتسبه الخادم. */
    if (r.col === 'progress') {
      const d = JSON.parse(r.data);
      if (d && d.demo === true && r.by !== d.userId && d.userId !== ses.user.id) { const v = watchView(ses, seedWatch(d), ctx); if (v) seeded.push(v) }
    }
    if (!COLS.includes(r.col)) continue;
    // الإعدادات صفٌّ واحد بمعرّف «settings»؛ كان أي صفٍّ في المجموعة يُقرأ إعداداتٍ للمنصة
    if (r.col === 'settings' && r.id !== 'settings') continue;
    if (r.col === 'surveys') { const g = suggestRow(ses, JSON.parse(r.data), ctx); if (g) { out.suggests.push(g); (out.vers.suggests || (out.vers.suggests = {}))[g.id] = r.ver } }
    const o = readFilter(ses, r.col, JSON.parse(r.data), ctx);
    if (!o) continue;
    if (r.col === 'settings') out.settings = o; else out[r.col].push(o);
    out.vers[r.col][o.id || r.id] = r.ver;
  }
  const have = new Set(out.watch.map(w => w.id));
  for (const v of seeded) if (!have.has(v.id)) out.watch.push(v);
  return out;
}
function seedWatch(d) {
  if (!d || d.demo !== true) return null;
  const dur = Math.ceil(+d.dur || 0);
  return { id: d.id, userId: d.userId, lessonId: d.lessonId, sec: Math.max(0, Math.min(dur, Math.floor(covered(d)))), attest: false, tick: d.updated, demo: true };
}

async function changes(ses, S, since) {
  /* عمود «by» (آخر من كتب الصف) لا يُرسل: كان يخرج بجانب ناتج readFilter
     لا من خلاله، فيكشف صاحب التعليق المجهول والتسجيل والاستبانة لغيره.
     ومن يحتاج الكاتب من التدقيق يجده في سجل الأحداث لمسؤول النظام. */
  const { results } = await S.db.prepare('SELECT col,id,data,ver,deleted,seq FROM rows WHERE seq>? ORDER BY seq LIMIT 2000').bind(since).all();
  const ctx = await readCtx(ses, S);
  const rows = [];
  for (const r of results) {
    if (r.col === 'watch') {
      const v = watchView(ses, JSON.parse(r.data), ctx);
      if (v) rows.push({ col: 'watch', id: v.id, ver: r.ver, deleted: !!r.deleted, data: r.deleted ? null : v });
      continue;
    }
    if (!COLS.includes(r.col)) continue;
    if (r.col === 'settings' && r.id !== 'settings') continue;
    if (r.col === 'surveys') {
      const g = suggestRow(ses, JSON.parse(r.data), ctx);
      if (g) rows.push({ col: 'suggests', id: g.id, ver: r.ver, deleted: !!r.deleted, data: r.deleted ? null : g });
    }
    // الصف المحذوف يحتفظ ببياناته القديمة، فيُرشَّح مثل الحيّ: من لم يكن يراه لا يُعلَم بحذفه
    const o = readFilter(ses, r.col, JSON.parse(r.data), ctx);
    if (!o) continue;
    if (r.deleted) { rows.push({ col: r.col, id: o.id || r.id, ver: r.ver, deleted: true, data: null }); continue }
    rows.push({ col: r.col, id: o.id || r.id, ver: r.ver, deleted: false, data: o });
  }
  return { seq: results.length ? results[results.length - 1].seq : Math.max(since, await S.seq()), rows };
}

/* ===== التصحيح وإصدار الشهادة في الخادم =====
   كان العميل يصحّح الاختبار بنفسه ويكتب الدرجة والشهادة والساعات، وإجابات
   الأسئلة تصله ضمن بيانات الدورة. الآن: الإجابات لا تغادر الخادم (readFilter
   يحذفها)، والتصحيح والساعات ورقم الشهادة من الخادم وحده. */
const today = () => new Date().toISOString().slice(0, 10);
const covered = p => Array.isArray(p && p.watched) ? p.watched.reduce((s, w) => s + (w[1] - w[0]), 0) : 0;
const reqLessons = lib => (lib.modules || []).flatMap(m => m.lessons || []).filter(l => l.required !== false);

async function setts(S) { const r = await S.row('settings', 'settings'); return (r && !r.deleted) ? r.obj : {} }
async function rowsOf(S, col) { return S.all(col) }

// كتابة صف من الخادم بنفس آلية المزامنة: عدّاد يتقدّم وإصدار يزيد
async function put(S, col, id, obj, by) {
  const cur = await S.row(col, id), curVer = cur ? cur.ver : 0;
  // شرط rows.ver يجعل الكتابة ذرّية: طلبان متوازيان لا ينجح منهما إلا واحد
  const res = await S.db.batch([
    S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"),
    S.db.prepare(`INSERT INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES(?,?,?,?,(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),0,?,?)
      ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, ver=excluded.ver, seq=excluded.seq, deleted=0, at=excluded.at, by=excluded.by WHERE rows.ver=?`)
      .bind(col, id, JSON.stringify(obj), curVer + 1, now(), by, curVer)
  ]);
  return res[1].meta.changes ? obj : null;
}

// إدراج لا يدهس صفًّا قائمًا: يُرجِع false إن كان المعرّف محجوزًا
async function putNew(S, col, id, obj, by) {
  const res = await S.db.batch([
    S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"),
    S.db.prepare(`INSERT INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES(?,?,?,1,(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),0,?,?)
      ON CONFLICT(col,id) DO NOTHING`).bind(col, id, JSON.stringify(obj), now(), by)
  ]);
  return !!res[1].meta.changes;
}

// كتابةٌ مشروطة بالنسخة المقروءة (cur كما أرجعه S.row، أو null لصفٍّ جديد):
// لا تنجح إن سبقتها كتابةٌ أخرى إلى الصفّ نفسه بعد قراءته
async function putAt(S, col, id, obj, by, cur) {
  if (!cur) return putNew(S, col, id, obj, by);
  const res = await S.db.batch([
    S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"),
    S.db.prepare(`UPDATE rows SET data=?, ver=ver+1, seq=(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'), deleted=0, at=?, by=? WHERE col=? AND id=? AND ver=?`)
      .bind(JSON.stringify(obj), now(), by, col, id, cur.ver)
  ]);
  return !!res[1].meta.changes;
}

/* ===== احتساب المشاهدة في الخادم =====
   صفوف progress يكتبها المشغّل في المتصفح، فمن يرسل watched:[[0,dur]] مباشرة
   «يُكمل» الدورة بلا مشاهدة. لذلك تُحتسب المشاهدة في مجموعة «watch» التي لا
   يكتبها العميل إطلاقًا (خارج COLS)، ولا يُضاف فيها إلا ما يسمح به الزمن
   الحقيقي المنقضي بين نبضة وأخرى. */
const TICK_RATE = 1.6;   // هامش للتسريع المسموح وفروق التوقيت
const TICK_GRACE = 3;    // ثوانٍ تسامحًا مرة واحدة منذ فتح الدرس
const CLOCK_CAP = 90;    // أقصى ما يُحسب من انقطاعٍ بين نبضتين: التوقّف الطويل لا يُدَّخر رصيدًا

async function watchRow(S, me, lessonId) {
  const r = await S.row('watch', me + '|' + lessonId);
  return (r && !r.deleted) ? r.obj : null;
}

// الدرس مكتملٌ في الخادم: بثوانيه المحتسبة، أو بإقرارٍ ذاتي مسموحٍ به في هذه الدورة
const lessonOk = (w, l, pct) => !!w && !!l.dur && (w.attest === true || (w.sec || 0) / Math.ceil(l.dur) * 100 >= pct - 1e-9);
const reqPctOf = async (S, lib) => (lib.settings && lib.settings.requiredPct) || (await setts(S)).requiredPct || 100;

async function watchDone(S, me, lib) {
  const need = reqLessons(lib);
  if (!need.length) return false;
  const pct = await reqPctOf(S, lib);
  for (const l of need) if (!lessonOk(await watchRow(S, me, l.id), l, pct)) return false;
  return true;
}

// نبضة المشغّل: الخادم يمنح من الثواني بقدر ما مضى من زمن حقيقي، لا بقدر ما يدّعي العميل
async function watchTick(ses, S, body) {
  const me = ses.user.id;
  const r = await S.row('libs', String(body.libId || ''));
  if (!r || r.deleted) return json({ error: 'الدورة غير موجودة' }, 404);
  const lib = r.obj;
  const les = (lib.modules || []).flatMap(m => m.lessons || []).find(l => l.id === body.lessonId);
  if (!les) return json({ error: 'الدرس غير موجود في هذه الدورة' }, 404);
  const dur = Math.ceil(+les.dur || 0);
  if (!dur) return json({ error: 'مدة الدرس غير محدّدة' }, 400);
  /* الدروس بالترتيب يفرضها الخادم أيضًا: كانت الشاشة وحدها تمنع فتح درسٍ
     قبل إتمام ما قبله، ونداءٌ مباشر يحتسب الدرس الأخير قبل الأول. فلا
     تُحتسب ثانيةٌ ولا إقرارٌ في درسٍ قبله درسٌ إلزاميّ لم يكتمل في الخادم،
     إلا أن تُطفئ إدارة التدريب التسلسل لهذه الدورة. */
  if (!(lib.settings && lib.settings.seq === false)) {
    const all = (lib.modules || []).flatMap(m => m.lessons || []), pct = await reqPctOf(S, lib);
    for (const x of all.slice(0, all.findIndex(l => l.id === les.id))) {
      if (x.required === false || lessonOk(await watchRow(S, me, x.id), x, pct)) continue;
      return json({ error: `الدروس بالترتيب: أكمل «${x.title || 'الدرس السابق'}» أولًا`, blocked: x.id }, 403);
    }
  }

  const id = me + '|' + les.id, cid = me + '|~clock';
  /* ساعةٌ واحدة للمستخدم لا لكل درس. كانت لكل درسٍ ساعته منذ فُتح، فمن
     يفتح دروس الدورة كلها معًا تجري ساعاتها كلها معًا، ويُحتسب له في
     زمن الدرس الأطول ما يحتاج زمنَ الدروس كلها. الآن ما يُمنح في كل
     الدروس مجتمعةً لا يزيد على ما مضى من زمنٍ حقيقي منذ آخر نبضة.
     والنبضات المتزامنة (نهاية الدرس ترسل اثنتين أو ثلاثًا معًا، ومن يرسل
     نبضاتٍ متوازية لدروسٍ عدّة) كانت تقرأ الصفّين معًا ثم تكتب كلٌّ حسابها:
     فتدهس المتأخرةُ الأقلُّ ما احتسبته الأعلى، وتنال كلُّ نبضةٍ رصيدَ الساعة
     كاملًا. الآن تُكتب الساعة ثم الدرس كتابةً مشروطةً بالنسخة المقروءة، ومن
     سُبق أعاد القراءة: فلا يُنفق رصيد الساعة مرتين، ولا تنقص الثواني. */
  let attMine = 0;
  for (let i = 0; i < 6; i++) {
    const pr = await S.row('watch', id), cr = await S.row('watch', cid);
    const prev = pr && !pr.deleted ? pr.obj : { id, userId: me, lessonId: les.id, libId: lib.id, sec: 0, open: now(), tick: null, attest: false };
    const clk = cr && !cr.deleted ? cr.obj : { id: cid, userId: me, last: 0, attAt: 0 };
    const t = Date.now(), openMs = Date.parse(prev.open || now());
    let w, nclk, out;
    if (body.attest) {
      if (!(lib.settings && lib.settings.allowAttest)) return json({ error: 'الإقرار الذاتي غير مفعّل لهذه الدورة' }, 403);
      if (t - openMs < 0.9 * dur * 1000) return json({ error: 'لم يمضِ الوقت الكافي على فتح الدرس' }, 403);
      // والإقرارات متتابعة لا متوازية: بين إقرارٍ وآخر زمنُ الدرس الثاني على الأقل
      if (!prev.attest && clk.attAt && clk.attAt !== attMine && t - clk.attAt < 0.9 * dur * 1000) return json({ error: 'لم يمضِ الوقت الكافي منذ إقرارك السابق' }, 403);
      w = { ...prev, sec: dur, attest: true, tick: now() };
      nclk = prev.attest || clk.attAt === attMine && attMine ? null : { ...clk, attAt: t };
      out = { ok: true, sec: w.sec, dur, attest: true };
    } else {
      const gap = clk.last ? Math.max(0, Math.min(CLOCK_CAP, (t - clk.last) / 1000)) : 0;
      const budget = gap * TICK_RATE + (clk.last ? 0 : TICK_GRACE);
      const claim = Math.max(0, Math.min(dur, Math.floor(+body.sec || 0)));
      const ceiling = Math.max(0, (t - openMs) / 1000) * TICK_RATE + TICK_GRACE;
      const base = prev.sec || 0;
      const sec = Math.min(dur, Math.max(base, Math.min(claim, ceiling, base + budget)));
      w = { ...prev, sec: Math.floor(sec), tick: now() };
      nclk = { ...clk, last: t };
      out = { ok: true, sec: w.sec, dur, done: w.sec >= dur };
    }
    if (nclk) { if (!(await putAt(S, 'watch', cid, nclk, me, cr))) continue; if (body.attest) attMine = nclk.attAt }
    if (!(await putAt(S, 'watch', id, w, me, pr))) continue;
    return json(out);
  }
  return json({ error: 'تزامنت نبضات المشاهدة، أعد المحاولة' }, 409);
}

/* الموافقة على إعادة الدورة تُصفّر المشاهدة (إلا أن تُطفئها إدارة التدريب
   للدورة). كانت تُصفَّر في صفوف التقدّم عند المتصفح وحده، وتبقى المشاهدة
   المحتسبة في الخادم كاملة، فيفتح الاختبار بلا إعادة. والسابق يبقى في
   سجلّ الصف. */
async function rewatchReset(S, r, by) {
  const lr = await S.row('libs', String(r.libId || ''));
  if (!lr || lr.deleted || ((lr.obj.settings || {}).retakeRewatch === false)) return;
  for (const l of (lr.obj.modules || []).flatMap(m => m.lessons || [])) {
    const w = await watchRow(S, r.userId, l.id);
    if (!w || (!w.sec && !w.attest)) continue;
    const history = (Array.isArray(w.history) ? w.history : []).concat([{ at: now(), sec: w.sec || 0, attest: !!w.attest, round: r.round ?? null }]).slice(-10);
    await put(S, 'watch', w.id, { ...w, sec: 0, attest: false, open: now(), history }, by);
  }
}

async function certNo(S, kind) {
  const r = await S.db.prepare("SELECT COUNT(*) c FROM rows WHERE col='completions' AND deleted=0").first();
  return `QB-${new Date().getFullYear()}-${String(kind).toUpperCase()}${String((r ? r.c : 0) + 1).padStart(4, '0')}`;
}

async function notifyRow(S, to, subj, title, body, cta, go) {
  const id = 'm_' + rand(6);
  return put(S, 'mails', id, { id, to, subj, title, body, cta: cta || '', go: go || '', date: today(), at: now(), unread: true, from: 'منصة التطوير والتدريب', demo: false }, to);
}

/* المقاعد وقائمة الانتظار في الخادم: كانت الترقية تجري في متصفح من ألغى،
   والموظف لا يرى صفوف زملائه كاملة ولا يملك كتابتها، فيُحفظ إلغاؤه ويبقى
   المقعد فارغًا والمنتظرون مكانهم، ثم يسبقهم أول من يسجّل. */
const ACTIVE_ENR = ['registered', 'attended', 'completed'];
async function seatState(S, courseId) {
  const cr = await S.row('courses', String(courseId || ''));
  if (!cr || cr.deleted || cr.obj.seats == null) return null;
  const { results } = await S.db.prepare("SELECT id, data FROM rows WHERE col='enrolls' AND deleted=0 AND json_extract(data,'$.courseId')=? ORDER BY json_extract(data,'$.at'), rowid").bind(String(courseId)).all();
  const rs = results.map(r => { try { return { id: r.id, o: JSON.parse(r.data) } } catch (e) { return null } }).filter(Boolean);
  return { course: cr.obj, used: rs.filter(r => ACTIVE_ENR.includes(r.o.status)).length, wait: rs.filter(r => r.o.status === 'waitlist') };
}
// تاريخ اليوم في الرياض: الدورات بتاريخها المحلي، وUTC يتأخر عنه ثلاث ساعات
const todayKSA = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
async function enrollGate(S, o) {
  const cr = await S.row('courses', String(o.courseId || ''));
  if (!cr || cr.deleted) return 'الدورة غير موجودة';
  const c = cr.obj;
  if (c.status && c.status !== 'open') return 'التسجيل في هذه الدورة مغلق';
  if (!c.date || String(c.date).slice(0, 10) < todayKSA()) return 'مضى موعد هذه الدورة، فلا تسجيل فيها';
  if (o.status === 'registered') {
    const st = await seatState(S, o.courseId);
    if (st && (st.used >= st.course.seats || st.wait.length)) return 'اكتملت مقاعد الدورة أو لها قائمة انتظار: سجّل في قائمة الانتظار';
  }
  return true;
}
async function promoteWait(S, courseId, by) {
  const st = await seatState(S, courseId);
  // دورةٌ مضى موعدها لا يُرقّى إليها أحد: إلغاءٌ بعدها لا يفتح مقعدًا
  if (!st || !st.course.date || String(st.course.date).slice(0, 10) < todayKSA()) return;
  let left = st.course.seats - st.used;
  for (const w of st.wait) {
    if (left <= 0) break;
    if (!(await put(S, 'enrolls', w.id, { ...w.o, status: 'registered' }, by))) continue;
    left--;
    await notifyRow(S, w.o.userId, `توفر مقعد: ${st.course.title}`, 'تم نقلك من قائمة الانتظار',
      `<p>توفر مقعد في دورة <b>${esc(st.course.title)}</b> وتم تسجيلك فيها.</p>`, 'عرض تدريبي', 'my-learning');
    await S.log(by, 'system', 'promote', 'enrolls', w.id, 1, st.course.title);
  }
}

// إصدار إنجاز الدورة المسجّلة: مرة واحدة، بساعات الدورة ورقم شهادة من الخادم
/* دورةٌ بلا اختبار كانت تُصدر شهادةً برقمٍ رسميّ وساعاتٍ في السجل، بناءً
   على إقرار الموظف نفسه أنه شاهد. فبابٌ مكتوبٌ عليه «غير مُتحقَّق» يُخرج
   وثيقةً موثّقة، وهذا مقلوب: غياب الاختبار سببٌ للتشدّد لا للتساهل.
   فصار إتمامًا معلّقًا — يتقدّم به الموظف في مساره، ولا شهادة ولا ساعات
   حتى تعتمده إدارة التدريب، وهي ترى أنه جاء بإقرارٍ ذاتي. */
async function usedAttest(S, me, lib) {
  for (const l of reqLessons(lib)) {
    const w = await watchRow(S, me, l.id);
    if (w && w.attest) return true;
  }
  return false;
}
async function issueLibCompletion(S, me, lib, pending, attested) {
  const all = await rowsOf(S, 'completions');
  const had = all.find(c => c.userId === me && c.kind === 'l' && c.refId === lib.id);
  if (had) return had;
  const id = 'cp_' + me + '_l_' + lib.id;          // حتمي: المفتاح نفسه لا يُدرَج مرتين
  const cp = { id, userId: me, kind: 'l', refId: lib.id, date: today(), hours: +lib.creditHours || 0,
    cert: pending ? '' : await certNo(S, 'l'), demo: false };
  /* الإقرار الذاتي يُسجَّل على الإتمام نفسه، معلّقًا كان أو صادرًا. كان
     يُقرأ في تقارير الإدارة من صفوف التقدّم التي يكتبها الموظف، فيمحوه
     منها فتظهر مشاهدةٌ مُقَرّة كأنها مُتحقَّقة. */
  if (attested) cp.attested = true;
  if (pending) cp.pending = true;
  if (!await putNew(S, 'completions', id, cp, me)) {
    const ex = await S.row('completions', id);
    return ex && !ex.deleted ? ex.obj : cp;
  }
  await S.log(me, 'employee', 'insert', 'completions', id, 1,
    (pending ? 'إتمام بانتظار الاعتماد' : 'إصدار شهادة') + ': ' + lib.title);
  if (pending) await notifyRow(S, me, 'سُجّل إتمامك: ' + lib.title, 'بانتظار اعتماد إدارة التدريب',
    '<p>هذه الدورة بلا اختبار، فتُراجَع إدارة التدريب إتمامك قبل إصدار الشهادة واحتساب الساعات.</p>', 'سجل الإنجاز', 'record');
  else await notifyRow(S, me, 'تم إصدار شهادة: ' + lib.title, 'تهانينا على إتمام الدورة',
    `<p>أُصدرت شهادتك رقم <b class="num">${cp.cert}</b>.</p>`, 'سجل الإنجاز', 'record');
  return cp;
}

// اختبار المكتبة: الخادم يتحقق من الأهلية ثم يصحّح ويكتب المحاولة والدرجة
async function examSubmit(ses, S, body) {
  const me = ses.user.id;
  const r = await S.row('libs', String(body.libId || ''));
  if (!r || r.deleted) return json({ error: 'الدورة غير موجودة' }, 404);
  const lib = r.obj;
  if (lib.status !== 'published') return json({ error: 'الدورة غير منشورة' }, 403);
  const kind = body.kind === 'pre' ? 'pre' : 'post';
  const quiz = (kind === 'pre' ? lib.preQuiz : lib.quiz) || [];
  if (!quiz.length) return json({ error: 'لا يوجد اختبار لهذه الدورة' }, 400);
  const ans = Array.isArray(body.answers) ? body.answers : [];
  if (ans.length !== quiz.length || ans.some(a => !Number.isInteger(a) || a < 0 || a > 9))
    return json({ error: 'أجب عن جميع الأسئلة' }, 400);

  const st = await setts(S);
  const q = lib.settings || {};
  const score = Math.round(quiz.filter((x, i) => ans[i] === x.ans).length / quiz.length * 100);

  if (kind === 'pre') {
    const tests = (await rowsOf(S, 'tests')).filter(t => t.userId === me && t.ref === 'l' && t.refId === lib.id && t.kind === 'pre');
    if (tests.length) return json({ error: 'الاختبار القبلي يُؤدّى مرة واحدة' }, 409);
    const id = `t_${me}_l_${lib.id}_pre`;
    if (!await putNew(S, 'tests', id, { id, userId: me, ref: 'l', refId: lib.id, kind: 'pre', score, at: today(), demo: false }, me))
      return json({ error: 'الاختبار القبلي يُؤدّى مرة واحدة' }, 409);
    return json({ ok: true, score });
  }

  const comps = await rowsOf(S, 'completions');
  if (comps.some(c => c.userId === me && c.kind === 'l' && c.refId === lib.id))
    return json({ error: 'اجتزت هذا الاختبار سابقًا' }, 409);
  if (!await watchDone(S, me, lib))
    return json({ error: 'يجب إكمال مشاهدة جميع الدروس الإلزامية أولًا' }, 403);

  /* إعادة الاختبار تُحتسب للدورة التي اعتمدتها إدارة التدريب وحدها (libId).
     كان «refId» يكفي، وهو حقلٌ يكتبه صاحب الطلب ولا يراه المعتمِد. */
  const retakes = (await rowsOf(S, 'retakes')).filter(x => x.userId === me && x.libId === lib.id);
  const round = retakes.filter(x => x.status === 'approved').length;
  const mine = (await rowsOf(S, 'attempts')).filter(a => a.userId === me && a.libId === lib.id && a.kind === 'post');
  const inRound = mine.filter(a => (a.round || 0) === round);
  const maxA = q.maxAttempts ?? st.maxAttempts ?? 2;
  const passScore = q.passScore ?? st.passScore ?? 70;
  const retake = q.allowRetake ?? st.allowRetake ?? true;
  if (inRound.length >= maxA) return json({ error: 'استُنفدت المحاولات المسموحة' }, 403);
  if (inRound.length > 0 && !retake) return json({ error: 'إعادة الاختبار غير مسموحة' }, 403);

  const passed = score >= passScore;
  const n = inRound.length + 1;
  const aid = `at_${me}_${lib.id}_${round}_${n}`;   // رقم المحاولة محجوز بالمعرّف نفسه
  if (!await putNew(S, 'attempts', aid, { id: aid, userId: me, libId: lib.id, kind: 'post', n, round, score, passed, at: now(), answers: ans, demo: false }, me))
    return json({ error: 'محاولة أخرى تُسجَّل الآن، أعد المحاولة بعد لحظات' }, 409);
  const tid = `t_${me}_l_${lib.id}_post_${round}_${n}`;
  await putNew(S, 'tests', tid, { id: tid, userId: me, ref: 'l', refId: lib.id, kind: 'post', score, at: today(), demo: false }, me);
  await S.log(me, ses.role, 'exam', 'attempts', aid, 1, `${lib.title}: ${score}%`);
  const completion = passed ? await issueLibCompletion(S, me, lib, false, await usedAttest(S, me, lib)) : null;
  return json({ ok: true, score, passed, passScore, attempts: inRound.length + 1, maxA, completion });
}

// دورة بلا اختبار: الشهادة تُمنح عند إتمام الدروس الإلزامية، والخادم هو من يتحقق
async function libClaim(ses, S, body) {
  const me = ses.user.id;
  const r = await S.row('libs', String(body.libId || ''));
  if (!r || r.deleted) return json({ error: 'الدورة غير موجودة' }, 404);
  const lib = r.obj;
  if (lib.status !== 'published') return json({ error: 'الدورة غير منشورة' }, 403);
  if ((lib.quiz || []).length) return json({ error: 'هذه الدورة تتطلّب اجتياز الاختبار' }, 403);
  if (!await watchDone(S, me, lib)) return json({ error: 'لم تكتمل مشاهدة الدروس الإلزامية' }, 403);
  // لا يُبلغ هذا الموضع إلا والدورة بلا اختبار، فالإتمام معلّق دائمًا
  return json({ ok: true, pending: true, completion: await issueLibCompletion(S, me, lib, true, await usedAttest(S, me, lib)) });
}

/* ===== المواد المقروءة: الأسئلة والإتمام في الخادم =====
   كان المتصفح يصحّح أسئلة الأجزاء ويكتب «اكتملت المادة» بنفسه، فيكتبها
   الموظف بلا قراءة. وإجابات الأسئلة لا تصله أصلًا (readFilter ينزعها)،
   فكان تصحيحه فيه يعطي صفرًا دائمًا. الآن يصحّح الخادم ويختم الإتمام،
   وزمن الصفحات وحده ما يكتبه المتصفح. */
const rdMin = (r, n, st) => { const pg = (r.pages || []).find(x => x.n === n); return (pg && pg.sec) || r.minDwell || st.minDwell || 6 };
function readState(r, p, st) {
  const seen = n => !!p && (((p.pages || {})[n]) || 0) >= rdMin(r, n, st);
  const pages = r.pages || [];
  const secs = (r.sections || []).map(s => ({ s,
    pagesOk: pages.filter(pg => pg.n >= s.from && pg.n <= s.to).every(pg => seen(pg.n)),
    passed: !(s.quiz || []).length || !!(p && p.quiz && p.quiz[s.id] && p.quiz[s.id].passed) }));
  const allPages = pages.length > 0 && pages.every(pg => seen(pg.n));
  return { secs, ready: allPages && secs.every(x => x.passed) };
}
// كتابةٌ بشرط الإصدار المقروء: نبضة قراءةٍ تصل في اللحظة نفسها لا تُكتب فوقها ولا تُمحى بها
async function putIf(S, col, id, obj, by, baseVer) {
  const res = await S.db.batch([
    S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"),
    S.db.prepare(`UPDATE rows SET data=?, ver=ver+1, seq=(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'), at=?, by=? WHERE col=? AND id=? AND ver=? AND deleted=0`)
      .bind(JSON.stringify(obj), now(), by, col, id, baseVer)
  ]);
  return !!res[1].meta.changes;
}
async function readAct(ses, S, body, kind) {
  const me = ses.user.id;
  const rr = await S.row('readings', String(body.readingId || ''));
  if (!rr || rr.deleted || rr.obj.status !== 'published') return json({ error: 'المادة غير متاحة' }, 404);
  const r = rr.obj, st = await setts(S), id = me + '|' + r.id;
  const cur = await S.row('readprog', id);
  if (!cur || cur.deleted) return json({ error: 'افتح المادة أولًا' }, 409);
  const p = { ...cur.obj, quiz: { ...(cur.obj.quiz || {}) }, tries: Array.isArray(cur.obj.tries) ? cur.obj.tries.slice(-200) : [] };
  let out = {};
  if (kind === 'quiz') {
    const s = (r.sections || []).find(x => x.id === body.secId);
    if (!s) return json({ error: 'الجزء غير موجود' }, 404);
    const quiz = s.quiz || [];
    if (!quiz.length) return json({ error: 'لا أسئلة لهذا الجزء' }, 400);
    if (!readState(r, p, st).secs.find(x => x.s.id === s.id).pagesOk) return json({ error: 'استعرض جميع صفحات هذا الجزء أولًا' }, 403);
    const ans = Array.isArray(body.answers) ? body.answers : [];
    if (ans.length !== quiz.length || ans.some(a => !Number.isInteger(a) || a < 0 || a > 9)) return json({ error: 'أجب عن جميع الأسئلة' }, 400);
    const score = Math.round(quiz.filter((q, i) => ans[i] === q.ans).length / quiz.length * 100);
    const pass = r.passPct || 70;
    const q = { best: 0, tries: 0, passed: false, ...(p.quiz[s.id] || {}) };
    q.tries++; q.best = Math.max(q.best, score); q.last = score; q.at = now(); if (score >= pass) q.passed = true;
    p.quiz[s.id] = q; p.tries.push({ sec: s.id, score, at: now() });
    out = { score, passed: score >= pass, pass };
  }
  let doneNow = false;
  if (!p.done && readState(r, p, st).ready) { p.done = true; p.doneAt = now(); doneNow = true }
  if (kind === 'done' && !doneNow) return json({ ok: true, done: !!p.done, doneNow: false });
  if (!await putIf(S, 'readprog', id, p, me, cur.ver)) return json({ error: 'تغيّر تقدّمك أثناء الحفظ، أعد المحاولة' }, 409);
  if (kind === 'quiz') await S.log(me, ses.role, 'reading.quiz', 'readprog', id, 1, `${r.title} / ${body.secId}: ${out.score}%`);
  if (doneNow) await S.log(me, ses.role, 'reading.complete', 'readprog', id, 1, r.title);
  return json({ ok: true, ...out, done: !!p.done, doneNow, row: p, ver: cur.ver + 1 });
}

/* ثواني القراءة يكتبها قارئ الصفحات في المتصفح كل ثانية، فكان يكفي إرسال
   pages:{1:999,…} لتُعدّ المادة مقروءة. الآن تُقاس زيادتها على ساعةٍ في
   الخادم لكل مستخدم: رصيدٌ ينمو بالزمن الحقيقي (بهامشٍ للتسريع وفروق
   التوقيت)، وكل ثانيةٍ تُضاف لأي صفحةٍ في أي مادةٍ تُخصم منه. والرصيد
   المدّخر له سقف، فالانقطاع الطويل لا يصير ساعاتِ قراءةٍ جاهزة. */
const RD_RATE = 1.6, RD_CAP = 600, RD_START = 5;
const pagesGain = (o, n) => { const a = (o && o.pages) || {}, b = (n && n.pages) || {}; let d = 0; for (const k of Object.keys(b)) d += Math.max(0, (+b[k] || 0) - (+a[k] || 0)); return d };
async function readClock(S, me, d) {
  const id = me + '|~rclock', t = Date.now();
  const cur = await S.row('watch', id), c = cur && !cur.deleted ? cur.obj : null;
  const credit = c ? Math.min(RD_CAP, (+c.credit || 0) + Math.max(0, (t - (+c.last || t)) / 1000) * RD_RATE) : RD_START;
  if (d > credit) return false;
  const obj = { id, credit: credit - d, last: t };
  return c ? putIf(S, 'watch', id, obj, me, cur.ver) : putNew(S, 'watch', id, obj, me);
}

/* ما يُخفى عن الكاتب عند القراءة لا تمحوه كتابته: الحقل المحجوب (مرسل
   الإشعار المجهَّل، كاتب التعليق المجهول، ترشيح المادة في الاستبانة)
   والقيمة المختصرة التي لم يغيّرها تعود كما هي مخزّنة، والقائمة التي أضاف
   إلى آخرها تُبنى على أصلها المخزّن ثم ما أضافه. */
function unproject(cur, view, next) {
  if (!view || view === cur) return next;
  const J = JSON.stringify, out = { ...next };
  for (const k of Object.keys(cur)) {
    if (k === 'id') continue;
    const vv = k in view ? J(view[k]) : undefined;
    if (J(cur[k]) === vv) continue;
    if (!(k in view)) { if (!(k in next)) out[k] = cur[k]; continue }
    if (J(next[k]) === vv) { out[k] = cur[k]; continue }
    if (Array.isArray(cur[k]) && Array.isArray(view[k]) && Array.isArray(next[k]) && view[k].length === cur[k].length
      && J(next[k].slice(0, view[k].length)) === vv) out[k] = [...cur[k], ...next[k].slice(view[k].length)];
  }
  return out;
}

async function sync(ses, S, ops) {
  const ctx = await readCtx(ses, S);
  // ردود التعارض والرفض كانت تُعيد الصف كاملًا، فتلتف على ترشيح القراءة:
  // يكفي إرسال عملية بإصدار خاطئ على أي معرّف لاستخراج محتواه. تُرشَّح الآن.
  const vis = (col, o) => (o ? readFilter(ses, col, o, ctx) : null) || null;
  /* والصف الذي لا يراه الطالب يُجاب عنه كأنه غير موجود: كان ردّ التعارض
     يحمل إصداره وحذفه وإن حُجبت بياناته، فيُعرف به وجود محاولات الزملاء
     وإنجازاتهم من معرّفاتها المتوقَّعة. ويُعدّ محجوبًا كذلك ما يصل الطالب
     مختصرًا بمعرّفٍ مبهم: معرّفه الحقيقي ليس مما يعرفه. */
  const hidden = (col, id, o) => { if (!o) return false; const f = readFilter(ses, col, o, ctx); return !f || (f.id != null && f.id !== id) };
  const results = [];
  for (const op of (ops || []).slice(0, 500)) {
    const { col, id } = op;
    if (!COLS.includes(col) || !id) { results.push({ col, id, ok: false, reason: 'مجموعة غير معروفة' }); continue }
    // الإعدادات صفٌّ واحد: صفٌّ ثانٍ في المجموعة كان يُقرأ بدلها ثم يُكتب فوقها
    if (col === 'settings' && id !== 'settings') { results.push({ col, id, ok: false, denied: true, reason: 'الإعدادات صفٌّ واحد' }); continue }
    const cur0 = await S.row(col, id);
    const masked = !!cur0 && hidden(col, id, cur0.obj);
    const cur = masked ? null : cur0;
    const curObj = cur && !cur.deleted ? cur.obj : null, curVer = cur ? cur.ver : 0;
    if ((op.base || 0) !== curVer && !(col === 'audit' && !curObj)) {
      results.push({ col, id, ok: false, conflict: true, reason: 'تم تعديل هذا السجل من مستخدم آخر قبل حفظك', ver: curVer, data: vis(col, curObj), deleted: !!(cur && cur.deleted) });
      await S.log(ses.user.id, ses.role, 'conflict', col, id, 0, 'base ' + (op.base || 0) + ' ≠ ' + curVer);
      continue;
    }
    const del = !!op.delete;
    if (del && !curObj) { results.push({ col, id, ok: true, ver: curVer }); continue }
    let newObj = del ? null : op.data;
    if (!del && (!newObj || typeof newObj !== 'object' || (newObj.id !== id && col !== 'settings'))) { results.push({ col, id, ok: false, reason: 'بيانات غير صالحة' }); continue }
    if (!del && !curObj) newObj = stamp(ses, col, newObj);
    if (!del && curObj) newObj = unproject(curObj, readFilter(ses, col, curObj, ctx), newObj);
    const sane = del ? true : validate(col, newObj);
    if (sane !== true) {
      results.push({ col, id, ok: false, denied: true, reason: sane, ver: curVer, data: vis(col, curObj) });
      await S.log(ses.user.id, ses.role, 'invalid', col, id, 0, sane);
      continue;
    }
    const verdict0 = authorize(ses, col, curObj, newObj, del, ctx);
    /* من يسجّل نفسه: لا في دورةٍ مضى موعدها أو أُغلق تسجيلها (كان يُقبل ويصله
       تأكيد)، ولا يأخذ مقعدًا والدورة ممتلئة أو لها منتظرون، بل يدخل الانتظار.
       وإدارة التدريب تسجّل من شاءت متى شاءت، كتسجيل حضورٍ بعد الدورة. */
    const verdict = verdict0 === true && col === 'enrolls' && !curObj && !del && newObj.userId === ses.user.id && ses.role !== 'trainmgr'
      ? await enrollGate(S, newObj)
      : verdict0;
    if (verdict === 'skip') { results.push({ col, id, ok: true, ver: curVer }); continue }
    if (verdict !== true) {
      results.push({ col, id, ok: false, denied: true, reason: verdict, ver: curVer, data: vis(col, curObj) });
      await S.log(ses.user.id, ses.role, 'denied', col, id, 0, verdict + ' | الحقول: ' + changed(curObj, newObj).join(','));
      continue;
    }
    if (col === 'readprog' && !del && newObj.userId === ses.user.id) {
      const d = pagesGain(curObj, newObj);
      if (d > 0 && !(await readClock(S, ses.user.id, d))) {
        results.push({ col, id, ok: false, denied: true, reason: 'ثواني القراءة أسرع من الوقت الفعلي', ver: curVer, data: vis(col, curObj) });
        await S.log(ses.user.id, ses.role, 'denied', col, id, 0, 'read clock +' + d);
        continue;
      }
    }
    // معرّفٌ محجوزٌ بصفٍّ لا يراه: لا يُكتب فوقه
    if (masked) {
      results.push({ col, id, ok: false, denied: true, reason: 'المعرّف محجوز', ver: 0, data: null });
      await S.log(ses.user.id, ses.role, 'denied', col, id, 0, 'hidden id');
      continue;
    }
    // كتابة ذرّية: زيادة العدّاد ثم الكتابة بشرط أن الإصدار لم يتغيّر منذ القراءة
    const ver = curVer + 1, data = JSON.stringify(del ? curObj : newObj);
    const res = await S.db.batch([
      S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"),
      S.db.prepare(`INSERT INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES(?,?,?,?,(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),?,?,?)
        ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, ver=excluded.ver, seq=excluded.seq, deleted=excluded.deleted, at=excluded.at, by=excluded.by WHERE rows.ver=?`)
        .bind(col, id, data, ver, del ? 1 : 0, now(), ses.user.id, curVer)
    ]);
    if (!res[1].meta.changes) {
      const fresh0 = await S.row(col, id), fresh = fresh0 && hidden(col, id, fresh0.obj) ? null : fresh0;
      results.push({ col, id, ok: false, conflict: true, reason: 'تم تعديل هذا السجل من مستخدم آخر قبل حفظك', ver: fresh ? fresh.ver : 0, data: fresh && !fresh.deleted ? vis(col, fresh.obj) : null, deleted: !!(fresh && fresh.deleted) });
      continue;
    }
    if (col !== 'audit') await S.log(ses.user.id, ses.role, del ? 'delete' : (curObj ? 'update' : 'insert'), col, id, 1, changed(curObj, newObj).slice(0, 8).join(','));
    if (col === 'users' && !del && newObj.email) await ensureAuth(S, newObj);
    if (col === 'retakes' && !del && newObj.status === 'approved' && !(curObj && curObj.status === 'approved')) await rewatchReset(S, newObj, ses.user.id);
    // مقعدٌ فرغ بإلغاءٍ أو حذف، أو مقاعد زِيدت: يترقّى أقدم المنتظرين
    if (col === 'enrolls' && curObj && ACTIVE_ENR.includes(curObj.status) && (del || !ACTIVE_ENR.includes(newObj.status))) await promoteWait(S, curObj.courseId, ses.user.id);
    if (col === 'courses' && !del && curObj && newObj.seats != null && (curObj.seats == null || newObj.seats > curObj.seats)) await promoteWait(S, id, ses.user.id);
    /* الحساب الموقوف أو المحذوف تُلغى جلساته. كانت تُعلَّق فقط: تُرفض ما
       دام موقوفًا، ثم تعود صالحةً كما هي إن أُعيد تفعيله أو أُنشئ من جديد. */
    if (col === 'users' && (del || newObj.active === false)) await S.db.prepare('DELETE FROM sessions WHERE user_id=?').bind(id).run();
    results.push({ col, id, ok: true, ver });
  }
  return { seq: await S.seq(), results };
}

// كل مستخدم جديد يحصل على سجل دخول بلا كلمة مرور؛ يصدر له مسؤول النظام كلمة مرور مؤقتة
async function ensureAuth(S, u) {
  const e = await S.db.prepare('SELECT user_id FROM auth WHERE user_id=?').bind(u.id).first();
  if (e) { await S.db.prepare('UPDATE auth SET email=? WHERE user_id=?').bind(u.email.toLowerCase(), u.id).run().catch(() => {}); return }
  await S.db.prepare('INSERT OR IGNORE INTO auth(user_id,email,salt,hash) VALUES(?,?,?,?)').bind(u.id, u.email.toLowerCase(), '', '').run();
}

// حساب تجريبي جاهز لشخص يجرّب المنصة كموظف حقيقي (يُعاد ضبطه كل مرة)
async function seedGuest(S, ses) {
  const G = 'u_guest', day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const put = async (col, o) => {
    const cur = await S.row(col, o.id), ver = (cur ? cur.ver : 0) + 1;
    await S.db.batch([
      S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"),
      S.db.prepare(`INSERT INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES(?,?,?,?,(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq'),0,?,?)
        ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, ver=excluded.ver, seq=excluded.seq, deleted=0, at=excluded.at, by=excluded.by`).bind(col, o.id, JSON.stringify(o), ver, now(), ses.user.id)
    ]);
  };
  // امسح أي سجلات سابقة للحساب (إعادة ضبط)
  const { results: old } = await S.db.prepare("SELECT col,id,data FROM rows WHERE deleted=0 AND col<>'users'").all();
  for (const r of old) { const o = JSON.parse(r.data); if (o.userId === G || o.empId === G || o.to === G || o.by === G) await S.db.batch([S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"), S.db.prepare("UPDATE rows SET deleted=1, ver=ver+1, seq=(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq') WHERE col=? AND id=?").bind(r.col, r.id)]) }
  const u = { id: G, name: 'ضيف المنصة', email: 'guest@qb.org.sa', roles: ['employee'], deptId: 'S11', jobId: 'J1', managerId: 'u_abdulaziz', title: 'منسق حلقات', empNo: 'QB-9001', active: true };
  await put('users', u);
  const t = new Date().toISOString();
  // 1) دورة حضورية قريبة مسجّل فيها
  await put('enrolls', { id: 'en_guest_c1', userId: G, courseId: 'c1', status: 'registered', at: day(-5), by: G, att: null, pre: null, post: null });
  // 2) دورة مكتملة تنتظر تقييمه + شهادتها
  await put('enrolls', { id: 'en_guest_p4', userId: G, courseId: 'p4', status: 'completed', at: '2026-08-10', by: G, att: true, pre: null, post: null });
  await put('completions', { id: 'cp_guest_p4', userId: G, kind: 'c', refId: 'p4', date: '2026-08-22', hours: 6, cert: 'QB-2026-G0001' });
  // 3) دورة مسجّلة بدأها ووقف في الدرس الثاني
  await put('libenr', { id: 'le_guestL1', userId: G, libId: 'L1', at: day(-3) + 'T08:00:00Z', status: 'registered' });
  await put('progress', { id: G + '|L1a', userId: G, lessonId: 'L1a', watched: [[0, 15]], pos: 15, max: 15, dur: 15, plays: 1, updated: t });
  await put('progress', { id: G + '|L1b', userId: G, lessonId: 'L1b', watched: [[0, 6]], pos: 6, max: 6, dur: 15, plays: 1, updated: t });
  // 4) زيارة ميدانية رجّعها رئيسه للتعديل
  await put('visits', { id: 'vs_guest', userId: G, mgrId: 'u_abdulaziz', org: 'جمعية تحفيظ القرآن بعنيزة', people: 'أ. سعد المحمد — مشرف الحلقات', date: day(-12), goals: 'الاطلاع على آلية متابعة الحلقات.', start: '09:00', end: '11:00', durMin: 120, topics: 'آلية المتابعة الأسبوعية.', results: 'استفدنا.', recs: '', attach: [], status: 'returned', at: day(-11) + 'T09:00:00Z', submittedAt: day(-11) + 'T09:00:00Z', mgrNote: 'اكتب النتائج بتفصيل أكثر: وش الشي اللي بنطبقه عندنا؟', decisions: [{ at: day(-11) + 'T09:00:00Z', by: G, action: 'submit', note: '' }, { at: day(-9) + 'T10:00:00Z', by: 'u_abdulaziz', action: 'return', note: 'اكتب النتائج بتفصيل أكثر: وش الشي اللي بنطبقه عندنا؟' }], decidedAt: day(-9) + 'T10:00:00Z' });
  // 5) دورة خارجية معتمدة (تحسب في ساعاته)
  await put('extreq', { id: 'ex_guest', userId: G, title: 'مهارات التعليم عن بعد لمعلمي القرآن', provider: 'أكاديمية تبيان', trainer: '', date: '2026-10-05', hours: 8, field: 'quran', desc: '', skills: '', certFile: '', attach: [], status: 'approved', at: '2026-10-06T09:00:00Z', decidedAt: '2026-10-08T09:00:00Z', decisions: [{ at: '2026-10-06T09:00:00Z', by: G, action: 'submit', note: '' }, { at: '2026-10-08T09:00:00Z', by: 'u_noura', action: 'approve', note: '' }] });
  // 6) رسالة ترحيب
  await put('mails', { id: 'ml_guest_welcome', to: G, subj: 'هلا فيك في منصة التطوير والتدريب', title: 'حسابك جاهز', body: '<p>هذا حساب تجريبي كموظف في قسم الحلقات. في الرئيسية بتلقى اللي يحتاجك: دورة قريبة، دورة مسجّلة تكمّلها، تقييم، وزيارة رجّعها رئيسك. جرّب كل شي براحتك.</p>', cta: 'الرئيسية', go: 'home', date: day(0), at: t, unread: true, from: 'منصة التطوير والتدريب' });
  // كلمة مرور مؤقتة
  const pw = tempPassword(), salt = rand(8);
  await S.db.prepare('INSERT INTO auth(user_id,email,salt,hash,fails,locked_until,must_change) VALUES(?,?,?,?,0,0,1) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email, salt=excluded.salt, hash=excluded.hash, fails=0, locked_until=0, must_change=1')
    .bind(G, u.email, salt, await hashPw(pw, salt)).run();
  await S.db.prepare('DELETE FROM sessions WHERE user_id=?').bind(G).run();
  await S.log(ses.user.id, ses.role, 'demo.guest', 'users', G, 1, 'reset guest');
  return { email: u.email, password: pw };
}

/* حجز محاولةٍ في عدّادٍ له نافذة: أول محاولة تفتح النافذة، وبلوغ الحدّ
   يقفل إلى نهاية مدة القفل، وانقضاء النافذة أو القفل يعيد العدّ من واحد.
   يُرجع رقم المحاولة، أو null إن كان مقفلًا الآن. */
async function failSlot(S, userId, ip, max, win, lock, t0) {
  const r = await S.db.prepare(`INSERT INTO login_fails(user_id,ip,fails,locked_until) VALUES(?1,?2,1,?3+?4)
    ON CONFLICT(user_id,ip) DO UPDATE SET
      fails = CASE WHEN login_fails.locked_until<=?3 THEN 1 ELSE login_fails.fails+1 END,
      locked_until = CASE WHEN login_fails.locked_until<=?3 THEN ?3+?4 WHEN login_fails.fails+1>=?5 THEN ?3+?6 ELSE login_fails.locked_until END
    WHERE login_fails.locked_until<=?3 OR login_fails.fails<?5
    RETURNING fails`).bind(userId, ip, t0, win, max, lock).first();
  return r ? r.fails : null;
}

/* الجهاز المعروف: كعكةٌ تُكتب بعد كل دخولٍ ناجح، باسمٍ مشتقٍّ من الحساب
   (فلكل حسابٍ دخل من المتصفح كعكته)، وقيمتها رقمٌ عشوائي وختمه. لا تُرسل
   إلا إلى بوابة الدخول، ولا تقرؤها الصفحة، ولا تُدخل أحدًا: أثرها كله أن
   أخطاء هذا الجهاز تُعدّ وحدها. */
const DEVICE_DAYS = 180;
async function devKey(S) {
  return crypto.subtle.importKey('raw', enc.encode('device|' + await vSecret(S)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
async function devName(S, userId) {
  return 'qbd_' + hex(await crypto.subtle.sign('HMAC', await devKey(S), enc.encode('name|' + userId))).slice(0, 16);
}
async function devMac(S, userId, nonce) {
  return hex(await crypto.subtle.sign('HMAC', await devKey(S), enc.encode('dev|' + userId + '|' + nonce))).slice(0, 32);
}
async function trustedDevice(S, req, userId) {
  const name = await devName(S, userId);
  const m = new RegExp('(?:^|;\\s*)' + name + '=([a-f0-9]{24})\\.([a-f0-9]{32})(?:;|$)').exec(req.headers.get('Cookie') || '');
  if (!m) return null;
  return m[2] === await devMac(S, userId, m[1]) ? m[1] : null;
}
async function deviceCookie(S, userId, nonce) {
  const n = nonce || rand(12);
  return `${await devName(S, userId)}=${n}.${await devMac(S, userId, n)}; HttpOnly; Secure; SameSite=Strict; Path=/api/login; Max-Age=${DEVICE_DAYS * 86400}`;
}

/* ===== النسخة الاحتياطية: يكتبها الخادم ويختمها =====
   كانت الواجهة تجمعها من بياناتها ثم تقبل الاستعادةُ أي ملفٍّ بالصيغة،
   فيُعدَّل الملف باليد ويُستعاد: أدوارٌ جديدة لحساب المستعيد نفسه، وسجلات
   تدريبٍ لا يكتبها مسؤول النظام. الآن ينزّلها الخادم كاملةً بختمٍ من سرّه
   (HMAC)، والاستعادة لا تقبل إلا ملفًّا ختمه لم يتغيّر. */
async function backupMac(S, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode('backup|' + await vSecret(S)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(text)));
}
async function backup(ses, S) {
  if (ses.role !== 'sysadmin') { await S.log(ses.user.id, ses.role, 'denied', 'backup', '', 0, 'backup'); return json({ error: 'النسخ الاحتياطي لمسؤول النظام وحده' }, 403) }
  const cur = await S.row('settings', 'settings');
  const settings = cur && !cur.deleted ? cur.obj : {};
  const d = { app: 'qb-training', schemaV: settings.schemaV || 2, at: now(), by: ses.user.email || '', settings };
  for (const c of COLS) if (c !== 'settings') d[c] = [];
  const { results } = await S.db.prepare('SELECT col,data FROM rows WHERE deleted=0 ORDER BY col, id').all();
  for (const r of results) if (r.col !== 'settings' && d[r.col]) d[r.col].push(JSON.parse(r.data));
  d.mac = await backupMac(S, JSON.stringify(d));
  await S.log(ses.user.id, ses.role, 'backup', 'data', '', 1, results.length + ' rows');
  return json(d, 200, { 'Cache-Control': 'no-store' });
}

/* طلبات الكتابة من صفحات المنصة وحدها. الكعكة SameSite=Strict تمنع
   المواقع الغريبة من الكتابة بجلسة المستخدم، لكنها لا تمنع نموذجًا من
   موقعٍ آخر يُدخل المتصفح في حساب المهاجم، ولا تمنع نطاقًا شقيقًا. */
function crossSite(req, url) {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const ct = (req.headers.get('Content-Type') || '').toLowerCase();
  if (!ct.startsWith('application/json')) return true;
  const o = req.headers.get('Origin');
  if (o && o !== url.origin) return true;
  const sf = req.headers.get('Sec-Fetch-Site');
  if (sf && sf !== 'same-origin' && sf !== 'none') return true;
  return false;
}

async function api(req, env, url) {
  const S = new Store(env.DB);
  const body = async () => { try { return await req.json() } catch (e) { return {} } };
  const p = url.pathname;
  if (crossSite(req, url)) return json({ error: 'طلب من خارج المنصة' }, 403);

  if (p === '/api/login' && req.method === 'POST') {
    const { email, password } = await body();
    const a = await S.db.prepare('SELECT * FROM auth WHERE email=?').bind(String(email || '').toLowerCase().trim()).first();
    const bad = () => json({ error: 'البريد أو كلمة المرور غير صحيحة' }, 401);
    const locked = () => json({ error: 'الحساب مقفل مؤقتًا بعد محاولات فاشلة. حاول بعد دقائق.' }, 429);
    if (!a) { await S.log('', '', 'login.fail', '', '', 0, 'unknown ' + String(email).slice(0, 80)); return bad() }
    if (!a.hash) return json({ error: 'لم تُفعَّل كلمة مرور لهذا الحساب بعد. اطلب من مسؤول النظام إصدار كلمة مرور مؤقتة.' }, 401);
    /* القفل كان على الحساب كله: خمس محاولاتٍ خاطئة من أي أحدٍ في أي مكان
       تقفله على صاحبه، والعدّاد لا يعود إلى الصفر بانقضاء القفل، فمحاولةٌ
       واحدة بعده تقفله من جديد. فيبقى أي حساب — ومنه حساب مسؤول النظام
       المنشور بريده — مقفلًا ما دام أحدٌ يرسل كل خمس دقائق محاولة.
       الآن: القفل الأول على الحساب من هذا العنوان وحده (٥ في ٥ دقائق)،
       والسقف العام للحساب أوسع (٣٠ في ١٥ دقيقة)، والعدّادان يعودان إلى
       الصفر بانقضاء نافذتهما. والمحاولة تُحجز ذرّيًّا قبل فحص كلمة المرور. */
    const t0 = Date.now(), ip = String(req.headers.get('CF-Connecting-IP') || 'local').slice(0, 64);
    /* ويبقى أن من يشارك صاحب الحساب شبكته (شبكة المكتب خلف عنوانٍ واحد)
       يقفله عليه، ومن عنوانين فأكثر يبلغ السقف العام. فالجهاز الذي دخل
       منه صاحب الحساب قبلُ يحمل كعكةً مختومةً بسرّ الخادم، وله عدّادٌ
       خاصٌّ به لا يمسّه غيره: لا يقفله عنوانٌ مشترك ولا السقف العام.
       والجهاز الجديد يمرّ بالعدّادين كما كان. */
    const dev = await trustedDevice(S, req, a.user_id);
    if (dev) {
      if (!(await failSlot(S, a.user_id, 'dev:' + dev, 10, 15 * 60e3, 15 * 60e3, t0))) return locked();
    } else {
      if (!(await failSlot(S, a.user_id, ip, 5, 5 * 60e3, 5 * 60e3, t0))) return locked();
      const acct = await S.db.prepare(`UPDATE auth SET
          fails = CASE WHEN locked_until<=?1 THEN 1 ELSE fails+1 END,
          locked_until = CASE WHEN locked_until<=?1 THEN ?1+?2 WHEN fails+1>=?3 THEN ?1+?2 ELSE locked_until END
        WHERE user_id=?4 AND (locked_until<=?1 OR fails<?3) RETURNING fails`).bind(t0, 15 * 60e3, 30, a.user_id).first();
      if (!acct) return locked();
    }
    if (await hashPw(String(password || ''), a.salt) !== a.hash) {
      await S.log(a.user_id, '', 'login.fail', '', '', 0, 'bad password' + (dev ? ' (known device)' : '')); return bad();
    }
    const u = await S.user(a.user_id); if (!u || u.active === false) return json({ error: 'الحساب موقوف' }, 403);
    await S.db.batch([
      S.db.prepare('UPDATE auth SET fails=0, locked_until=0 WHERE user_id=?').bind(a.user_id),
      S.db.prepare('DELETE FROM login_fails WHERE user_id=? AND ip IN (?,?)').bind(a.user_id, ip, 'dev:' + (dev || ''))
    ]);
    const token = rand(24);
    await S.db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(token, u.id, Date.now()).run();
    await S.log(u.id, '', 'login', '', '', 1, dev ? 'known device' : '');
    const res = json({ user: u, mustChange: !!a.must_change }, 200, { 'Set-Cookie': `qbs=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}` });
    res.headers.append('Set-Cookie', await deviceCookie(S, u.id, dev));
    return res;
  }
  if (p === '/api/logout') {
    const s = await session(req, S);
    if (s) { await S.db.prepare('DELETE FROM sessions WHERE token=?').bind(s.token).run(); await S.log(s.user.id, s.role, 'logout', '', '', 1, '') }
    return json({ ok: true }, 200, { 'Set-Cookie': 'qbs=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Strict' });
  }
  // أرقام الشاشة العامة: لا مُدخلات، GET فقط، أعداد مجمّعة بلا أي بيانات شخصية.
  // تُخزَّن على الحافة 10 دقائق حتى لا تلمس قاعدة البيانات مع كل زيارة.
  if (p === '/api/public/stats') {
    if (req.method !== 'GET') return json({ error: 'غير مسموح' }, 405);
    const LIVE = "deleted=0 AND COALESCE(json_extract(data,'$.demo'),0)=0";
    const count = async (...cols) => {
      const q = cols.map(() => '?').join(',');
      const r = await S.db.prepare(`SELECT COUNT(*) c FROM rows WHERE col IN (${q}) AND ${LIVE}`).bind(...cols).first();
      return (r && r.c) || 0;
    };
    const hours = async () => {
      const r = await S.db.prepare(
        `SELECT SUM(CAST(COALESCE(json_extract(data,'$.hours'),json_extract(data,'$.creditHours'),0) AS REAL)) h
           FROM rows WHERE col IN ('courses','libs') AND ${LIVE}`
      ).first();
      return Math.round((r && r.h) || 0);
    };
    /* مسارات الأدلة مضمّنة في الواجهة لا صفوفًا في القاعدة، فلا يراها
       العدّ. تُحسب هنا، ولا تُحسب مرتين لو صار لأحدها صفٌّ بمشاركين. */
    const BUILTIN = ['leaders', 'edu_mgr', 'edu_head', 'edu_staff', 'comm_mgr', 'comm_head', 'comm_staff'];
    const trackCount = async () => {
      const r = await S.db.prepare(`SELECT id FROM rows WHERE col='tracks' AND ${LIVE}`).all();
      const own = (r.results || []).map(x => x.id).filter(id => !BUILTIN.includes(id));
      return own.length + BUILTIN.length;
    };
    const [courses, tracks, certs, hrs] = await Promise.all([
      count('courses', 'libs'), trackCount(), count('completions'), hours()
    ]);
    /* أسماء المنجزين على صفحةٍ يفتحها أي أحد: طلبتها الجمعية. فلا يخرج
       منها إلا الاسم الأول واللقب والإنجاز وتاريخه — لا قسم ولا بريد ولا
       ترتيب ولا تقصير. ويُطفئها مسؤول النظام من الإعدادات متى شاء. */
    let honors = [];
    const on = (await setts(S)).publicHonors !== false;
    if (on) {
      const rs = await S.db.prepare(
        `SELECT data FROM rows WHERE col='completions' AND ${LIVE}
           AND COALESCE(json_extract(data,'$.pending'),0)=0
           AND COALESCE(json_extract(data,'$.cert'),'')<>''
         ORDER BY json_extract(data,'$.date') DESC LIMIT 40`).all();
      const names = new Map(), titles = new Map();
      const short = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean);
        return w.length > 2 ? w[0] + ' ' + w[w.length - 1] : w.join(' ') };
      for (const r of (rs.results || [])) {
        if (honors.length >= 8) break;
        let c; try { c = JSON.parse(r.data) } catch (e) { continue }
        if (!names.has(c.userId)) { const u = await S.user(c.userId); names.set(c.userId, u && u.active !== false ? short(u.name) : '') }
        const nm = names.get(c.userId); if (!nm) continue;
        const key = (c.kind === 'c' ? 'courses:' : 'libs:') + c.refId;
        if (!titles.has(key)) { const t = await S.row(c.kind === 'c' ? 'courses' : 'libs', String(c.refId)); titles.set(key, t && !t.deleted ? (t.obj.title || '') : '') }
        honors.push({ name: nm, what: titles.get(key) || 'دورة', date: c.date || '' });
      }
    }
    return json({ courses, tracks, certs, hours: hrs, honors }, 200, { 'Cache-Control': 'public, max-age=600' });
  }

  const ses = await session(req, S);
  if (!ses) return json({ error: 'انتهت الجلسة، سجّل الدخول من جديد' }, 401);
  if (p === '/api/me') return json({ user: ses.user, role: ses.role, mustChange: ses.mustChange });
  /* كلمة المرور المؤقتة يعرفها من أصدرها ومن سلّمها. كان تغييرها مطلوبًا في
     النافذة وحدها، فيغلقها Esc ويتنقّل صاحبها في المنصة كلها بها والخادم
     يقبل. لا يُقبل الآن ما سوى تغييرها حتى تتغيّر (والخروج قبل هذا الحدّ). */
  if (ses.mustChange && p !== '/api/password/change') return json({ error: 'غيّر كلمة المرور المؤقتة أولًا', mustChange: true }, 403);
  if (p === '/api/progress' && req.method === 'POST') return watchTick(ses, S, await req.json().catch(() => ({})));
  if (p === '/api/exam' && req.method === 'POST') return examSubmit(ses, S, await req.json().catch(() => ({})));
  if (p === '/api/lib/claim' && req.method === 'POST') return libClaim(ses, S, await req.json().catch(() => ({})));
  if (p === '/api/read/quiz' && req.method === 'POST') return readAct(ses, S, await req.json().catch(() => ({})), 'quiz');
  if (p === '/api/read/done' && req.method === 'POST') return readAct(ses, S, await req.json().catch(() => ({})), 'done');
  if (p === '/api/data') return json(await snapshot(ses, S));
  if (p === '/api/changes') return json(await changes(ses, S, +url.searchParams.get('since') || 0));
  if (p === '/api/sync' && req.method === 'POST') { const b = await body(); return json(await sync(ses, S, b.ops)) }
  if (p === '/api/backup' && req.method === 'GET') return backup(ses, S);
  if (p === '/api/sanad' || p.startsWith('/api/sanad/')) return sanadApi(req, env, S, ses, await setts(S), p.slice(10), json);
  if (p === '/api/restore' && req.method === 'POST') { const r = await restoreBackup(ses, S, await body(), { COLS, validate, now, rand, mac: t => backupMac(S, t) }); return json(r.body, r.status) }
  if (p === '/api/cert/link') {
    const id = url.searchParams.get('id') || '';
    const r = await S.row('completions', id);
    /* الجواب واحدٌ لما لا يوجد ولما لا يحق للطالب: كان ٤٠٣ للموجود و٤٠٤
       للمعدوم، فيُعرف به من أتمّ من الزملاء وأيّ مادة من معرّفها المتوقَّع. */
    const none = () => json({ error: 'الشهادة غير موجودة' }, 404);
    if (!r || r.deleted) return none();
    const own = r.obj.userId === ses.user.id;
    const mgr = ses.role === 'trainmgr' || ses.role === 'sysadmin';
    const line = ses.role === 'linemgr' && ((await S.user(r.obj.userId)) || {}).managerId === ses.user.id;
    if (!own && !mgr && !line) return none();
    if (r.obj.pending || !r.obj.cert) return json({ error: 'الشهادة لم تُعتمد بعد' }, 409);
    return json({ url: url.origin + '/v/' + id + '.' + (await vCode(S, id)) });
  }
  /* الحساب يُنشأ بصفّ auth بلا ملحٍ ولا بصمة، فلا يدخل صاحبه حتى
     تُصدَر له كلمة مرور. والجدول كان يقول «نشط» عن حسابٍ لا يُدخل
     إليه: مسؤول النظام يراه جاهزًا وصاحبه محجوبٌ عن الباب. ولا سبيل
     للعميل أن يعرف، لأن auth ليست من صفوف المزامنة. */
  if (p === '/api/auth/pending' && req.method === 'GET') {
    if (ses.role !== 'sysadmin') return json({ error: 'لمسؤول النظام وحده' }, 403);
    const r = await S.db.prepare("SELECT user_id FROM auth WHERE hash IS NULL OR hash=''").all();
    return json({ ids: (r.results || []).map(x => x.user_id) });
  }
  if (p === '/api/password/reset' && req.method === 'POST') {
    const b = await body();
    if (ses.role !== 'sysadmin') { await S.log(ses.user.id, ses.role, 'denied', 'auth', b.userId, 0, 'reset password'); return json({ error: 'إصدار كلمات المرور لمسؤول النظام فقط' }, 403) }
    const u = await S.user(b.userId); if (!u) return json({ error: 'مستخدم غير موجود' }, 404);
    if (u.id === ses.user.id) return json({ error: 'غيّر كلمة مرورك من «ملفي الشخصي»' }, 400);
    const pw = tempPassword(), salt = rand(8);
    await S.db.prepare('INSERT INTO auth(user_id,email,salt,hash,fails,locked_until,must_change) VALUES(?,?,?,?,0,0,1) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email, salt=excluded.salt, hash=excluded.hash, fails=0, locked_until=0, must_change=1')
      .bind(u.id, u.email.toLowerCase(), salt, await hashPw(pw, salt)).run();
    await S.db.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id).run();
    await S.db.prepare('DELETE FROM login_fails WHERE user_id=?').bind(u.id).run();
    await S.log(ses.user.id, ses.role, 'password.reset', 'auth', u.id, 1, u.name);
    return json({ password: pw, name: u.name, email: u.email });
  }
  if (p === '/api/password/change' && req.method === 'POST') {
    const b = await body();
    /* القاعدة تُفحص قبل كلمة المرور الحالية: كان الجواب يختلف بين حاليةٍ
       صحيحة وخاطئة ولو رُفضت الجديدة، فيُجرَّب التخمين بلا أثر. والتخمين
       الآن محدود (٥ في ١٥ دقيقة) ومسجَّل. */
    const np = String(b.next || '');
    if (np.length < 8 || !/[A-Za-z]/.test(np) || !/\d/.test(np)) return json({ error: 'كلمة المرور الجديدة: 8 أحرف على الأقل، وتضم حروفًا وأرقامًا' }, 400);
    const a = await S.db.prepare('SELECT * FROM auth WHERE user_id=?').bind(ses.user.id).first();
    if (!a) return json({ error: 'كلمة المرور الحالية غير صحيحة' }, 400);
    const n = await failSlot(S, ses.user.id, 'pwchange', 5, 15 * 60e3, 15 * 60e3, Date.now());
    if (!n) return json({ error: 'محاولاتٌ كثيرة. حاول بعد ربع ساعة.' }, 429);
    if (await hashPw(String(b.current || ''), a.salt) !== a.hash) {
      await S.log(ses.user.id, ses.role, 'password.fail', 'auth', ses.user.id, 0, 'current #' + n);
      return json({ error: 'كلمة المرور الحالية غير صحيحة' }, 400);
    }
    const salt = rand(8);
    await S.db.prepare('UPDATE auth SET salt=?, hash=?, must_change=0 WHERE user_id=?').bind(salt, await hashPw(np, salt), ses.user.id).run();
    await S.db.prepare('DELETE FROM sessions WHERE user_id=? AND token<>?').bind(ses.user.id, ses.token).run();
    await S.db.prepare("DELETE FROM login_fails WHERE user_id=? AND ip='pwchange'").bind(ses.user.id).run();
    await S.log(ses.user.id, ses.role, 'password.change', 'auth', ses.user.id, 1, '');
    return json({ ok: true });
  }
  if (p === '/api/demo/guest' && req.method === 'POST') {
    if (ses.role !== 'sysadmin') return json({ error: 'لمسؤول النظام فقط' }, 403);
    return json(await seedGuest(S, ses));
  }
  if (p === '/api/events') {
    if (ses.role !== 'sysadmin') return json({ error: 'غير مصرّح' }, 403);
    const { results } = await S.db.prepare('SELECT * FROM events WHERE seq>? ORDER BY seq LIMIT 500').bind(+url.searchParams.get('since') || 0).all();
    return json(results);
  }
  return json({ error: 'not found' }, 404);
}

// ===== صفحة تحقّق عامة من شهادة: /v/<id>.<code> =====
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const AR_DATE = d => { try { return new Date(d).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }) } catch (e) { return d } };

function vShell(body, title) {
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)} — منصة التطوير والتدريب</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap">
<style>
:root{--navy:#072C49;--teal:#007497;--sand:#ECE6DD;--sand2:#F6F3EE;--paper:#FBFAF7;--ink:#14263A;--ink2:#5A6B7C;--ok:#17603A;--okbg:#DDF1E4;--no:#8E2A1F;--nobg:#F7E1DE}
*{box-sizing:border-box}
body{margin:0;background:var(--sand);color:var(--ink);font-family:'IBM Plex Sans Arabic',system-ui,sans-serif;line-height:1.8;
 display:grid;place-items:center;min-height:100vh;padding:24px 16px}
.card{background:var(--paper);border-radius:16px;max-width:520px;width:100%;overflow:hidden;box-shadow:0 18px 50px rgba(7,44,73,.12)}
.band{height:14px;background:var(--navy) url('/brand-pattern.svg') repeat;background-size:52px}
.in{padding:26px 26px 22px}
.tag{display:inline-flex;align-items:center;gap:7px;border-radius:99px;padding:6px 14px;font-size:13px;font-weight:600}
.ok{background:var(--okbg);color:var(--ok)}.no{background:var(--nobg);color:var(--no)}
h1{font-size:19px;margin:16px 0 2px;color:var(--navy);font-weight:700;line-height:1.5}
.sub{color:var(--ink2);font-size:13px;margin:0}
dl{display:grid;grid-template-columns:auto 1fr;gap:10px 16px;margin:20px 0 0;font-size:14px}
dt{color:var(--ink2);font-size:12.5px}
dd{margin:0;font-weight:600;color:var(--navy)}
.no-wrap{font-variant-numeric:tabular-nums;letter-spacing:.05em}
footer{border-top:1px solid var(--sand);background:var(--sand2);padding:12px 26px;font-size:11.5px;color:var(--ink2);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.demo{background:#FBEFD9;color:#7A5410;font-size:12px;padding:8px 26px}
</style></head><body><div class="card"><div class="band"></div>${body}<div class="band"></div></div></body></html>`,
   { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

async function verifyPage(env, url) {
  const S = new Store(env.DB);
  const tok = decodeURIComponent(url.pathname.slice(3));
  const dot = tok.lastIndexOf('.');
  const bad = () => vShell(`<div class="in"><span class="tag no">تعذّر التحقق</span>
    <h1>لم نعثر على شهادة بهذا الرمز</h1>
    <p class="sub">تأكد من مسح الرمز كاملًا من الشهادة الأصلية. إن استمرت المشكلة فراجع إدارة التدريب في الجمعية.</p></div>
    <footer><span>الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</span><span>منصة التطوير والتدريب</span></footer>`, 'تعذّر التحقق');
  if (dot < 1) return bad();
  const id = tok.slice(0, dot), code = tok.slice(dot + 1).toUpperCase();
  const r = await S.row('completions', id);
  if (!r || r.deleted) return bad();
  if (code !== await vCode(S, id)) return bad();
  const c = r.obj;
  // إتمامٌ ينتظر اعتماد إدارة التدريب، أو بلا رقم شهادة، ليس شهادةً صادرة
  if (c.pending || !c.cert) return bad();
  const u = await S.user(c.userId);
  const ref = await S.row(c.kind === 'l' ? 'libs' : 'courses', c.refId);
  const course = ref && !ref.deleted ? (ref.obj.title || '—') : '—';
  return vShell(`<div class="in"><span class="tag ok">شهادة صحيحة</span>
    <h1>${esc(course)}</h1>
    <p class="sub">صادرة من الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</p>
    <dl>
      <dt>اسم المتدرّب</dt><dd>${esc(u ? u.name : '—')}</dd>
      <dt>تاريخ الإتمام</dt><dd>${esc(AR_DATE(c.date))}</dd>
      <dt>الساعات التدريبية</dt><dd>${esc(c.hours)} ساعات</dd>
      <dt>رقم الشهادة</dt><dd class="no-wrap">${esc(c.cert)}</dd>
    </dl></div>
    ${c.demo ? '<div class="demo">هذه شهادة تجريبية من نسخة الاختبار، وبياناتها غير حقيقية.</div>' : ''}
    <footer><span>الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</span><span>منصة التطوير والتدريب</span></footer>`, 'تحقّق من شهادة');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/v/')) {
      try { await ensureReady(env.DB); return secure(await verifyPage(env, url)) }
      catch (e) { console.error(e); return secure(new Response('خطأ في الخادم', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })) }
    }
    if (url.pathname.startsWith('/api/')) {
      try { await ensureReady(env.DB); return secure(await api(req, env, url)) }
      catch (e) { console.error(e); return secure(json({ error: 'خطأ في الخادم: ' + String(e && e.message || e).slice(0, 200) }, 500)) }
    }
    /* صفحات الكتب المصوّرة للاطلاع الداخلي وحده (حقوقها للناشر)، فلا
       تُقدَّم إلا لمن دخل. كانت ملفاتٍ ثابتة يفتحها أي زائرٍ بالرابط. */
    if (url.pathname.startsWith('/read/')) {
      try {
        await ensureReady(env.DB);
        const rs = await session(req, new Store(env.DB));
        if (!rs || rs.mustChange) return secure(new Response('سجّل الدخول أولًا', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }));
        const r = await env.ASSETS.fetch(req);
        if (r.status !== 200 || !/^image\//.test(r.headers.get('Content-Type') || '')) return secure(new Response('غير موجود', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
        const h = new Headers(r.headers); h.set('Cache-Control', 'private, max-age=3600'); h.set('Vary', 'Cookie');
        return secure(new Response(r.body, { status: 200, headers: h }));
      } catch (e) { console.error(e); return secure(new Response('خطأ في الخادم', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })) }
    }
    return secure(await env.ASSETS.fetch(req));
  }
};
