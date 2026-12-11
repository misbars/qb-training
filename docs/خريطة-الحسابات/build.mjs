// يرسم «شبكة العلاقات بين الحسابات» صورًا ثم PDF واحدًا.
// المحتوى مستخرجٌ من src/rules.js وشاشات المنصة (scripts/original.html وما يضمّه البناء).
// التشغيل: node "docs/خريطة-الحسابات/build.mjs"
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import { execFileSync } from 'child_process';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const PUB = 'file://' + path.join(ROOT, 'public');
const OUT = HERE;

/* ===== الألوان (docs/هوية-التصميم.md) ===== */
const C = { navy: '#072C49', acc: '#007497', sky: '#9DDAE5', warm: '#DEA470', warmD: '#B9773F', warmM: '#C88A55',
  paper: '#F7F3ED', paper2: '#F1ECE4', paper3: '#ECE6DD', coral: '#C36F61', line: '#E3DCD1', mute: '#4F6476' };

/* ===== أنواع الأسهم ===== */
const KIND = {
  req:   { color: C.acc,   dash: '',      w: 5,   cap: 'butt',  name: 'يُرسل ما ينتظر عملًا من المستلم', eg: 'طلب، ترشيح، تقرير، تذكير' },
  res:   { color: C.warmD, dash: '',      w: 5,   cap: 'butt',  name: 'قرارٌ أو نتيجة ترجع لصاحبها', eg: 'اعتماد، تصريح، شهادة، ردّ' },
  neg:   { color: C.coral, dash: '14 10', w: 4.5, cap: 'butt',  name: 'إعادةٌ للتعديل أو رفض', eg: 'بسببٍ مكتوب يصل صاحب الطلب' },
  info:  { color: C.mute,  dash: '0.1 11',w: 6,   cap: 'round', name: 'نسخةٌ للعلم أو اطّلاع', eg: 'لا يُنتظر من المستلم شيء' },
  setup: { color: C.navy,  dash: '',      w: 4,   cap: 'butt',  name: 'تجهيزٌ وضبط', eg: 'من مسؤول النظام' },
};

/* ===== الحسابات ===== */
const ACT = {
  emp:     { n: 'الموظف', f: 'm', kind: 'act', tag: ['يطلب وينفّذ', 'acc'], sub: 'أكثر الحسابات عددًا. وكل صفةٍ فيها «موظف» تتدرّب مثله' },
  lm:      { n: 'الرئيس المباشر', f: 'm', kind: 'act', tag: ['يعتمد', 'warm'], sub: 'على فريقه وحده، وهو موظفٌ أيضًا' },
  comm:    { n: 'معتمد الاتصال المؤسسي', f: 'm', kind: 'act', tag: ['يعتمد مبدئيًّا', 'warm'], sub: 'علامةٌ يضعها مسؤول النظام على موظف، لا صفةٌ مستقلة' },
  tm:      { n: 'إدارة التدريب', f: 'f', kind: 'act', tag: ['تعتمد وتنفّذ', 'warm'], sub: 'صاحبة محتوى التدريب، وهي موظفةٌ أيضًا' },
  trainer: { n: 'المدرب', f: 'm', kind: 'act', tag: ['ينفّذ: يردّ', 'acc'], sub: 'من خارج الهيكل غالبًا، وعلى برامجه وحدها' },
  gm:      { n: 'مدير الجمعية', f: 'm', kind: 'view', tag: ['يطّلع فقط', 'sky'], sub: 'يرى ما تراه إدارة التدريب، ولا يكتب فيه' },
  sys:     { n: 'مسؤول النظام', f: 'm', kind: 'act', tag: ['يدير الأداة', 'acc'], sub: 'الحسابات والهيكل والإعدادات، لا محتوى التدريب' },
};
const FL = { m: ['يصله', 'المطلوب منه', 'يرسل النتيجة إلى', 'يبدأ عنده', 'يتوقف على موافقته'],
             f: ['يصلها', 'المطلوب منها', 'ترسل النتيجة إلى', 'يبدأ عندها', 'يتوقف على موافقتها'] };

/* ما في مربع كل حساب في الخريطة العامة: يصله، المطلوب، يرسل إلى، يبدأ عنده، يتوقف على موافقته */
const CARD = {
  emp: ['الفرص التدريبية، وترشيح رئيسه، وقرارات طلباته، وشهاداته، والردود على أسئلته.',
        'يتعلّم ويُختبر، ويقيّم نفسه، ويطلب، وينفّذ زيارته ويرفع شاهدها، ويقيّم الدورة.',
        'رئيسه، ومعتمد الاتصال المؤسسي، وإدارة التدريب، والمدرب.',
        'كل الطلبات: التسجيل، والزيارة، والدورة الخارجية، والإعادة، والسؤال.',
        'لا شيء؛ لا يعتمد صاحب الطلب طلبه بنفسه.'],
  lm:  ['طلبات فريقه وتقاريرهم، وتقييماتهم الذاتية، وبطاقات مساراتهم.',
        'يعتمد أو يعيد أو يرفض، ويقيّم كفاياتهم، ويقيّم أثر التدريب بعد 30 و60 و90 يومًا.',
        'الموظف قرارَه، وإدارة التدريب ترشيحَه.',
        'ترشيح موظفٍ من فريقه لدورة.',
        'التصريح بالزيارة وإغلاقها، والتسجيل في الدورة إذا فُعّل اشتراطه.'],
  comm:['طلبات الزيارة قبل الرئيس، ونسخةٌ من كل تقرير زيارةٍ يُغلق.',
        'يوافق مبدئيًّا أو يعيد أو يرفض، وله أن يفوّض زميلًا حتى 180 يومًا.',
        'الرئيس المباشر إن وافق، والموظف قرارَه في كل حال.',
        'تفويض زميلٍ ينوب عنه.',
        'وصول طلب الزيارة إلى الرئيس المباشر.'],
  tm:  ['ترشيحات الرؤساء، والدورات الخارجية، وطلبات الإعادة والإتمام والمسار، وأسئلة المنجم والبرامج.',
        'تنشر الدورات والمحتوى، وتسجّل الحضور والدرجات، وتعتمد، وتسند المسارات والبرامج، وتحلّل الاحتياج.',
        'الموظف القرار والشهادة، والمدرب برامجه، والرئيس التذكير.',
        'الدورات والفرص، والخطط، وإسناد المسارات والبرامج.',
        'الترشيح، والدورة الخارجية، والإعادة، وإتمام الدورة الحضورية أو التي بلا اختبار.'],
  trainer: ['أسئلة متدربي برامجه وتعليقاتهم، وأسماءهم ودرجاتهم، وتقييماتهم بلا أسماء.',
        'يردّ على التعليقات، ويحدّث ملفه التعريفي.',
        'الموظف ردَّه.',
        'لا شيء؛ يتلقّى ويردّ.',
        'لا شيء.'],
  gm:  ['لوحة إدارة التدريب، وتحليل الاحتياج، والإنجاز، وقياس الأثر، والتقارير.',
        'يطّلع ويتابع؛ لا يكتب، ولا يرسل تذكيرًا لغيره.',
        'لا أحد.',
        'لا شيء.',
        'لا شيء.'],
};

/* ===== أدوات ===== */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const EYE = (c = C.acc, s = 30) => `<svg class="eye" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>`;
const marker = (id, color) => `<marker id="${id}" viewBox="0 0 20 20" refX="18" refY="10" markerWidth="22" markerHeight="22" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 2 L19 10 L1 18 Z" fill="${color}"/></marker>`;
const MARKERS = `<defs>${Object.entries(KIND).map(([k, v]) => marker('h-' + k, v.color)).join('')}</defs>`;

const CSS = `
@font-face{font-family:"Huwiya";src:url(${PUB}/font/huwiya-500.woff2) format("woff2");font-weight:500}
@font-face{font-family:"Huwiya";src:url(${PUB}/font/huwiya-600.woff2) format("woff2");font-weight:600}
@font-face{font-family:"Huwiya";src:url(${PUB}/font/huwiya-700.woff2) format("woff2");font-weight:700}
@font-face{font-family:"Huwiya";src:url(${PUB}/font/huwiya-800.woff2) format("woff2");font-weight:800}
@font-face{font-family:"Huwiya";src:url(${PUB}/font/huwiya-900.woff2) format("woff2");font-weight:900}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:${C.paper}}
body{font-family:"Huwiya",system-ui,sans-serif;color:${C.navy};direction:rtl;-webkit-font-smoothing:antialiased;word-spacing:.06em}
.canvas{position:relative;background:${C.paper};overflow:hidden}
.band{position:absolute;inset:0 0 auto 0;height:26px;background:${C.navy}}
.band img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.28}
.halo{position:absolute;opacity:.07;pointer-events:none}
/* الرأس */
.hd{display:flex;align-items:flex-start;gap:26px}
.logo{width:92px;height:92px;flex:none}
.ttl{font-weight:900;font-size:68px;line-height:1.25;color:${C.navy}}
.stl{font-weight:600;font-size:30px;line-height:1.6;color:${C.mute};margin-top:6px}
.chip{display:inline-block;font-weight:800;font-size:26px;color:#fff;background:${C.acc};border-radius:999px;padding:4px 22px;margin-bottom:10px}
/* بطاقة الحساب */
.card{position:absolute;border-radius:26px;overflow:hidden;box-shadow:0 6px 18px rgba(7,44,73,.07)}
.card.act{background:#fff;border:3px solid ${C.navy}}
.card.view{background:rgba(157,218,229,.13);border:4px dashed ${C.acc};box-shadow:none}
.card .top{padding:22px 28px 18px}
.card.act .top{background:linear-gradient(170deg,#0C3A5E,${C.navy});color:#fff}
.card.view .top{color:${C.navy};border-bottom:3px dashed rgba(0,116,151,.45)}
.card .nm{display:flex;align-items:center;gap:14px;font-weight:900;font-size:42px;line-height:1.3}
.card .sub{font-weight:600;font-size:24px;line-height:1.55;margin-top:6px}
.card.act .sub{color:#CFE6EE}
.card.view .sub{color:${C.mute}}
.tag{display:inline-block;font-weight:800;font-size:24px;line-height:1.4;border-radius:999px;padding:3px 18px;white-space:nowrap}
.tag.warm{background:${C.warm};color:${C.navy}}
.tag.acc{background:${C.sky};color:${C.navy}}
.tag.sky{background:${C.acc};color:#fff}
.card .nm .tag{margin-inline-start:auto}
.card dl{padding:16px 28px 22px}
.card .fld{padding:12px 0;border-bottom:2px dotted ${C.line}}
.card .fld:last-child{border-bottom:0}
.card dt{font-weight:800;font-size:24px;color:${C.acc};line-height:1.5}
.card dd{font-weight:600;font-size:26px;line-height:1.55;color:${C.navy}}
.card.view dt{color:${C.mute}}
.card .xtra{margin:0 28px 24px;padding:14px 18px;border-radius:16px;background:${C.paper2};font-weight:600;font-size:24px;line-height:1.6;color:${C.navy}}
.card.view .xtra{background:rgba(255,255,255,.6)}
.routes{margin:6px 28px 24px;padding:18px 22px 10px;border-radius:18px;border:2px solid ${C.line}}
.rt-h{font-weight:900;font-size:28px;color:${C.warmD};margin-bottom:8px}
.rt{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 12px;padding:9px 0;border-bottom:2px dotted ${C.line};font-size:25px;line-height:1.5}
.rt:last-child{border-bottom:0}
.rt b{font-weight:800;color:${C.navy}}
.rt .ra{font-weight:900;color:${C.acc}}
.rt span:last-child{font-weight:700;color:${C.acc}}
/* الأسلاك والعناوين عليها */
svg.wires{position:absolute;inset:0;overflow:visible}
.lbl{position:absolute;font-weight:700;font-size:26px;line-height:1.5;color:${C.navy};background:#fff;border:3px solid;border-radius:16px;padding:8px 16px;text-align:center}
.lbl small{display:block;font-weight:600;font-size:24px;color:${C.mute}}
.lbl.k-req{border-color:${C.acc}}
.lbl.k-res{border-color:${C.warmD}}
.lbl.k-neg{border-color:${C.coral}}
.lbl.k-info{border-color:${C.mute};border-style:dashed;background:${C.paper}}
.lbl.k-setup{border-color:${C.navy}}
.lbl .ar{font-weight:900}
/* مفتاح الرموز */
.legend{display:flex;flex-wrap:wrap;gap:16px 34px;align-items:center}
.lg-i{display:flex;align-items:center;gap:14px;font-weight:700;font-size:25px;line-height:1.45}
.lg-i small{display:block;font-weight:600;font-size:23px;color:${C.mute}}
.lg-box{width:74px;height:50px;border-radius:12px;flex:none}
.lg-box.act{background:#fff;border:3px solid ${C.navy};box-shadow:inset 0 16px 0 ${C.navy}}
.lg-box.view{background:rgba(157,218,229,.18);border:4px dashed ${C.acc}}
.foot{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:24px;color:${C.mute}}
.sig{direction:ltr;font-weight:700;font-size:24px;color:${C.navy};opacity:.75}
/* المسار خطوةً بخطوة */
.lanes,.row{display:grid;direction:rtl}
.lane-h{margin:0 18px;position:relative;border-radius:22px;padding:18px 22px 16px;text-align:center}
.lane-h.act{background:linear-gradient(170deg,#0C3A5E,${C.navy});border:3px solid ${C.navy};color:#fff}
.lane-h.act .nm{color:#fff}
.lane-h.act .rl{color:#CFE6EE}
.lane-h.view{background:rgba(157,218,229,.16);border:4px dashed ${C.acc}}
.lane-h .nm{font-weight:900;font-size:36px;line-height:1.3;display:flex;justify-content:center;align-items:center;gap:10px}
.lane-h .tag{margin-top:8px}
.lane-h .rl{font-weight:600;font-size:24px;line-height:1.55;color:${C.mute};margin-top:8px}
.seq{position:relative}
.life{position:absolute;top:0;bottom:0;width:0;border-inline-start:3px dashed rgba(7,44,73,.22)}
.life.view{border-inline-start:3px dashed rgba(0,116,151,.5)}
.vcol{position:absolute;top:0;bottom:0;background:rgba(157,218,229,.12)}
.row{position:relative;align-items:center}
.msg{grid-row:1;position:relative;padding:14px 0 12px}
.mlab{display:flex;align-items:flex-start;justify-content:center;gap:12px;font-weight:800;font-size:28px;line-height:1.45;text-align:center;padding:0 26px}
.mlab .t{max-width:100%;background:${C.paper};padding:0 10px;border-radius:10px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.self .mlab .t{background:none;padding:0}
.msub span{background:${C.paper};padding:0 8px;border-radius:8px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.self .msub span{background:none;padding:0}
.num{flex:none;display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;color:#fff;font-weight:900;font-size:24px;line-height:1;margin-top:-1px}
.msub{font-weight:600;font-size:24px;line-height:1.5;color:${C.mute};text-align:center;padding:4px 30px 0}
.arw{position:relative;height:26px;margin-top:6px}
.arw svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.dot{position:absolute;top:50%;width:22px;height:22px;border-radius:50%;transform:translate(50%,-50%)}
.self{grid-row:1;margin:14px 34px;border-radius:20px;padding:14px 20px;text-align:center;background:#fff;border:3px solid ${C.navy}}
.self .mlab{padding:0}
.self.k-tm,.self.k-sys{border-color:${C.navy}}
.watch{grid-row:1;justify-self:center;align-self:center;display:flex;align-items:center;gap:8px;background:#fff;border:3px dashed ${C.acc};border-radius:999px;padding:4px 16px 4px 14px;font-weight:700;font-size:24px;color:${C.acc};z-index:2;max-width:92%;text-align:center;line-height:1.35}
.sec{grid-column:1/-1;display:flex;align-items:center;gap:20px;padding:34px 60px 10px}
.sec .l{flex:1;height:2px;background:${C.line}}
.sec .t{font-weight:900;font-size:32px;color:${C.warmD};white-space:nowrap;background:${C.paper};padding:0 12px;border-radius:10px}
.sec .m{width:12px;height:12px;transform:rotate(45deg);background:${C.warm}}
.note{grid-row:1;margin:10px 34px;border-radius:16px;background:${C.paper2};border-inline-start:6px solid ${C.warm};padding:12px 20px;font-weight:600;font-size:24px;line-height:1.6;text-align:right}
.notes{display:flex;flex-direction:column;gap:14px}
.notes .ttl2{font-weight:900;font-size:32px;color:${C.warmD}}
.notes .it{display:flex;gap:14px;font-weight:600;font-size:26px;line-height:1.65}
.notes .it b{font-weight:800}
.notes .it i{flex:none;width:12px;height:12px;margin-top:16px;transform:rotate(45deg);background:${C.warm}}
`;

const page = (body, w, h) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="canvas" id="cv" style="width:${w}px;${h ? `height:${h}px` : ''}">${body}</div></body></html>`;

function header(title, sub, chip) {
  return `<div class="hd">
    <img class="logo" src="${PUB}/dal-navy.svg" alt="">
    <div style="flex:1">${chip ? `<span class="chip">${esc(chip)}</span>` : ''}<div class="ttl">${esc(title)}</div><div class="stl">${sub}</div></div>
  </div>`;
}
function legendItems(kinds, boxes = true) {
  const box = boxes ? `<div class="lg-i"><div class="lg-box act"></div><div>حسابٌ ينفّذ أو يعتمد<small>مربعٌ برأسٍ كحلي وحدٍّ متصل</small></div></div>
    <div class="lg-i"><div class="lg-box view"></div><div>${EYE(C.acc, 28)} حسابٌ يكتفي بالاطلاع<small>مربعٌ شفاف بحدٍّ متقطع</small></div></div>` : '';
  const ar = kinds.map(k => { const v = KIND[k]; return `<div class="lg-i"><svg width="96" height="26" style="flex:none;overflow:visible">${MARKERS}<line x1="92" y1="13" x2="6" y2="13" stroke="${v.color}" stroke-width="${v.w}" stroke-dasharray="${v.dash}" stroke-linecap="${v.cap}" marker-end="url(#h-${k})"/></svg><div>${v.name}<small>${v.eg}</small></div></div>` }).join('');
  return box + ar;
}
const footer = src => `<div class="foot"><div>${src}</div><div class="sig">Powered by Abdulrahman Alomar</div></div>`;
const SRC = 'منصة دال · مستخرجةٌ من قواعد الصلاحيات في الخادم وشاشات المنصة · النسخة الحالية، 11 ديسمبر 2026';

/* ===== بطاقة الحساب في الخريطة العامة ===== */
function card(id, x, y, w, h, extra, routes) {
  const a = ACT[id], L = FL[a.f];
  const rows = id === 'sys' ? '' : `<dl>${CARD[id].map((v, i) => `<div class="fld"><dt>${L[i]}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  return `<div class="card ${a.kind}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
    <div class="top"><div class="nm">${a.kind === 'view' ? EYE(C.acc, 40) : ''}${esc(a.n)}<span class="tag ${a.tag[1]}">${esc(a.tag[0])}</span></div><div class="sub">${esc(a.sub)}</div></div>
    ${rows}${extra ? `<div class="xtra">${extra}</div>` : ''}${routes ? `<div class="routes"><div class="rt-h">${routes[0]}</div>${routes[1].map(([a, b]) => `<div class="rt"><b>${a}</b><span class="ra">←</span><span>${b}</span></div>`).join('')}</div>` : ''}</div>`;
}
/* سلك: نقاطٌ ونوع، وعنوانٌ عند نقطةٍ وجهة */
function wire(pts, k) {
  const v = KIND[k], d = 'M' + pts.map(p => p.join(' ')).join(' L');
  return `<path d="${d}" fill="none" stroke="${v.color}" stroke-width="${v.w}" stroke-dasharray="${v.dash}" stroke-linecap="${v.cap}" stroke-linejoin="round" marker-end="url(#h-${k})"/>`;
}
function label(x, y, at, k, html, w) {
  const tf = { above: 'translate(-50%,-100%)', below: 'translate(-50%,0)', left: 'translate(-100%,-50%)', right: 'translate(0,-50%)', center: 'translate(-50%,-50%)' }[at];
  const dx = at === 'left' ? -16 : at === 'right' ? 16 : 0, dy = at === 'above' ? -12 : at === 'below' ? 12 : 0;
  return `<div class="lbl k-${k}" style="left:${x + dx}px;top:${y + dy}px;transform:${tf};${w ? `width:${w}px` : 'white-space:nowrap'}">${html}</div>`;
}

/* ===== الصورة الأولى: الخريطة العامة ===== */
function overview() {
  const BW = 680, GAP = 460, X3 = 80, X2 = X3 + BW + GAP, X1 = X2 + BW + GAP, W = X1 + BW + 80;   // الأعمدة من اليمين: الموظف، ثم الوسط، ثم اليسار
  const R1 = 400, R1b = R1 + 710, R2 = R1b + 200, R2b = R2 + 750, R3 = R2b + 430, R3b = R3 + 750;
  const S = R3b + 140, Sb = S + 220;
  const H = Sb + 230;
  const W_ = [];
  const L_ = [];
  const add = (pts, k, lx, ly, at, html, w) => { W_.push(wire(pts, k)); L_.push(label(lx, ly, at, k, html, w)) };
  const gapA = X1 - GAP / 2;           // منتصف الفجوة بين الموظف والوسط
  const gapB = X2 - GAP / 2;           // منتصف الفجوة بين الوسط واليسار
  const midV = (R1b + R2) / 2;

  // الموظف ⇄ معتمد الاتصال (الصف الأول)
  add([[X1, R1 + 230], [X2 + BW, R1 + 230]], 'req', gapA, R1 + 230, 'above', 'طلب زيارة ميدانية<small>قبل تنفيذها</small>', 400);
  add([[X2 + BW, R1 + 420], [X1, R1 + 420]], 'res', gapA, R1 + 420, 'above', 'موافقةٌ مبدئية، أو إعادة، أو رفض', 400);
  // معتمد الاتصال ⇄ الرئيس (عمودي)
  add([[X2 + 170, R1b], [X2 + 170, R2]], 'req', X2 + 170, midV, 'left', 'يحوّل الطلب إلى الرئيس<small>بعد موافقته المبدئية</small>', 360);
  add([[X2 + 510, R2], [X2 + 510, R1b]], 'info', X2 + 510, midV, 'right', 'نسخة التقرير للعلم<small>عند إغلاق الزيارة</small>', 330);
  // الموظف ⇄ الرئيس (الصف الثاني)
  add([[X1, R2 + 300], [X2 + BW, R2 + 300]], 'req', gapA, R2 + 300, 'above', 'تقييمه الذاتي · تقرير الزيارة والشاهد · بطاقة تطبيق المسار · طلب تسجيل <small>(إن فُعّل اشتراط اعتماد الرئيس)</small>', 420);
  add([[X2 + BW, R2 + 560], [X1, R2 + 560]], 'res', gapA, R2 + 560, 'above', 'اعتمادٌ أو إعادة أو رفض · التصريح بالزيارة ثم إغلاقها · «اطّلعتُ» على البطاقة', 420);
  // الموظف ⇄ إدارة التدريب (عبر الممرّ بين الرئيس والمدرب)
  add([[X1, R2b + 150], [X3 + BW, R2b + 150]], 'req', X2 + BW / 2, R2b + 150, 'above', 'دورة خارجية · إعادة دورة · إتمامٌ بلا اختبار<br>طلب مسار · سؤالٌ في منجم الأفكار', 620);
  add([[X3 + BW, R2b + 330], [X1, R2b + 330]], 'res', X2 + BW / 2, R2b + 330, 'above', 'فرصةٌ تدريبية · قرار طلبه · شهادةٌ وساعات · ردّ · تذكير', 620);
  // الموظف ⇄ المدرب (الصف الثالث)
  add([[X1, R3 + 230], [X2 + BW, R3 + 230]], 'req', gapA, R3 + 230, 'above', 'تعليقٌ أو سؤال على برنامجه', 400);
  add([[X2 + BW, R3 + 400], [X1, R3 + 400]], 'res', gapA, R3 + 400, 'above', 'ردّ المدرب', 400);
  add([[X1, R3 + 570], [X2 + BW, R3 + 570]], 'info', gapA, R3 + 570, 'above', 'تقييمه للدورة، بلا اسمه', 400);
  // الرئيس ⇄ إدارة التدريب
  add([[X2, R2 + 260], [X3 + BW, R2 + 260]], 'req', gapB, R2 + 260, 'above', 'ترشيح موظفٍ لدورة', 380);
  add([[X2, R2 + 430], [X3 + BW, R2 + 430]], 'info', gapB, R2 + 430, 'above', 'تقييماته للكفايات والأثر', 380);
  add([[X3 + BW, R2 + 600], [X2, R2 + 600]], 'req', gapB, R2 + 600, 'above', 'تذكيرٌ بتقييم الأثر', 380);
  // إدارة التدريب ← المدرب
  add([[X3 + BW, R3 + 300], [X2, R3 + 300]], 'req', gapB, R3 + 300, 'above', 'إسناد البرامج إليه', 380);
  // إدارة التدريب ← مدير الجمعية (اطّلاع)
  add([[X3 + 200, R2], [X3 + 200, R1b]], 'info', X3 + 200, midV, 'right', `${EYE(C.mute, 26)} لوحاتها وتقاريرها للاطلاع`, 300);
  // مسؤول النظام ← الكل
  for (const x of [X1 + BW / 2, X2 + BW / 2, X3 + BW / 2]) W_.push(wire([[x, S], [x, R3b + 4]], 'setup'));
  L_.push(label(X2 + BW / 2 + 20, (R3b + S) / 2, 'right', 'setup', 'يجهّز الحسابات والهيكل والإعدادات لكل الصفات', null));

  const sys = ACT.sys;
  const strip = `<div class="card act" style="left:80px;top:${S}px;width:${W - 160}px;height:${Sb - S}px;display:flex">
     <div class="top" style="width:620px;flex:none;display:flex;flex-direction:column;justify-content:center"><div class="nm">${esc(sys.n)}<span class="tag ${sys.tag[1]}">${esc(sys.tag[0])}</span></div><div class="sub">${esc(sys.sub)}</div></div>
     <div style="flex:1;display:grid;grid-template-columns:1.25fr 1fr;gap:6px 40px;padding:18px 34px;align-content:center">
       <div class="fld" style="border:0;padding:4px 0"><dt style="font-weight:800;font-size:24px;color:${C.acc}">المطلوب منه: يجهّز المنصة لكل الحسابات</dt><dd style="font-weight:600;font-size:26px;line-height:1.55">ينشئ الحسابات ويحدّد صفاتها · يبني الهيكل ويعيّن الرئيس المباشر فيتكوّن «فريقه» · يضع علامة معتمد الاتصال · يربط حساب المدرب بملفه · يضبط مفتاحَي الاعتماد · يصدر كلمات المرور المؤقتة · النسخ الاحتياطي والاستعادة</dd></div>
       <div class="fld" style="border:0;padding:4px 0"><dt style="font-weight:800;font-size:24px;color:${C.acc}">يبدأ عنده</dt><dd style="font-weight:600;font-size:26px;line-height:1.55">كل حساب، وكل علاقةٍ بين رئيس ومرؤوس.</dd>
       <dt style="font-weight:800;font-size:24px;color:${C.acc};margin-top:8px">يتوقف على موافقته</dt><dd style="font-weight:600;font-size:26px;line-height:1.55">لا شيء من التدريب: لا يكتب في سجلاته ولا يعتمد طلبًا.</dd></div>
     </div></div>`;

  const body = `
   <div class="band"><img src="${PUB}/brand-band-l.svg" alt=""></div>
   <img class="halo" src="${PUB}/brand-motif.svg" style="right:-60px;top:-40px;width:420px" alt="">
   <div style="position:absolute;right:80px;top:70px;width:1500px">${header('شبكة العلاقات بين الحسابات في منصة دال', 'من يطلب، ومن يعتمد، ومن يكتفي بالاطلاع. كل سهمٍ إجراءٌ فعليٌّ في المنصة، ورأسه عند من يصله.')}</div>
   <div style="position:absolute;left:80px;top:74px;width:1300px"><div class="legend" style="gap:14px 30px">${legendItems(['req', 'res', 'info', 'setup'])}</div></div>
   <svg class="wires" width="${W}" height="${H}">${MARKERS}${W_.join('')}</svg>
   ${card('emp', X1, R1, BW, R3b - R1, 'وكل حسابٍ فيه صفة «موظف» (الرئيس وإدارة التدريب ومسؤول النظام) يمشي هذه المسارات نفسها على سجلاته هو.', ['أين يذهب كل طلبٍ يبدأ عنده', [
       ['التسجيل في دورة', 'يُؤكَّد فورًا، أو إلى الرئيس إن فُعّل اشتراطه'],
       ['الزيارة الميدانية', 'معتمد الاتصال، ثم الرئيس'],
       ['التقييم الذاتي', 'الرئيس'],
       ['بطاقة تطبيق المسار', 'الرئيس، ونسخةٌ لإدارة التدريب'],
       ['الدورة الخارجية والإعادة', 'إدارة التدريب'],
       ['إتمام دورةٍ بلا اختبار', 'إدارة التدريب'],
       ['طلب مسارٍ تدريبي', 'إدارة التدريب'],
       ['سؤالٌ على برنامج', 'المدرب وإدارة التدريب'],
       ['سؤالٌ في منجم الأفكار', 'إدارة التدريب']]])}
   ${card('comm', X2, R1, BW, R1b - R1)}
   ${card('gm', X3, R1, BW, R1b - R1)}
   ${card('lm', X2, R2, BW, R2b - R2)}
   ${card('trainer', X2, R3, BW, R3b - R3)}
   ${card('tm', X3, R2, BW, R3b - R2, 'وتطّلع على الزيارات الميدانية وحالتها وتقاريرها، ولا تعتمدها.', ['قراراتها، وإلى من تذهب', [
       ['الترشيح: مقعدٌ أو رفض', 'الموظف'],
       ['الدورة الخارجية: ساعاتٌ أو رفض', 'الموظف'],
       ['الإعادة: تُفتح الدورة أو رفض', 'الموظف'],
       ['الإتمام: شهادةٌ وساعات', 'الموظف'],
       ['إسناد المسار', 'الموظف'],
       ['إسناد البرنامج', 'المدرب'],
       ['تذكير تقييم الأثر', 'الرئيس']]])}
   ${strip}
   ${L_.join('')}
   <div style="position:absolute;left:80px;right:80px;top:${Sb + 40}px">
     <div style="font-weight:800;font-size:28px;line-height:1.6;color:${C.navy};margin-bottom:22px">التفاصيل خطوةً بخطوة في الصور التالية: 1 الزيارة الميدانية · 2 التسجيل والترشيح · 3 الإتمام وقياس الأثر · 4 طلبات إدارة التدريب · 5 الأسئلة والتعليقات · 6 الكفايات والاحتياج · 7 المسار التدريبي · 8 تجهيز المنصة</div>
     ${footer(SRC)}</div>`;
  return { name: '00-الخريطة-العامة', w: W, html: page(body, W, H) };
}

/* ===== صور العمليات: مسارٌ خطوةً بخطوة ===== */
function seq(d) {
  const n = d.lanes.length, LW = d.lw || 600, M = 80, W = M * 2 + n * LW;
  const idx = id => d.lanes.findIndex(l => l.id === id);
  const kinds = new Set();
  let usesDots = false;
  const laneKind = l => l.kind || ACT[l.id].kind;
  const head = d.lanes.map(l => { const a = ACT[l.id], k = laneKind(l), tg = l.tag || (k === 'view' ? ['يطّلع فقط', 'sky'] : a.tag);
    return `<div class="lane-h ${k}"><div class="nm">${k === 'view' ? EYE(C.acc, 34) : ''}${esc(a.n)}</div><span class="tag ${tg[1]}">${esc(tg[0])}</span><div class="rl">${esc(l.role)}</div></div>` }).join('');
  let stepN = 0;
  const rows = d.rows.map(r => {
    if (r.sec) return `<div class="row" style="grid-template-columns:repeat(${n},${LW}px)"><div class="sec"><span class="l"></span><span class="m"></span><span class="t">${esc(r.sec)}</span><span class="m"></span><span class="l"></span></div></div>`;
    const items = [];
    const parts = r.items || [r];
    for (const it of parts) {
      if (it.note) { const [a, b] = (it.span || [0, n - 1]).map(x => typeof x === 'string' ? idx(x) : x); items.push(`<div class="note" style="grid-column:${Math.min(a, b) + 1}/${Math.max(a, b) + 2}">${it.note}</div>`); continue }
      if (it.watch) { const j = idx(it.watch); items.push(`<div class="watch" style="grid-column:${j + 1}">${EYE(C.acc, 26)}${esc(it.text || 'تطّلع')}</div>`); continue }
      const k = it.k || 'req'; kinds.add(k);
      const num = it.n === false ? '' : `<span class="num" style="background:${KIND[k].color}">${it.n || ++stepN}</span>`;
      if (it.self) {
        const j = idx(it.self);
        items.push(`<div class="self" style="grid-column:${j + 1};border-color:${KIND[k].color}"><div class="mlab">${num}<span class="t">${it.t}</span></div>${it.s ? `<div class="msub" style="padding:4px 0 0"><span>${it.s}</span></div>` : ''}</div>`);
        continue;
      }
      const f = idx(it.from), tos = [].concat(it.to).map(idx);
      const far = tos.reduce((p, c) => Math.abs(c - f) > Math.abs(p - f) ? c : p, tos[0]);
      const a = Math.min(f, far), b = Math.max(f, far), span = b - a;
      const left = far > f;                              // في الاتجاه من اليمين لليسار: فهرسٌ أعلى = أبعد يسارًا
      const v = KIND[k];
      const x1 = left ? '100%' : '0', x2 = left ? '0' : '100%';
      if (tos.length > 1) usesDots = true;
      const dots = tos.filter(t => t !== far).map(t => { const off = (t - a) * LW; return `<i class="dot" style="right:${off}px;background:${v.color}"></i>` }).join('');
      items.push(`<div class="msg" style="grid-column:${a + 1}/${b + 2}">
        <div class="mlab" style="padding:0 ${span ? 30 : 10}px">${num}<span class="t">${it.t}</span></div>
        <div class="arw" style="margin:6px ${LW / 2}px 0"><svg>${MARKERS}<line x1="${x1}" y1="13" x2="${x2}" y2="13" stroke="${v.color}" stroke-width="${v.w}" stroke-dasharray="${v.dash}" stroke-linecap="${v.cap}" marker-end="url(#h-${k})"/></svg>${dots}</div>
        ${it.s ? `<div class="msub"><span>${it.s}</span></div>` : ''}</div>`);
    }
    return `<div class="row" style="grid-template-columns:repeat(${n},${LW}px)">${items.join('')}</div>`;
  }).join('');
  const lives = d.lanes.map((l, i) => { const x = M + (n - 1 - i) * LW; const k = laneKind(l);
    return (k === 'view' ? `<div class="vcol" style="left:${x - M + 18}px;width:${LW - 36}px"></div>` : '') + `<div class="life ${k}" style="left:${x - M + LW / 2}px"></div>` }).join('');
  const usedKinds = ['req', 'res', 'neg', 'info', 'setup'].filter(k => kinds.has(k));
  const dotLegend = usesDots ? `<div class="lg-i"><span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:${C.navy};flex:none;margin:0 37px"></span><div>نقطةٌ على الخط<small>يصل هذا الحساب أيضًا</small></div></div>` : '';
  const body = `
   <div class="band"><img src="${PUB}/brand-band-l.svg" alt=""></div>
   <img class="halo" src="${PUB}/brand-motif.svg" style="right:-60px;top:-40px;width:380px" alt="">
   <div style="padding:76px ${M}px 0">${header(d.title, d.sub, d.chip)}</div>
   <div style="padding:34px ${M}px 0"><div class="legend">${legendItems(usedKinds)}${dotLegend}</div></div>
   <div style="padding:40px ${M}px 0"><div class="lanes" style="grid-template-columns:repeat(${n},${LW}px)">${head}</div></div>
   <div style="padding:0 ${M}px"><div class="seq" style="padding:10px 0 40px">${lives}${rows}</div></div>
   ${d.notes ? `<div style="padding:10px ${M}px 0"><div class="notes"><div class="ttl2">منعطفاتٌ وشروط</div>${d.notes.map(t => `<div class="it"><i></i><div>${t}</div></div>`).join('')}</div></div>` : ''}
   <div style="padding:50px ${M}px 50px">${footer(SRC)}</div>`;
  return { name: d.name, w: W, html: page(body, W) };
}

/* ===== محتوى العمليات ===== */
const FLOWS = [
{
  name: '01-الزيارة-الميدانية', chip: '1 من 8',
  title: 'الزيارة الميدانية',
  sub: 'طلبٌ قبل التنفيذ وتقريرٌ بعده. تمرّ على ثلاثة حسابات، وإدارة التدريب تطّلع ولا تعتمد.',
  lanes: [
    { id: 'emp', role: 'صاحب الطلب: يطلب، وينفّذ، ويرفع الشاهد' },
    { id: 'comm', role: 'موافقةٌ مبدئية قبل الرئيس' },
    { id: 'lm', role: 'يصرّح بالزيارة، ثم يعتمد تقريرها' },
    { id: 'tm', kind: 'view', role: 'تتابع الحالة والتقارير، دون اعتماد' },
  ],
  rows: [
    { sec: 'أولًا: الطلب قبل التنفيذ' },
    { items: [{ from: 'emp', to: 'comm', k: 'req', t: 'طلب زيارة', s: 'نوعها (جهةٌ أو خبير)، والموقع، والتاريخ المقترح، والهدف' }, { watch: 'tm', text: 'تراه' }] },
    { items: [{ from: 'comm', to: 'lm', k: 'req', t: 'موافقةٌ مبدئية، فيتحوّل الطلب للرئيس' }, { watch: 'tm', text: 'تراه' }] },
    { from: 'comm', to: 'emp', k: 'res', n: false, t: 'يصله: وافق الاتصال المؤسسي، والطلب عند رئيسك' },
    { from: 'comm', to: 'emp', k: 'neg', n: false, t: 'أو: إعادةٌ للتعديل، أو رفض', s: 'بسببٍ مكتوب. والمُعاد يُعدَّل ويُرسل من جديد' },
    { items: [{ from: 'lm', to: 'emp', k: 'res', t: 'تصريحٌ بالزيارة', s: 'نفّذها في موعدها، ثم ارفع التقرير والشاهد' }, { watch: 'tm', text: 'تراه' }] },
    { from: 'lm', to: 'emp', k: 'neg', n: false, t: 'أو: إعادةٌ للتعديل، أو رفض', s: 'بسببٍ مكتوب' },
    { sec: 'ثانيًا: التنفيذ والتقرير' },
    { self: 'emp', k: 'req', t: 'ينفّذ الزيارة في موعدها', s: 'لا يُقبل التقرير قبل تاريخ الزيارة' },
    { items: [{ from: 'emp', to: 'lm', k: 'req', t: 'تقرير الزيارة والشاهد', s: 'المدة والمحاور والنتائج والتوصيات. والشاهد شرطٌ للإرسال' }, { watch: 'tm', text: 'تراه' }] },
    { items: [{ from: 'lm', to: 'emp', k: 'res', t: 'اعتماد التقرير: تُغلق الزيارة', s: 'وتُضاف مدتها إلى سجل التطوير المهني' }, { watch: 'tm', text: 'تراه' }] },
    { from: 'lm', to: 'comm', k: 'info', t: 'نسخة التقرير للعلم', s: 'تصله تلقائيًّا لحظة الإغلاق' },
    { from: 'lm', to: 'emp', k: 'neg', n: false, t: 'أو: إعادةٌ أو رفض', s: 'والمُعاد يرجع إلى أول المسار: يُعدَّل ويُرسل طلبًا من جديد' },
  ],
  notes: [
    '<b>تُطوى محطة الاتصال المؤسسي</b> فيذهب الطلب إلى الرئيس مباشرةً، في حالتين: إذا أوقف مسؤول النظام اشتراطها في الإعدادات، أو إذا كان معتمد الاتصال الوحيد هو رئيس الموظف نفسه.',
    '<b>ولمعتمد الاتصال أن يفوّض</b> زميلًا من إدارته أو من مرؤوسيه حتى 180 يومًا، فيصل الطلب إليهما معًا، وأيّهما قرّر مضى قراره.',
    '<b>وإن كان الاشتراط مفعّلًا ولا معتمد معيَّن</b>، لا يُرسَل الطلب أصلًا حتى يضع مسؤول النظام العلامة على موظف.',
  ],
},
{
  name: '02-التسجيل-والترشيح', chip: '2 من 8',
  title: 'التسجيل في الدورات والترشيح لها',
  sub: 'ثلاثة طرقٍ إلى المقعد: الموظف يسجّل بنفسه، أو يرشّحه رئيسه، أو تضيفه إدارة التدريب.',
  lanes: [
    { id: 'emp', role: 'يسجّل، ويصله تأكيد مقعده' },
    { id: 'lm', role: 'يرشّح من فريقه، ويعتمد التسجيل إن فُعّل اشتراطه' },
    { id: 'tm', role: 'تنشر الدورة، وتعتمد الترشيح' },
  ],
  rows: [
    { from: 'tm', to: 'emp', k: 'req', t: 'فرصةٌ تدريبية جديدة', s: 'تنشر الدورة فيصل الإشعار لموظفي الإدارات المستهدفة' },
    { sec: 'أ. الموظف يسجّل بنفسه' },
    { items: [{ self: 'emp', k: 'res', t: 'يسجّل فيُؤكَّد مقعده فورًا', s: 'أو يدخل قائمة الانتظار إن اكتملت المقاعد' }, { note: 'هذا هو الوضع الافتراضي: «اشتراط اعتماد الرئيس» مقفلٌ في إعدادات مسؤول النظام.', span: ['lm', 'tm'] }] },
    { items: [{ note: '<b>وإذا فُعّل الاشتراط</b>، يمرّ التسجيل على الرئيس أولًا:', span: ['emp', 'lm'] }] },
    { from: 'emp', to: 'lm', k: 'req', t: 'طلب تسجيلٍ في الدورة' },
    { from: 'lm', to: 'emp', k: 'res', t: 'اعتماد: مقعدٌ مؤكَّد', s: 'أو قائمة الانتظار إن اكتملت المقاعد' },
    { from: 'lm', to: 'emp', k: 'neg', n: false, t: 'أو: رفضٌ بسببٍ مكتوب' },
    { sec: 'ب. الرئيس يرشّح من فريقه' },
    { from: 'lm', to: 'tm', k: 'req', t: 'ترشيح موظفٍ لدورة', s: 'مع مبرّر، مثل: فجوةٌ ظهرت في تقييم الكفايات' },
    { from: 'lm', to: 'emp', k: 'info', t: 'يصله: رشّحك رئيسك، وبانتظار إدارة التدريب' },
    { from: 'tm', to: 'emp', k: 'res', t: 'اعتماد الترشيح: مقعدٌ مؤكَّد' },
    { items: [{ from: 'tm', to: 'emp', k: 'neg', n: false, t: 'أو: رفضٌ بسببٍ مكتوب' }] },
    { items: [{ note: 'لا يصل الرئيسَ إشعارٌ بالقرار؛ يرى حالة ترشيحاته في جدوله.', span: ['lm', 'lm'] }] },
    { sec: 'ج. إدارة التدريب تضيف مباشرةً' },
    { from: 'tm', to: 'emp', k: 'res', t: 'تسجيلٌ إداري: مقعدٌ مؤكَّد', s: 'من شاشة إدارة الدورة، بلا اعتماد أحد' },
  ],
  notes: [
    '<b>قائمة الانتظار تتحرّك وحدها</b>: إذا أُلغي تسجيلٌ، انتقل أقدم من في الانتظار إلى مقعدٍ مؤكَّد ووصله إشعار.',
    '<b>والموظف يلغي تسجيله بنفسه</b>، لكنه لا يكتب حضوره ولا درجاته: تلك لإدارة التدريب (الصورة 3).',
  ],
},
{
  name: '03-الإتمام-وقياس-الأثر', chip: '3 من 8',
  title: 'الإتمام والشهادة وقياس الأثر',
  sub: 'من يصدر الشهادة يختلف بنوع الدورة. وبعد الإتمام يبدأ قياس الأثر عند الرئيس.',
  lanes: [
    { id: 'emp', role: 'يتعلّم، وتصله الشهادة، ويقيّم الدورة' },
    { id: 'lm', role: 'يقيّم أثر التدريب على عمل الموظف' },
    { id: 'tm', role: 'تسجّل الحضور، وتعتمد الإتمام، وتقيس الأثر' },
    { id: 'trainer', kind: 'view', tag: ['هنا: يطّلع', 'sky'], role: 'يرى نتائج متدربي برامجه' },
  ],
  rows: [
    { sec: 'أ. دورةٌ حضورية' },
    { items: [{ self: 'tm', k: 'req', t: 'تسجّل الحضور والدرجات القبلية والبعدية' }, { watch: 'trainer', text: 'يرى الأسماء والدرجات' }] },
    { from: 'tm', to: 'emp', k: 'res', t: 'اعتماد الإتمام: شهادةٌ وساعاتٌ معتمدة', s: 'ومعه دعوةٌ لتقييم الدورة، وبطاقة التقييم البعدي' },
    { sec: 'ب. دورةٌ مسجّلة فيها اختبار' },
    { items: [{ self: 'emp', k: 'res', t: 'يشاهد الدروس ويجتاز الاختبار', s: 'النظام يصحّح ويصدر الشهادة تلقائيًّا، بلا اعتماد أحد' }, { watch: 'trainer', text: 'يرى الدرجة' }] },
    { items: [{ note: 'إن استنفد المحاولات ولم يجتز، يطلب إعادة الدورة من إدارة التدريب (الصورة 4).', span: ['lm', 'tm'] }] },
    { sec: 'ج. دورةٌ مسجّلة بلا اختبار' },
    { from: 'emp', to: 'tm', k: 'req', t: 'طلب اعتماد الإتمام', s: 'بعد إكمال المشاهدة، وقد يكون بإقرارٍ ذاتي' },
    { from: 'tm', to: 'emp', k: 'res', t: 'اعتماد: شهادةٌ وساعات' },
    { from: 'tm', to: 'emp', k: 'neg', n: false, t: 'أو: رفض', s: 'فيُحذف الإتمام، ويعيد الدورة ثم يطلب من جديد' },
    { sec: 'د. بعد الإتمام' },
    { items: [{ from: 'emp', to: 'tm', k: 'info', t: 'تقييمه للدورة (استبانة)', s: 'يظهر في «قياس الأثر: ردّ الفعل»' }, { watch: 'trainer', text: 'يرى التقييمات بلا أسماء' }] },
    { self: 'lm', k: 'req', t: 'يحين تقييم الأثر', s: 'بعد 30 و60 و90 يومًا من الإتمام' },
    { from: 'tm', to: 'lm', k: 'req', t: 'تذكيرٌ بتقييمٍ مستحق', s: 'عند الحاجة' },
    { from: 'lm', to: 'tm', k: 'info', t: 'تقييم الأثر بدليلٍ ملاحَظ', s: 'سلوكٌ أو مخرج عملٍ محدّد، لا انطباعٌ عام' },
  ],
  notes: [
    '<b>مدير الجمعية</b> يطّلع على الإنجاز وقياس الأثر في لوحته كما تراها إدارة التدريب، ولا يرسل تذكيرًا.',
    '<b>والمدرب</b> لا يرى إجابات الاختبار ولا أسماء من قيّموا الدورة؛ يرى الدرجات والتقييمات فقط.',
  ],
},
{
  name: '04-طلبات-إدارة-التدريب', chip: '4 من 8', lw: 820,
  title: 'طلباتٌ تصل إدارة التدريب مباشرةً',
  sub: 'لا يمرّ شيءٌ منها على الرئيس المباشر: الموظف يطلب، وإدارة التدريب تقرّر.',
  lanes: [
    { id: 'emp', role: 'يطلب، ويصله القرار' },
    { id: 'tm', role: 'تراجع وتقرّر' },
  ],
  rows: [
    { sec: 'أ. اعتماد دورةٍ خارجية' },
    { from: 'emp', to: 'tm', k: 'req', t: 'طلب اعتماد دورةٍ خارجية', s: 'الجهة والتاريخ والساعات والمهارات، وشهادة الحضور' },
    { from: 'tm', to: 'emp', k: 'res', t: 'اعتماد: تُضاف ساعاتها إلى سجله' },
    { from: 'tm', to: 'emp', k: 'neg', n: false, t: 'أو: رفضٌ بسببٍ مكتوب' },
    { sec: 'ب. إعادة دورةٍ مسجّلة' },
    { from: 'emp', to: 'tm', k: 'req', t: 'طلب إعادة الدورة', s: 'بعد استنفاد محاولات الاختبار، مع السبب' },
    { from: 'tm', to: 'emp', k: 'res', t: 'موافقة: تُفتح الدورة والاختبار من جديد', s: 'وتبقى محاولاته السابقة محفوظة' },
    { from: 'tm', to: 'emp', k: 'neg', n: false, t: 'أو: رفضٌ بملاحظة' },
    { sec: 'ج. موظفٌ لا يرى مسارًا تدريبيًّا' },
    { from: 'emp', to: 'tm', k: 'req', t: 'طلب مسارٍ تدريبي', s: 'بزرٍّ في حسابه، مرةً في اليوم' },
    { self: 'tm', k: 'res', t: 'تسند إليه المسار', s: 'فيظهر عنده «مساري التدريبي». ولا يُرسَل إشعار' },
  ],
  notes: [
    '<b>وإتمام الدورة المسجّلة بلا اختبار</b> طلبٌ يصل إدارة التدريب أيضًا، وهو في الصورة 3.',
    '<b>والرئيس المباشر</b> لا يقرّر في الدورة الخارجية ولا في الإعادة، ولا يصله إشعارٌ بهما.',
  ],
},
{
  name: '05-الأسئلة-والتعليقات', chip: '5 من 8',
  title: 'الأسئلة والتعليقات، ومنجم الأفكار',
  sub: 'سؤال البرنامج يصل مدرّبه وإدارة التدريب معًا. وسؤال المنجم يصل إدارة التدريب وحدها.',
  lanes: [
    { id: 'emp', role: 'يسأل ويعلّق، باسمه أو بإخفائه' },
    { id: 'trainer', role: 'يردّ على تعليقات برامجه وحدها' },
    { id: 'tm', role: 'تسند البرامج، وتردّ على الجميع' },
  ],
  rows: [
    { from: 'tm', to: 'trainer', k: 'req', t: 'إسناد برنامجٍ إليه', s: 'دورةٌ أو مادةٌ مسجّلة أو مقروءة، فتصير من «برامجه»' },
    { sec: 'أ. سؤالٌ أو تعليق على برنامجٍ له مدرّب' },
    { from: 'emp', to: ['trainer', 'tm'], k: 'req', t: 'تعليقٌ أو سؤالٌ أو مقترح', s: 'يصل المدرب وإدارة التدريب معًا' },
    { from: 'trainer', to: 'emp', k: 'res', t: 'ردّ المدرب', s: 'فيصير التعليق «مُجابًا» ويصل صاحبه إشعار' },
    { from: 'tm', to: 'emp', k: 'res', n: false, t: 'أو: ردّ إدارة التدريب' },
    { sec: 'ب. منجم الأفكار' },
    { from: 'emp', to: 'tm', k: 'req', t: 'سؤالٌ أو مقترحٌ أو تجربة', s: 'لا مدرّب له، فيصل إدارة التدريب وحدها' },
    { from: 'tm', to: 'emp', k: 'res', t: 'ردّ إدارة التدريب' },
  ],
  notes: [
    '<b>إخفاء الاسم</b> يُخفيه عن بقية المستخدمين: يصل المدربَ «موظف دون إظهار الاسم».',
    '<b>والمدرب</b> لا تصله تعليقات برامج غيره أصلًا، ولا يملك الردّ عليها.',
    '<b>والرئيس المباشر</b> لا يدير التعليقات ولا يردّ عليها.',
  ],
},
{
  name: '06-الكفايات-والاحتياج', chip: '6 من 8',
  title: 'الكفايات وتحليل الاحتياج',
  sub: 'تقييمان لكل كفاية، ومنهما الفجوة. ومن الفجوات تُبنى الخطة والدورات.',
  lanes: [
    { id: 'emp', role: 'يقيّم نفسه' },
    { id: 'lm', role: 'يقيّم كفايات فريقه وأسباب الفجوة' },
    { id: 'tm', role: 'تحلّل الاحتياج وتبني الخطة' },
    { id: 'gm', role: 'يرى التحليل كاملًا، ولا يكتب فيه' },
  ],
  rows: [
    { from: 'emp', to: 'lm', k: 'req', t: 'تقييمٌ ذاتيٌّ للكفايات', s: 'يصل الرئيسَ: «أكمل تقييمه الذاتي، وبانتظار تقييمك»' },
    { self: 'lm', k: 'req', t: 'تقييم الرئيس للكفايات نفسها', s: 'مع أسباب الفجوة وملاحظته' },
    { items: [{ from: 'lm', to: 'tm', k: 'info', t: 'التقييمان يغذّيان تحليل الاحتياج', s: 'الفجوة = مستوى الوظيفة المطلوب − تقييم الرئيس (أو الذاتي إن لم يقيّم)' }, { watch: 'gm', text: 'يرى' }] },
    { items: [{ self: 'tm', k: 'req', t: 'تحليل الاحتياج ← الخطة والبرامج ← الدورات' }, { watch: 'gm', text: 'يرى' }] },
    { sec: 'ثم يعود الأثر إلى الموظف' },
    { from: 'tm', to: 'emp', k: 'req', t: 'فرصةٌ تدريبية تسدّ الفجوة', s: 'الصورة 2' },
    { from: 'lm', to: 'tm', k: 'req', t: 'ترشيحٌ لدورةٍ بسبب الفجوة', s: 'الصورة 2' },
  ],
  notes: [
    '<b>الوظائف والكفايات المطلوبة لكلٍّ منها</b> تحرّرها إدارة التدريب، ومسؤول النظام كذلك.',
    '<b>والموظف</b> لا يكتب تقييم رئيسه، والرئيس لا يكتب التقييم الذاتي.',
  ],
},
{
  name: '07-المسار-التدريبي', chip: '7 من 8',
  title: 'المسار التدريبي',
  sub: 'محاورُ يمشيها الموظف، في كلٍّ منها تعلّمٌ وبطاقة تطبيقٍ يطّلع عليها رئيسه.',
  lanes: [
    { id: 'emp', role: 'يمشي المحاور ويكتب بطاقاتها' },
    { id: 'lm', role: 'يطّلع على بطاقات التطبيق' },
    { id: 'tm', role: 'تسند المسار وتعتمد شهادات المحاور' },
  ],
  rows: [
    { from: 'tm', to: 'emp', k: 'req', t: 'إسناد المسار', s: 'فيظهر عنده «مساري التدريبي» بمحاوره' },
    { sec: 'في كل محور' },
    { self: 'emp', k: 'req', t: 'يتعلّم: محاضرةٌ أو دورة', s: 'ثم يكتب بطاقة التطبيق' },
    { from: 'emp', to: 'tm', k: 'req', t: 'شهادة دورة المحور', s: 'تُرسل طلبَ دورةٍ خارجية لاعتمادها' },
    { from: 'tm', to: 'emp', k: 'res', t: 'اعتماد الشهادة', s: 'أو رفضها بسبب، كما في الصورة 4' },
    { from: 'emp', to: 'lm', k: 'req', t: 'بطاقة التطبيق' },
    { from: 'emp', to: 'tm', k: 'info', n: false, t: 'ونسخةٌ منها لإدارة التدريب' },
    { from: 'lm', to: 'emp', k: 'res', t: '«اطّلعتُ على بطاقتك»', s: 'مع ملاحظةٍ إن شاء' },
    { sec: 'عند إتمام كل المحاور' },
    { from: 'emp', to: ['lm', 'tm'], k: 'info', t: 'بطاقة الإنجاز', s: 'المحاور والساعات المعتمدة، تصل الرئيس وإدارة التدريب' },
  ],
  notes: [
    '<b>إن لم يُسنَد إليه مسار</b>، يطلبه بزرٍّ فيصل إدارة التدريب (الصورة 4).',
    '<b>والاطّلاع على البطاقة</b> للرئيس المباشر وحده؛ لا يكتبه الموظف ولا إدارة التدريب.',
  ],
},
{
  name: '08-تجهيز-المنصة', chip: '8 من 8', lw: 470,
  title: 'مسؤول النظام: يجهّز المنصة للجميع',
  sub: 'يدير الأداة لا المحتوى: يبني الحسابات والعلاقات بينها، ولا يقرّر في التدريب شيئًا.',
  lanes: [
    { id: 'sys', role: 'يجهّز ويضبط' },
    { id: 'emp', role: 'كل حساب' },
    { id: 'lm', role: 'رئيس له فريق' },
    { id: 'comm', role: 'علامةٌ على موظف' },
    { id: 'trainer', role: 'حسابٌ مربوط بملف' },
    { id: 'tm', role: 'صاحبة المحتوى' },
  ],
  rows: [
    { from: 'sys', to: ['emp', 'lm', 'comm', 'trainer', 'tm'], k: 'setup', t: 'ينشئ الحساب ويحدّد صفاته', s: 'ويصل صاحبه إشعار ترحيب. ومنها حساب مدير الجمعية' },
    { from: 'sys', to: ['emp', 'lm'], k: 'setup', t: 'يبني الهيكل ويعيّن لكل موظفٍ رئيسه', s: 'فيتكوّن «فريق» الرئيس: عليه وحده يعتمد ويرى' },
    { from: 'sys', to: 'comm', k: 'setup', t: 'يضع علامة «معتمد اتصال مؤسسي»', s: 'على موظفٍ قائم' },
    { from: 'sys', to: 'trainer', k: 'setup', t: 'يربط حساب المدرب بملفه', s: 'في قائمة المدربين، وبه يرى برامجه' },
    { from: 'sys', to: ['lm', 'comm'], k: 'setup', t: 'مفتاحا الاعتماد في الإعدادات', s: 'اعتماد الرئيس للتسجيل: مقفلٌ افتراضيًّا · الموافقة المبدئية للزيارة: مفعّلةٌ افتراضيًّا' },
    { from: 'sys', to: ['emp', 'lm', 'comm', 'trainer', 'tm'], k: 'setup', t: 'كلمة مرورٍ مؤقتة عند الحاجة', s: 'وهو وحده يصدرها' },
    { self: 'sys', k: 'setup', t: 'النسخ الاحتياطي والاستعادة', s: 'وسجل التدقيق له وحده' },
  ],
  notes: [
    '<b>لا يكتب في سجلات التدريب، ولا يعتمد طلبًا، ولا يغيّر صفات حسابه أو حالته بنفسه.</b> استثناؤه الوحيد: حذف البيانات التجريبية.',
    '<b>والعكس كذلك</b>: إدارة التدريب لا تكتب في المستخدمين ولا الهيكل ولا الإعدادات.',
    '<b>وقد يكون موظفًا أيضًا</b>، فيتدرّب على سجلاته كأي موظف.',
  ],
},
];

/* ===== التصوير ===== */
const only = process.argv[2];
const jobs = [overview(), ...FLOWS.map(seq)].filter(j => !only || j.name.startsWith(only));
const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: +(process.env.DSF || 2) });
const pdfs = [];
for (const j of jobs) {
  const p = await ctx.newPage();
  await p.setViewportSize({ width: j.w, height: 1000 });
  const tmp = path.join(OUT, '.' + j.name + '.html');
  fs.writeFileSync(tmp, j.html);
  await p.goto('file://' + tmp);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  const h = await p.evaluate(() => { const c = document.getElementById('cv'); return Math.ceil(c.scrollHeight) });
  await p.evaluate(h => { document.getElementById('cv').style.height = h + 'px' }, h);
  await p.setViewportSize({ width: j.w, height: h });
  await p.locator('#cv').screenshot({ path: path.join(OUT, j.name + '.png') });
  if (!process.env.NOPDF) {
    const pf = path.join(OUT, '.' + j.name + '.pdf');
    await p.pdf({ path: pf, width: j.w + 'px', height: h + 'px', printBackground: true, pageRanges: '1' });
    pdfs.push(pf);
  }
  if (!process.env.KEEP) fs.unlinkSync(tmp);
  console.log(j.name, j.w + '×' + h);
  await p.close();
}
await browser.close();
if (pdfs.length > 1 && !only) {
  execFileSync('pdfunite', [...pdfs, path.join(OUT, 'خريطة-الحسابات.pdf')]);
  pdfs.forEach(f => fs.unlinkSync(f));
} else pdfs.forEach(f => fs.unlinkSync(f));
