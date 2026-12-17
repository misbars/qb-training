/* ================= الشهادة: تصغيرٌ كامل في الجوال، وPDF بمقاسها الحقيقي ================= */
// الشهادة مصمَّمة بعرض 780px ونسبة A4 أفقية، وخطوطها ثابتة (الاسم 42px).
// كانت تأخذ عرض النافذة، فتضيق في الجوال إلى 350px والخطوط على حالها،
// فيركب الاسمُ الشعار ويخرج سطر التاريخ من الإطار. وكان ملف PDF يُلتقط
// من الشاشة كما هي، فيخرج من الجوال متداخلًا مثلها.
// الآن: تُرسم دائمًا بعرضها الحقيقي، وتُصغَّر صورةً واحدة لتسع النافذة،
// وتُلتقط للـPDF بلا تصغير وتُوضع في صفحة A4 أفقية واحدة.
const CERT_W = 780;

function certFit() {
  const w = document.querySelector('#layer .cert-fit'), b = w && w.querySelector('#certbox');
  if (!b) return;
  const fit = () => {
    if (!b.isConnected) { removeEventListener('resize', fit); return }
    const k = Math.min(1, w.clientWidth / CERT_W);
    b.style.transform = k < 1 ? `scale(${k})` : '';
    w.style.height = k < 1 ? Math.ceil(b.offsetHeight * k) + 'px' : '';
  };
  fit();
  addEventListener('resize', fit);
}

async function certPdf(id) {
  const el = document.querySelector('#certbox');
  if (!el) { toast('لا محتوى للتصدير'); return }
  const name = 'شهادة-' + id + '.pdf';
  audit('export', 'report', name, 'pdf');
  try {
    await Promise.all([loadScript(CDN.h2c), loadScript(CDN.pdf)]);
    const canvas = await html2canvas(el, {
      scale: 3, backgroundColor: '#ffffff', useCORS: true,
      // النسخة الملتقطة وحدها تعود لمقاسها؛ الشاشة لا تتحرك
      onclone: d => {
        const b = d.getElementById('certbox'); if (!b) return;
        b.style.transform = 'none';
        const w = b.parentElement; if (w) { w.style.height = ''; w.style.overflow = 'visible' }
      }
    });
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'l', unit: 'pt', format: 'a4' });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 18;
    let iw = pw - 2 * m, ih = canvas.height * iw / canvas.width;
    if (ih > ph - 2 * m) { ih = ph - 2 * m; iw = canvas.width * ih / canvas.height }
    pdf.addImage(canvas.toDataURL('image/jpeg', .95), 'JPEG', (pw - iw) / 2, (ph - ih) / 2, iw, ih);
    await saveFile(name, pdf.output('blob'));
  } catch (e) { toast('تعذّر إنشاء PDF', 'استخدم الطباعة من المتصفح (Ctrl+P) كبديل') }
}

if (typeof ACT !== 'undefined') ACT['cert-pdf'] = t => certPdf(t.dataset.id);
