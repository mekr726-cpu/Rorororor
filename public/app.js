const $ = (id) => document.getElementById(id);
const screens = { phone: $('s-phone'), code: $('s-code'), done: $('s-done') };
let sessionId = null;
let realCode = null;
let timer = null;

const show = (name) => {
  for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
};

$('btn-start').addEventListener('click', async () => {
  const phone = $('phone').value.trim();
  $('err1').hidden = true;
  if (!phone) return err($('err1'), 'أدخل رقم الهاتف');

  const btn = $('btn-start');
  btn.disabled = true;
  btn.textContent = 'جارٍ إرسال الطلب…';

  try {
    const r = await fetch('/api/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'فشل الطلب');

    sessionId = data.id;
    realCode = data.code;
    $('code').textContent = data.code;
    $('code-input').value = '';
    show('code');
    startPolling();
  } catch (e) {
    err($('err1'), e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'إكمال الطلب';
  }
});

$('btn-copy').addEventListener('click', () => {
  navigator.clipboard?.writeText(realCode || '');
  $('btn-copy').textContent = 'تم النسخ';
  setTimeout(() => ($('btn-copy').textContent = 'نسخ'), 1500);
});

$('code-input').addEventListener('input', (e) => {
  let v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (v.length > 4) v = v.slice(0, 4) + '-' + v.slice(4, 8);
  e.target.value = v;
});

$('btn-confirm').addEventListener('click', () => {
  const v = $('code-input').value.trim().toUpperCase();
  $('err2').hidden = true;

  if (!v) return err($('err2'), 'أدخل الرمز الظاهر');
  if (realCode && v !== realCode.toUpperCase()) {
    return err($('err2'), 'الرمز غير مطابق، تحقق من الأرقام');
  }

  $('btn-confirm').hidden = true;
  $('waiting').hidden = false;
  startPolling();
});

function startPolling() {
  clearInterval(timer);
  timer = setInterval(async () => {
    if (!sessionId) return;
    try {
      const r = await fetch(`/api/status/${sessionId}`);
      const { status } = await r.json();
      if (status === 'linked') {
        clearInterval(timer);
        show('done');
      }
    } catch {}
  }, 2000);
}

function err(el, msg) {
  el.textContent = msg;
  el.hidden = false;
}
