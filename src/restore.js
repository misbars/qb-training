/* ===== استعادة النسخة الاحتياطية — لمسؤول النظام وحده =====
   كانت الاستعادة في الواجهة تكتب كل صفٍّ بالمزامنة العادية، فيرفض الخادم
   كلَّ ما في سجلات التدريب (مسؤول النظام لا يكتب فيها)، وتقول الشاشة
   «تمت الاستعادة» وقد رجع نصفها. هذا المسار يستعيد النسخة كاملةً دفعةً
   واحدة أو يرفضها كاملة، فيبقى الفصل كما هو: مسؤول النظام لا يعدّل سجلَّ
   تدريبٍ بعينه، وإنما يُرجِع المنصة إلى نسخةٍ كاملةٍ نزّلها منها.

   - لا يُقبل إلا ملفٌّ نزّله الخادم نفسه وختمه (/api/backup) ولم يتغيّر بعده
     حرف: كان الملف يُعدَّل باليد ثم يُستعاد، فيكتب ما لا تقبله المزامنة.
   - أدوار حساب المستعيد وحالته تبقى كما هي الآن، أيًّا كان ما في النسخة.
   - من صار موقوفًا أو غاب عن النسخة تُلغى جلساته.
   - يُتحقَّق من الملف كله قبل أن يُكتب صفٌّ واحد.
   - سجل التدقيق لا يُستعاد من الملف ولا يُمسّ: هو إضافةٌ فقط، ولو استُعيد
     لمُحي به أثرُ ما جرى بعد النسخة — ومنه الاستعادة نفسها.
   - الكتابة في دفعةٍ واحدة (معاملة): تتمّ كلها أو لا يتمّ منها شيء.
   - كل صفٍّ تغيّر يأخذ رقمَ تسلسلٍ خاصًّا به، فتلتقطه شاشاتُ المستخدمين
     المفتوحة بالمزامنة الحية كما تلتقط أي تعديل. */

const SKIP = ['audit'];                 // لا يُستعاد من الملف
const CHUNK = 900 * 1024;               // حدّ المعامل الواحد في D1 أقل من 2MB

export async function restoreBackup(ses, S, d, { COLS, validate, now, rand, mac }) {
  const deny = (msg, code = 400) => ({ status: code, body: { ok: false, error: msg } });
  if (ses.role !== 'sysadmin') {
    await S.log(ses.user.id, ses.role, 'denied', 'restore', '', 0, 'restore');
    return deny('الاستعادة لمسؤول النظام وحده', 403);
  }

  // ١) صيغة الملف كله قبل أي كتابة
  if (!d || typeof d !== 'object' || d.app !== 'qb-training') return deny('الملف ليس نسخة احتياطية من هذه المنصة');
  {
    const { mac: m, ...rest } = d;
    if (typeof m !== 'string' || !m) return deny('النسخة بلا ختم المنصة: نزّل نسخةً جديدة من «البيانات» ثم استعدها');
    if (await mac(JSON.stringify(rest)) !== m) {
      await S.log(ses.user.id, ses.role, 'denied', 'restore', '', 0, 'bad mac');
      return deny('ختم النسخة لا يطابق محتواها: عُدّل الملف بعد تنزيله، أو نُزّل من منصةٍ أخرى');
    }
    d = rest;
  }
  if (!d.settings || typeof d.settings !== 'object' || Array.isArray(d.settings)) return deny('بنية الملف ناقصة (settings)');
  const cur = await S.row('settings', 'settings');
  const curV = (cur && !cur.deleted && cur.obj.schemaV) || 2;
  if ((+d.schemaV || 0) > curV) return deny('نسخة الملف أحدث من المنصة');

  // حساب المستعيد: أدواره وحالته كما هي الآن، لا كما في النسخة
  if (Array.isArray(d.users)) d = { ...d, users: d.users.map(u => u && u.id === ses.user.id ? { ...u, roles: ses.user.roles, active: ses.user.active } : u) };
  const want = [];                      // [col, id, data]
  for (const c of COLS) {
    if (SKIP.includes(c) || c === 'settings') continue;
    const arr = d[c];
    if (!Array.isArray(arr)) return deny('مجموعة مفقودة أو تالفة: ' + c);
    const seen = new Set();
    for (const o of arr) {
      if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.id !== 'string' || !o.id)
        return deny(`سجلٌّ بلا معرّف في «${c}»`);
      if (seen.has(o.id)) return deny(`معرّفٌ مكرّر في «${c}»: ${o.id}`);
      seen.add(o.id);
      const v = validate(c, o);
      if (v !== true) return deny(`سجلٌّ غير صالح في «${c}» (${o.id}): ${v}`);
      want.push([c, o.id, JSON.stringify(o)]);
    }
  }
  const sv = validate('settings', d.settings);
  if (sv !== true) return deny('الإعدادات في الملف غير صالحة: ' + sv);
  want.push(['settings', 'settings', JSON.stringify({ ...d.settings, id: 'settings' })]);

  // لا تُغلق المنصة على نفسها: لا بد من مسؤول نظامٍ نشط بدخولٍ بالبريد
  const admins = d.users.filter(u => u.active !== false && Array.isArray(u.roles) && u.roles.includes('sysadmin') && u.email);
  if (!admins.length) return deny('لا يوجد في النسخة مسؤول نظام نشط، فتُغلق المنصة بعد الاستعادة');
  const emails = new Set();
  for (const u of d.users) {
    if (!u.email) continue;
    const e = String(u.email).toLowerCase();
    if (emails.has(e)) return deny('بريدٌ مكرّر بين المستخدمين: ' + e);
    emails.add(e);
  }

  // ٢) ما يتغيّر فعلًا: صفوفٌ تُكتب، وصفوفٌ حيّة ليست في النسخة تُحذف
  /* المجموعات التي في النسخة وحدها: صفوف الخادم الداخلية (احتساب المشاهدة
     وساعات القراءة في «watch») ليست في النسخة، فكانت تُحذف مع كل استعادة
     فيضيع على المتعلّمين ما احتُسب لهم من مشاهدة. */
  const { results: live0 } = await S.db.prepare("SELECT col,id,data FROM rows WHERE deleted=0 AND col NOT IN ('audit')").all();
  const live = live0.filter(r => COLS.includes(r.col));
  const liveMap = new Map(live.map(r => [r.col + '\u0000' + r.id, r.data]));
  const keep = new Set(want.map(([c, id]) => c + '\u0000' + id));
  const put = want.filter(([c, id, data]) => liveMap.get(c + '\u0000' + id) !== data);
  const drop = live.filter(r => !keep.has(r.col + '\u0000' + r.id)).map(r => [r.col, r.id]);
  const M = put.length + drop.length;

  // ٣) دفعةٌ واحدة. أرقام التسلسل: يُحجز M رقمًا أولًا، ويأخذ كل صفٍّ رقمه
  const at = now(), by = ses.user.id;
  const SEQ = "(SELECT CAST(v AS INTEGER) FROM meta WHERE k='seq')";
  const stmts = [S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + ? WHERE k='seq'").bind(M)];
  // تقسيمٌ بحجم المعامل؛ والإزاحة تبقي أرقام التسلسل متتالية بلا تكرار
  const chunks = (list, size) => {
    const out = []; let cur = [], len = 0;
    for (const x of list) { const l = JSON.stringify(x).length; if (cur.length && len + l > size) { out.push(cur); cur = []; len = 0 } cur.push(x); len += l }
    if (cur.length) out.push(cur); return out;
  };
  let off = 0;
  for (const part of chunks(put, CHUNK)) {
    stmts.push(S.db.prepare(`INSERT INTO rows(col,id,data,ver,seq,deleted,at,by)
      SELECT json_extract(j.value,'$[0]'), json_extract(j.value,'$[1]'), json_extract(j.value,'$[2]'), 1, ${SEQ} - ? + j.key, 0, ?, ?
      FROM json_each(?) j WHERE true
      ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, ver=rows.ver+1, seq=excluded.seq, deleted=0, at=excluded.at, by=excluded.by`)
      .bind(M - off - 1, at, by, JSON.stringify(part)));
    off += part.length;
  }
  for (const part of chunks(drop, CHUNK)) {
    stmts.push(S.db.prepare(`UPDATE rows SET deleted=1, ver=rows.ver+1, at=?1, by=?2,
      seq=${SEQ} - ?3 + (SELECT j.key FROM json_each(?4) j WHERE json_extract(j.value,'$[0]')=rows.col AND json_extract(j.value,'$[1]')=rows.id)
      WHERE deleted=0 AND EXISTS (SELECT 1 FROM json_each(?4) j WHERE json_extract(j.value,'$[0]')=rows.col AND json_extract(j.value,'$[1]')=rows.id)`)
      .bind(at, by, M - off - 1, JSON.stringify(part)));
    off += part.length;
  }
  // سجل التدقيق: صفٌّ في المنصة يراه مسؤول النظام، وحدثٌ في سجل الخادم
  // ما تغيّر في كل مجموعة، ليُعرف من السجل ما الذي مسّته الاستعادة
  const perTxt = [...new Set([...put, ...drop].map(x => x[0]))].sort()
    .map(c => `${c} +${put.filter(x => x[0] === c).length}/−${drop.filter(x => x[0] === c).length}`).join('، ');
  const detail = `${d.users.length} مستخدمًا · نسخة ${String(d.at || '').slice(0, 10) || 'بلا تاريخ'} · ${put.length} سجلًّا كُتب و${drop.length} حُذف` + (perTxt ? ` (${perTxt})` : '');
  const aid = 'a' + rand(6);
  stmts.push(S.db.prepare("UPDATE meta SET v = CAST(v AS INTEGER) + 1 WHERE k='seq'"));
  stmts.push(S.db.prepare(`INSERT INTO rows(col,id,data,ver,seq,deleted,at,by) VALUES('audit',?,?,1,${SEQ},0,?,?)`)
    .bind(aid, JSON.stringify({ id: aid, at, by, byName: ses.user.name || '', role: ses.role, action: 'restore', type: 'data', eid: '', detail }), at, by));

  try { await S.db.batch(stmts) }
  catch (e) {
    await S.log(by, ses.role, 'restore', 'data', '', 0, 'فشل: ' + String(e && e.message || e).slice(0, 300));
    return deny('تعذّرت الكتابة، ولم يتغيّر شيء', 500);
  }
  await S.log(by, ses.role, 'restore', 'data', '', 1, detail);
  // جلسات من لم يعد نشطًا بعد الاستعادة تُلغى
  const alive = d.users.filter(u => u.active !== false).map(u => u.id);
  await S.db.prepare('DELETE FROM sessions WHERE user_id NOT IN (SELECT value FROM json_each(?))').bind(JSON.stringify(alive)).run();

  // حساب دخولٍ لكل مستخدم جديد (بلا كلمة مرور حتى يُصدرها مسؤول النظام)، وتحديث البريد
  for (const u of d.users) {
    if (!u.email) continue;
    const e = String(u.email).toLowerCase();
    await S.db.prepare('INSERT INTO auth(user_id,email,salt,hash) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email')
      .bind(u.id, e, '', '').run().catch(() => {});
  }
  return { status: 200, body: { ok: true, written: put.length, deleted: drop.length, users: d.users.length, stillMe: d.users.some(u => u.id === by && u.active !== false) } };
}
