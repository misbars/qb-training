/* العابث — لا يمشي على مسار، بل يلخبط.
   جلسةٌ واحدة، وحالةٌ تتراكم: ضغطةٌ عشوائية، ثم ضغطتان متلاحقتان على
   الزرّ نفسه، ثم تنقّلٌ مفاجئ، ثم Escape، ثم حشوُ حقلٍ بنصٍّ غريب، ثم
   إرسالُ نموذجٍ فارغ. لا يعرف ما يفعل ولا ما ينبغي أن يحدث.

   node tools/sieve/chaos.mjs --role employee [--n 400] [--seed 7] */
import pwl from '/opt/npm-tools/node_modules/playwright/index.js';
import fs from 'fs'; import path from 'path';
const { chromium } = pwl;
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const BASE=arg('base','http://127.0.0.1:8787'), ROLE=arg('role','employee');
const N=+arg('n',400); let SEED=+arg('seed',7);
const ACC=JSON.parse(fs.readFileSync(arg('accounts','tools/sieve/accounts.json'),'utf8'))[ROLE];
const rnd=()=>{SEED=(SEED*1103515245+12345)&0x7fffffff;return SEED/0x7fffffff};
const pick=a=>a[Math.floor(rnd()*a.length)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const JUNK=['','   ','0','-1','99999999','٩٩٩','<script>x</script>','«»','‮مقلوب‬',
  'ط'.repeat(900),'../../etc/passwd',"' OR 1=1 --",'NaN','null','undefined','😀😀😀','\\u0000'];

const br=await chromium.launch();
const ctx=await br.newContext({viewport:{width:1300,height:950},locale:'ar-SA'});
const bag={err:[],denied:[],dialog:0};
ctx.on('page',pg=>{
  pg.on('pageerror',e=>bag.err.push(String(e).slice(0,170)));
  pg.on('dialog',async d=>{bag.dialog++;await d.dismiss().catch(()=>{})});
  pg.on('response',async r=>{if(!r.url().includes('/api/'))return;
    try{const j=await r.json();(j.results||[]).forEach(x=>{if(x&&x.ok===false)bag.denied.push(`${x.col}: ${x.reason||''}`)});
        if(j.error)bag.denied.push(`${new URL(r.url()).pathname}: ${j.error}`)}catch(e){}});
});
const p=await ctx.newPage();
await p.goto(BASE,{waitUntil:'networkidle'});
const g=p.locator('[data-act="to-login"]').first(); if(await g.count()){await g.click();await sleep(300)}
await p.fill('#lg_email',ACC.email);await p.fill('#lg_pw',ACC.pw);await p.click('#lg_btn');
await p.waitForFunction(()=>!document.querySelector('#lg_email'),{timeout:25000});await sleep(1500);
await p.evaluate(r=>{try{setRole(r)}catch(e){}},ROLE);await sleep(600);
const views=await p.evaluate(()=>{const o=[];(navOf()||[]).forEach(([v])=>{o.push(v);
  if(typeof EMP_GROUPS!=='undefined'&&EMP_GROUPS[v])(EMP_GROUPS[v].subs||[]).forEach(([s])=>o.push(s))});return o});

const marks=[]; let acted=0; const trail=[];
const snap=async()=>p.evaluate(()=>{const v=document.querySelector('#view'),L=document.querySelector('#layer');
  return {href:location.href, app:typeof S!=='undefined',
    view:(typeof S!=='undefined'&&S.view)||'?', dead:!v||!(v.innerText||'').trim(),
    err:/تعذّر عرض هذه الصفحة|حدث خطأ/.test((v&&v.innerText)||''),
    layer:!!(L&&L.innerHTML.trim()), out:!!document.querySelector('#lg_email')}});

for(let i=0;i<N;i++){
  bag.err.length=0;bag.denied.length=0;
  const mode=rnd();
  let what='';
  try{
    if(mode<0.42){ // ضغطة عشوائية (وأحيانًا مرّتين متلاحقتين)
      const dbl=rnd()<0.25;
      what=await p.evaluate(async dbl=>{
        const es=[...document.querySelectorAll('[data-act]')].filter(e=>!['logout','to-login'].includes(e.dataset.act));
        if(!es.length)return 'لا أزرار';
        const e=es[Math.floor(Math.random()*es.length)];const a=e.dataset.act;
        e.click(); if(dbl){await new Promise(r=>setTimeout(r,40));e.click()}
        return (dbl?'ضغطتان ':'ضغطة ')+a},dbl);
    } else if(mode<0.60){ const v=pick(views); what='تنقّل '+v;
      await p.evaluate(v=>{try{go(v)}catch(e){}},v);
    } else if(mode<0.70){ what='Escape'; await p.keyboard.press('Escape');
    } else if(mode<0.86){ const j=pick(JUNK);
      what=await p.evaluate(j=>{const es=[...document.querySelectorAll('input:not([type=hidden]),textarea,select')];
        if(!es.length)return 'لا حقول';const e=es[Math.floor(Math.random()*es.length)];
        if(e.tagName==='SELECT'){if(e.options.length){e.selectedIndex=Math.floor(Math.random()*e.options.length);
          e.dispatchEvent(new Event('change',{bubbles:true}))}return 'قائمة '+(e.id||e.name||'?')}
        e.value=j;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
        return 'حشو '+(e.id||e.name||'?')+' بـ«'+j.slice(0,16)+'»'},j);
    } else { what='رجوع'; await p.goBack({waitUntil:'domcontentloaded'}).catch(()=>{}); }
    acted++;
    await sleep(170);
    let st=await snap();
    // الخروج من التطبيق كلّه (صفحةٌ قبل الموقع في التاريخ) ليس عيبًا في
    // التطبيق، بل خروجٌ منه. يُستعاد الموضع ولا تُحسب ملحوظة.
    if(!st.app||!st.href.startsWith(BASE)){
      await p.goto(BASE,{waitUntil:'networkidle'});await sleep(900);
      st=await snap();
      if(st.out){const g3=p.locator('[data-act="to-login"]').first();
        if(await g3.count()){await g3.click();await sleep(250)}
        await p.fill('#lg_email',ACC.email);await p.fill('#lg_pw',ACC.pw);await p.click('#lg_btn');
        await p.waitForFunction(()=>!document.querySelector('#lg_email'),{timeout:20000});await sleep(1100);
        await p.evaluate(r=>{try{setRole(r)}catch(e){}},ROLE);st=await snap()}
      continue;
    }
    const note=[];
    if(st.out) note.push('خرج من الحساب');
    if(st.dead) note.push('الشاشة فرغت');
    if(st.err) note.push('رسالة خطأ على الشاشة');
    if(bag.dialog) {note.push('نافذة متصفح');bag.dialog=0}
    if(bag.err.length) note.push('خطأ JS: '+[...new Set(bag.err)].join(' | '));
    if(bag.denied.length) note.push('رفض: '+[...new Set(bag.denied)].join(' | '));
    trail.push(`#${i} ${what} (في ${st.view})`); if(trail.length>7) trail.shift();
    // الرفضُ قد يصل متأخّرًا عن فعله، فيُنسب خطأً إلى الفعل الحاضر.
    // تُحفظ معه آخرُ سبعة أفعالٍ ليُعرف من أين جاء.
    if(note.length) marks.push({i,what,view:st.view,note:note.join(' · '),trail:trail.slice()});
    if(st.out){ await p.goto(BASE,{waitUntil:'networkidle'});
      const g2=p.locator('[data-act="to-login"]').first(); if(await g2.count()){await g2.click();await sleep(250)}
      await p.fill('#lg_email',ACC.email);await p.fill('#lg_pw',ACC.pw);await p.click('#lg_btn');
      await p.waitForFunction(()=>!document.querySelector('#lg_email'),{timeout:20000});await sleep(1200);
      await p.evaluate(r=>{try{setRole(r)}catch(e){}},ROLE)}
  }catch(e){marks.push({i,what,view:'?',note:'تعذّر: '+String(e).slice(0,110)})}
}
const dir=path.join('.shots/chaos',new Date().toISOString().slice(0,16).replace(/[:T]/g,'-'));
fs.mkdirSync(dir,{recursive:true});
await p.screenshot({path:path.join(dir,'end.png')}).catch(()=>{});
let md=`# العابث — ${ROLE}\n\n${acted} فعلًا · ${marks.length} ملحوظة\n\n`;
marks.forEach(m=>{md+=`**#${m.i} ${m.what}** (في \`${m.view}\`)\n\n> ${m.note}\n\n`;
  if(m.trail) md+='قبلها:\n'+m.trail.map(x=>'- '+x).join('\n')+'\n\n'});
fs.writeFileSync(path.join(dir,'report.md'),md);
console.log(`${acted} فعلًا · ${marks.length} ملحوظة`);
const uniq={};marks.forEach(m=>{const k=m.note.slice(0,80);uniq[k]=(uniq[k]||0)+1});
Object.entries(uniq).sort((a,b)=>b[1]-a[1]).slice(0,14).forEach(([k,v])=>console.log(`   ${String(v).padStart(3)}× ${k}`));
console.log(path.join(dir,'report.md'));
await br.close();
