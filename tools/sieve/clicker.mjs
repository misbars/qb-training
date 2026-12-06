/* النقّار — يضغط ما يجده لا ما يُقال له.
   لكل شاشة: يُعدّد كل عنصرٍ عليه data-act، ثم يضغط واحدًا واحدًا من
   حالةٍ نظيفة في كل مرّة، ويسجّل ما جرى. لا يعرف وظيفة أي زرّ.
   ⚠ يضغط أزرار الحذف أيضًا. لقاعدةٍ محليةٍ يمكن رميها فقط.

   node tools/sieve/clicker.mjs --accounts F --role employee [--max 14] */
import pwl from '/opt/npm-tools/node_modules/playwright/index.js';
import fs from 'fs'; import path from 'path';
const { chromium } = pwl;
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d };
const BASE = arg('base', 'http://127.0.0.1:8787');
const ROLE = arg('role', 'employee');
const MAX  = +arg('max', 14);
const OUT  = arg('out', '.shots/click');
const ACC  = JSON.parse(fs.readFileSync(arg('accounts', 'tools/sieve/accounts.json'), 'utf8'))[ROLE];
const sleep = ms => new Promise(r => setTimeout(r, ms));
// أفعالٌ تُخرجنا من الحساب فتُفسد بقية الجولة، لا أفعالٌ «خطرة»
const SKIP = new Set(['logout', 'to-login', 'login-email']);

const br = await chromium.launch();
const dir = path.join(OUT, new Date().toISOString().slice(0,16).replace(/[:T]/g,'-'));
fs.mkdirSync(dir, { recursive: true });

async function fresh() {
  const ctx = await br.newContext({ viewport: { width: 1300, height: 950 }, locale: 'ar-SA' });
  const bag = { err: [], denied: [] };
  ctx.on('page', pg => {
    pg.on('pageerror', e => bag.err.push(String(e).slice(0, 160)));
    pg.on('response', async r => { if (!r.url().includes('/api/')) return;
      try { const j = await r.json(); (j.results||[]).forEach(x => { if (x && x.ok === false) bag.denied.push(`${x.col}: ${x.reason||''}`) });
            if (j.error) bag.denied.push(`${new URL(r.url()).pathname}: ${j.error}`) } catch(e){} });
  });
  const p = await ctx.newPage();
  await p.goto(BASE, { waitUntil: 'networkidle' });
  const g = p.locator('[data-act="to-login"]').first();
  if (await g.count()) { await g.click(); await sleep(300) }
  await p.fill('#lg_email', ACC.email); await p.fill('#lg_pw', ACC.pw); await p.click('#lg_btn');
  await p.waitForFunction(() => !document.querySelector('#lg_email'), { timeout: 25000 });
  await sleep(1500);
  await p.evaluate(r => { try { setRole(r) } catch(e){} }, ROLE);
  await sleep(500);
  return { ctx, p, bag };
}

const first = await fresh();
const screens = await first.p.evaluate(() => {
  const out = [], seen = new Set();
  const add = (v,l) => { if (v && !seen.has(v)) { seen.add(v); out.push({v,l}) } };
  (navOf()||[]).forEach(([v,l]) => { add(v,l);
    if (typeof EMP_GROUPS !== 'undefined' && EMP_GROUPS[v]) (EMP_GROUPS[v].subs||[]).forEach(([s,sl])=>add(s,`${l} ← ${sl}`)) });
  return out });
await first.ctx.close();
console.log(`${ROLE}: ${screens.length} شاشة`);

const found = [];
for (const s of screens) {
  const probe = await fresh();
  await probe.p.evaluate(v => go(v), s.v).catch(()=>{});
  await sleep(1100);
  const acts = await probe.p.evaluate(() => [...document.querySelectorAll('#view [data-act]')]
    .map((e,i) => ({ i, act: e.dataset.act, txt: (e.innerText||'').trim().slice(0,28) }))
    .filter(x => x.act));
  await probe.ctx.close();
  const list = acts.filter(a => !SKIP.has(a.act)).slice(0, MAX);
  process.stdout.write(`  ${s.v}: ${acts.length} زرًّا، أضغط ${list.length} … `);
  let bad = 0;
  for (const a of list) {
    const r = await fresh();
    await r.p.evaluate(v => go(v), s.v).catch(()=>{});
    await sleep(1000);
    r.bag.err.length = 0; r.bag.denied.length = 0;
    try {
      await r.p.evaluate(i => { const e=[...document.querySelectorAll('#view [data-act]')][i]; if(e) e.click() }, a.i);
      await sleep(1400);
      const st = await r.p.evaluate(() => {
        const v = document.querySelector('#view'), L = document.querySelector('#layer');
        return { dead: !v || !(v.innerText||'').trim(),
                 err: /تعذّر عرض هذه الصفحة|حدث خطأ/.test((v&&v.innerText)||''),
                 layer: !!(L && L.innerHTML.trim()),
                 closable: !!(L && L.querySelector('[data-act="close"],[data-act="maskclose"],[data-act="mm-close"]')),
                 toasts: [...document.querySelectorAll('.toast')].map(t=>t.innerText.replace(/\n/g,' — ')) } });
      const note = [];
      if (st.dead) note.push('الشاشة فرغت');
      if (st.err) note.push('رسالة خطأ');
      if (st.layer && !st.closable) note.push('نافذة بلا إغلاق');
      if (r.bag.err.length) note.push('خطأ JS: ' + [...new Set(r.bag.err)].join(' | '));
      if (r.bag.denied.length) note.push('رفض: ' + [...new Set(r.bag.denied)].join(' | '));
      if (note.length) { bad++; found.push({ screen: s.v, label: s.l, act: a.act, txt: a.txt, note: note.join(' · '), toasts: st.toasts }) }
    } catch (e) { bad++; found.push({ screen: s.v, label: s.l, act: a.act, txt: a.txt, note: 'تعذّر الضغط: '+String(e).slice(0,90) }) }
    await r.ctx.close();
  }
  console.log(bad ? `${bad} ملحوظة` : 'نظيفة');
}
await br.close();
let md = `# النقّار — ${ROLE}\n\n${screens.length} شاشة · ${found.length} ملحوظة\n\n`;
found.forEach(f => { md += `**${f.label||f.screen}** · \`${f.act}\` «${f.txt}»\n\n> ${f.note}\n${f.toasts&&f.toasts.length?'\n> رسائل: '+f.toasts.join(' / ')+'\n':''}\n` });
fs.writeFileSync(path.join(dir,'report.md'), md);
console.log(`\n${found.length} ملحوظة → ${path.join(dir,'report.md')}`);
found.forEach(f => console.log(`   ${f.screen}/${f.act}: ${f.note.slice(0,110)}`));
