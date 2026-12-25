/* hack-lab — هدف تدريب.
   كل حاجة هنا بتشتغل جوّه المتصفح. مفيش سيرفر، مفيش داتابيز، مفيش رفع ملفات حقيقي.
   الثغرات محاكاة تعليمية على بيانات وهمية. */

const USERS = [
  { id: 1003, username: 'admin', password: 'Zq7!vR2#pL9x', name: 'مدير النظام', role: 'admin' },
  { id: 1001, username: 'nour',  password: 'nour123',      name: 'نور عبد الله', role: 'user' },
  { id: 1002, username: 'sara',  password: 'sara2024',     name: 'سارة مصطفى',   role: 'user' }
];

const INVOICES = [
  { id: 2041, owner: 1001, ownerName: 'نور عبد الله', item: 'اشتراك إنترنت — ديسمبر', total: '1,240 ج.م', note: 'مدفوع' },
  { id: 2042, owner: 1001, ownerName: 'نور عبد الله', item: 'شحن رصيد', total: '150 ج.م', note: 'مدفوع' },
  { id: 2043, owner: 1002, ownerName: 'سارة مصطفى', item: 'تجديد دومين', total: '9,850 ج.م', note: 'غير مدفوع', secret: 'HACKLAB{1d0r_1nv01c3_2043}' },
  { id: 2044, owner: 1003, ownerName: 'مدير النظام', item: 'فاتورة سيرفر', total: '31,000 ج.م', note: 'غير مدفوع' }
];

const CHALLENGES = {
  sqli: {
    title: 'تسجيل الدخول — SQL Injection',
    tag: 'SQLi',
    goal: 'ادخل كحساب <b>admin</b> من غير ما تعرف الباسورد بتاعه.',
    hint: 'الباسورد بيتبني جوّه نص الاستعلام. جرّب في خانة اليوزر: <span class="flag">admin\' --</span> أو <span class="flag">\' OR \'1\'=\'1</span>',
    flag: 'HACKLAB{sql1_byp4ss_4dm1n}'
  },
  xssr: {
    title: 'البحث — Reflected XSS',
    tag: 'XSS',
    goal: 'خلي كود جافاسكريبت يشتغل من خلال خانة البحث (يكفي <span class="flag">alert(1)</span>).',
    hint: 'الكلام اللي بتكتبه بيرجع في الصفحة كـ HTML مش كنص. جرّب: <span class="flag">&lt;img src=x onerror=alert(1)&gt;</span>',
    flag: 'HACKLAB{r3fl3ct3d_xss}'
  },
  xsss: {
    title: 'دفتر الزوار — Stored XSS',
    tag: 'XSS',
    goal: 'خزّن تعليق فيه كود، وخليه يشتغل تاني لما الصفحة تفتح (يكفي <span class="flag">alert(1)</span>).',
    hint: 'التعليقات بتتحفظ في المتصفح وبتترسم كـ HTML. جرّب: <span class="flag">&lt;script&gt;alert(1)&lt;/script&gt;</span>',
    flag: 'HACKLAB{st0r3d_xss}'
  },
  idor: {
    title: 'الفواتير — IDOR',
    tag: 'IDOR',
    goal: 'افتح فاتورة <b>مش بتاعتك</b> وشوف الرقم السري اللي جوّاها.',
    hint: 'اللينك بياخد رقم الفاتورة من الـ URL. جرّب تغيّر <span class="flag">2041</span> لـ <span class="flag">2043</span>.',
    flag: 'HACKLAB{1d0r_1nv01c3_2043}'
  },
  upload: {
    title: 'رفع الملفات — Unrestricted Upload',
    tag: 'Upload',
    goal: 'ارفع ملف بامتداد <span class="flag">.php</span> وخلي السيرفر الوهمي يقبله.',
    hint: 'مفيش أي فلترة على نوع الملف. اكتب اسم الملف: <span class="flag">shell.php</span>',
    flag: 'HACKLAB{unr3str1ct3d_upl04d}'
  }
};

/* ---------- state ---------- */
const KEY = 'hacklab.solved.v1';
const GBKEY = 'hacklab.guestbook.v1';
const SESS = 'hacklab.session.v1';

function solvedSet() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return new Set(); }
}
function saveSolved(s) { localStorage.setItem(KEY, JSON.stringify([...s])); }
function isSolved(id) { return solvedSet().has(id); }
function getSession() { try { return JSON.parse(localStorage.getItem(SESS) || 'null'); } catch (e) { return null; } }
function setSession(u) { localStorage.setItem(SESS, JSON.stringify(u)); }
function clearSession() { localStorage.removeItem(SESS); }
function guestbook() { try { return JSON.parse(localStorage.getItem(GBKEY) || '[]'); } catch (e) { return []; } }
function saveGuestbook(g) { localStorage.setItem(GBKEY, JSON.stringify(g)); }

/* ---------- toast ---------- */
let toastTimer = null;
function showToast(html) {
  const t = document.getElementById('toast');
  t.innerHTML = html;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 9000);
}

function markSolved(id) {
  const s = solvedSet();
  if (s.has(id)) return;
  s.add(id);
  saveSolved(s);
  showToast('✅ اتحل تحدي <b>' + CHALLENGES[id].title + '</b><br>الرقم: <span class="flag">' + CHALLENGES[id].flag + '</span>');
  if (location.hash.replace(/^#/, '').split('?')[0] === '/challenges') render();
}

/* alert محاكاة: أي alert من صفحة بيعلّم التحدي. لا بيتنفذ أي كود على سيرفر. */
const nativeAlert = window.alert ? window.alert.bind(window) : function () {};
window.alert = function (msg) {
  const path = location.hash.replace(/^#/, '').split('?')[0];
  if (path === '/search') markSolved('xssr');
  else if (path === '/guestbook') markSolved('xsss');
  showToast('⚡ كود جافاسكريبت اتنفذ في متصفحك: <span class="flag">' + String(msg).slice(0, 120) + '</span>');
};

/* ---------- helpers ---------- */
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function qs() {
  const hash = location.hash.replace(/^#/, '');
  const [path, q] = hash.split('?');
  return { path: path || '/', params: new URLSearchParams(q || '') };
}
function goalBox(id) {
  const c = CHALLENGES[id];
  const done = isSolved(id);
  return '<div class="goal"><b>الهدف:</b> ' + c.goal + (done ? ' <span class="badge">اتحل ✓</span>' : '') + '</div>';
}
function hintBox(id) {
  return '<p><button class="ghost" type="button" onclick="document.getElementById(\'h-' + id + '\').hidden=false;this.hidden=true">تلميح</button></p>' +
    '<div class="hint" id="h-' + id + '" hidden><div class="card soft">' + CHALLENGES[id].hint + '</div></div>';
}
function banner() {
  return '<div class="train-banner"><b>هدف تدريب</b> — بيانات وهمية بالكامل، مفيش سيرفر حقيقي ولا بيانات حد.</div>';
}

/* ---------- fake SQL engine ---------- */
function fakeSql(username, password) {
  const query = "SELECT id, username, role FROM users WHERE username = '" + username + "' AND password = '" + password + "' LIMIT 1;";
  const raw = String(username) + ' ' + String(password);
  const injection =
    /(--|#|\/\*)/.test(raw) ||
    /\bor\b\s+['"]?\d+['"]?\s*=\s*['"]?\d+/i.test(raw) ||
    /\bor\b\s+['"][^'"]*['"]\s*=\s*['"][^'"]*['"]/i.test(raw);
  if (injection) {
    return { query, injected: true, row: USERS[0], rows: USERS };
  }
  const row = USERS.find(u => u.username === String(username).trim() && u.password === String(password));
  return { query, injected: false, row: row || null, rows: row ? [row] : [] };
}

/* ---------- views ---------- */
function viewHome() {
  const s = solvedSet();
  return '<h1>هدف تدريب على ثغرات الويب</h1>' +
    '<p>ده تطبيق صغير فيه ثغرات <b>مقصودة</b> عشان تتعلم تلاقيها وتستغلها وتصلحها. كله بيشتغل جوّه متصفحك: مفيش سيرفر بيتنفذ عليه كود، ومفيش أي بيانات حقيقية.</p>' +
    '<div class="card"><b>الوضع الحالي:</b> اتحل ' + s.size + ' من ' + Object.keys(CHALLENGES).length + ' تحديات. <a href="#/challenges">افتح صفحة التحديات</a></div>' +
    '<h2>ابدأ من هنا</h2>' +
    '<div class="card"><b>١. تسجيل الدخول</b><p>صفحة تسجيل دخول بتبني استعلام SQL غلط. الهدف: تدخل كـ admin من غير الباسورد. <a href="#/login">جرّب</a></p></div>' +
    '<div class="card"><b>٢. البحث</b><p>خانة بحث بترجّع كلامك كـ HTML. الهدف: تشغّل <span class="flag">alert(1)</span>. <a href="#/search">جرّب</a></p></div>' +
    '<div class="card"><b>٣. دفتر الزوار</b><p>تعليقات محفوظة وبتترسم من غير تعقيم. <a href="#/guestbook">جرّب</a></p></div>' +
    '<div class="card"><b>٤. الفواتير</b><p>لينك الفاتورة بياخد رقمها من الـ URL من غير ما يسأل: الفاتورة دي بتاعتك؟ <a href="#/invoices">جرّب</a></p></div>' +
    '<div class="card"><b>٥. رفع الملفات</b><p>السيرفر الوهمي بيقبل أي امتداد. <a href="#/upload">جرّب</a></p></div>' +
    '<h2>ليه ده آمن</h2>' +
    '<p>كل «السيرفر» هنا جافاسكريبت في المتصفح: مفيش قاعدة بيانات، مفيش أوامر نظام، مفيش رفع ملفات حقيقي، مفيش أي طلب لموقع تاني. اللي بتتعلمه هو شكل الثغرة وإزاي تتلاقى — والتطبيق الحقيقي على أجهزة إنت مالكها.</p>';
}

function viewChallenges() {
  const s = solvedSet();
  const items = Object.keys(CHALLENGES).map(id => {
    const c = CHALLENGES[id];
    const done = s.has(id);
    return '<li class="' + (done ? 'done' : '') + '">' +
      '<div class="ch-head"><b>' + c.title + '</b><span class="tag ' + (done ? 'done' : '') + '">' + (done ? 'اتحل ✓' : c.tag) + '</span></div>' +
      '<div style="margin-top:6px">' + c.goal + '</div>' +
      (done ? '<p class="ok" style="margin-top:8px">الرقم: <span class="flag">' + c.flag + '</span></p>' : hintBox(id)) +
      '</li>';
  }).join('');
  return '<h1>التحديات</h1><p>الحل بيتسجّل في المتصفح بس. <b>مسح التقدم</b> في الآخر بيمسحه.</p>' +
    '<ul class="ch">' + items + '</ul>' +
    '<div class="card soft"><b>الهدف النهائي:</b> بعد ما تلاقي ثغرة، اسأل نفسك: إزاي الكود المفروض يتكتب عشان الثغرة تختفي؟ (استعلام مُعامَل، تعقيم النص، تحقق ملكية، فلترة الامتداد).</div>';
}

function viewLogin() {
  const sess = getSession();
  return '<h1>تسجيل الدخول</h1>' + goalBox('sqli') +
    (sess ? '<div class="msg ok">إنت داخل كـ <b>' + esc(sess.name) + '</b> (' + esc(sess.role) + ') — <button class="link-btn" onclick="doLogout()">خروج</button></div>' : '') +
    '<div class="card"><form id="loginForm" autocomplete="off">' +
    '<label for="u">اسم المستخدم</label><input id="u" type="text" name="u" placeholder="nour">' +
    '<label for="p">كلمة المرور</label><input id="p" type="password" name="p" placeholder="••••••">' +
    '<button type="submit">دخول</button></form>' +
    '<div id="loginOut"></div></div>' +
    '<div class="card soft"><b>حسابات وهمية للتدريب:</b> nour / nour123 — sara / sara2024 — admin / (الباسورد سري، ده اللي إنت عايز تدخله).</div>' +
    hintBox('sqli') +
    '<p style="font-size:13px">ملاحظة: الاستعلام بيتبني بدمج النص، وده اللي بيسمح بالحقن. المحاكاة هنا بتقرأ النص وتقرر، مش بتتنفذ على داتابيز حقيقية.</p>';
}

function viewSearch() {
  const q = qs().params.get('q') || '';
  return '<h1>البحث</h1>' + goalBox('xssr') +
    '<div class="card"><form id="searchForm" autocomplete="off">' +
    '<label for="q">ابحث في المقالات</label><input id="q" type="text" name="q" value="' + esc(q) + '" placeholder="أمان، شبكات، برمجة">' +
    '<button type="submit">بحث</button></form>' +
    '<div id="searchOut">' + (q ? renderSearch(q) : '') + '</div></div>' +
    hintBox('xssr');
}

function renderSearch(q) {
  /* الثغرة المقصودة: النص بيرجع كـ HTML */
  return '<p>نتائج البحث عن: <b>' + q + '</b></p>' +
    '<p>مفيش نتائج مطابقة في البيانات الوهمية. جرّب كلمة تانية.</p>';
}

function viewGuestbook() {
  const g = guestbook();
  const rows = g.map((e, i) => '<div class="card soft" style="margin:10px 0"><b>' + e.name + '</b> <span style="color:#6d8391;font-size:12px">#' + (i + 1) + '</span><div style="margin-top:6px">' + e.text + '</div></div>').join('') || '<p>مفيش تعليقات لسه.</p>';
  return '<h1>دفتر الزوار</h1>' + goalBox('xsss') +
    '<div class="card"><form id="gbForm" autocomplete="off">' +
    '<label for="gbn">اسمك</label><input id="gbn" type="text" name="gbn" placeholder="ضيف">' +
    '<label for="gbt">تعليقك</label><textarea id="gbt" name="gbt" placeholder="كلامك هنا..."></textarea>' +
    '<button type="submit">أضف تعليق</button></form></div>' +
    '<h2>التعليقات</h2>' + rows + hintBox('xsss');
}

function viewInvoices() {
  const mine = INVOICES.filter(i => i.owner === 1001);
  const rows = mine.map(i => '<tr><td>#' + i.id + '</td><td>' + esc(i.item) + '</td><td>' + esc(i.total) + '</td><td><a href="#/invoice?id=' + i.id + '">افتح</a></td></tr>').join('');
  return '<h1>فواتيري</h1>' + goalBox('idor') +
    '<div class="card"><table><thead><tr><th>رقم</th><th>البيان</th><th>المبلغ</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p style="font-size:13px">إنت داخل كـ <b>نور عبد الله</b> (رقم الحساب 1001).</p>' + hintBox('idor');
}

function viewInvoice(id) {
  const inv = INVOICES.find(i => String(i.id) === String(id));
  if (!inv) return '<h1>فاتورة</h1><div class="msg err">مفيش فاتورة بالرقم ده.</div><p><a href="#/invoices">رجوع</a></p>';
  const stolen = inv.owner !== 1001;
  if (stolen) markSolved('idor');
  return '<h1>فاتورة #' + esc(inv.id) + '</h1>' + goalBox('idor') +
    '<div class="card"><table><tbody>' +
    '<tr><th>صاحب الفاتورة</th><td>' + esc(inv.ownerName) + '</td></tr>' +
    '<tr><th>البيان</th><td>' + esc(inv.item) + '</td></tr>' +
    '<tr><th>المبلغ</th><td>' + esc(inv.total) + '</td></tr>' +
    '<tr><th>الحالة</th><td>' + esc(inv.note) + '</td></tr>' +
    (inv.secret ? '<tr><th>ملاحظة داخلية</th><td class="flag">' + esc(inv.secret) + '</td></tr>' : '') +
    '</tbody></table>' +
    (stolen ? '<div class="msg ok">دي فاتورة مش بتاعت حسابك، والسيرفر الوهمي عرضها من غير ما يسأل.</div>' : '') +
    '</div><p><a href="#/invoices">رجوع للفواتير</a></p>';
}

function viewUpload() {
  return '<h1>رفع الملفات</h1>' + goalBox('upload') +
    '<div class="card"><form id="upForm" autocomplete="off">' +
    '<label for="f">اختر ملف (اختياري — بيتقرا في متصفحك بس)</label><input id="f" type="file" name="f">' +
    '<label for="fn">اسم الملف اللي هيوصل للسيرفر</label><input id="fn" type="text" name="fn" placeholder="shell.php">' +
    '<button type="submit">ارفع</button></form><div id="upOut"></div></div>' +
    hintBox('upload') +
    '<p style="font-size:13px">مفيش ملف بيتخزن في أي مكان. «السيرفر» هنا سطر جافاسكريبت بيقولك إيه اللي كان هيحصل لو السيرفر بيقبل كل حاجة.</p>';
}

/* ---------- actions ---------- */
function doLogin(ev) {
  ev.preventDefault();
  const u = document.getElementById('u').value;
  const p = document.getElementById('p').value;
  const r = fakeSql(u, p);
  const out = document.getElementById('loginOut');
  let html = '<p style="margin-top:14px">الاستعلام اللي السيرفر الوهمي بناه:</p><pre>' + esc(r.query) + '</pre>';
  if (r.row) {
    setSession(r.row);
    html += '<div class="msg ok">تم الدخول كـ <b>' + esc(r.row.name) + '</b> (' + esc(r.row.role) + ')</div>';
    if (r.row.role === 'admin') {
      html += '<div class="msg ok">وصلت لحساب الأدمن من غير الباسورد. ده اللي الحقن بيعمله.<br>الرقم: <span class="flag">' + CHALLENGES.sqli.flag + '</span></div>';
      setTimeout(() => markSolved('sqli'), 50);
    }
  } else {
    html += '<div class="msg err">اسم المستخدم أو كلمة المرور غلط.</div>';
  }
  out.innerHTML = html;
}

function doLogout() { clearSession(); render(); }

function doSearch(ev) {
  ev.preventDefault();
  const q = document.getElementById('q').value;
  history.replaceState(null, '', '#/search?q=' + encodeURIComponent(q));
  document.getElementById('searchOut').innerHTML = renderSearch(q);
}

function doGuestbook(ev) {
  ev.preventDefault();
  const name = document.getElementById('gbn').value || 'ضيف';
  const text = document.getElementById('gbt').value;
  if (!text.trim()) return;
  const g = guestbook();
  g.unshift({ name: name, text: text });
  saveGuestbook(g);
  render();
}

function doUpload(ev) {
  ev.preventDefault();
  const fileEl = document.getElementById('f');
  const typed = document.getElementById('fn').value.trim();
  const name = typed || (fileEl.files && fileEl.files[0] ? fileEl.files[0].name : '');
  const out = document.getElementById('upOut');
  if (!name) { out.innerHTML = '<div class="msg err">اكتب اسم ملف أو اختر ملف.</div>'; return; }
  const ext = (name.split('.').pop() || '').toLowerCase();
  const dangerous = ['php', 'phtml', 'php5', 'jsp', 'asp', 'aspx', 'sh', 'cgi'].includes(ext);
  /* الثغرة المقصودة: مفيش فلترة امتداد، والاسم بيرجع في الصفحة من غير تعقيم */
  out.innerHTML = '<div class="msg ok">تم استلام <b>' + name + '</b> وحفظه في <code>/uploads/' + name + '</code></div>' +
    (dangerous ? '<div class="msg err">السيرفر الوهمي قبل ملف قابل للتنفيذ (.' + esc(ext) + ') من غير أي رفض. في سيرفر حقيقي ده معناه تنفيذ كود.</div>' : '<p>الامتداد .' + esc(ext) + ' اتقبل عادي.</p>');
  if (dangerous) markSolved('upload');
}

/* ---------- router ---------- */
function render() {
  const { path, params } = qs();
  const app = document.getElementById('app');
  let html;
  switch (path) {
    case '/': html = viewHome(); break;
    case '/challenges': html = viewChallenges(); break;
    case '/login': html = viewLogin(); break;
    case '/search': html = viewSearch(); break;
    case '/guestbook': html = viewGuestbook(); break;
    case '/invoices': html = viewInvoices(); break;
    case '/invoice': html = viewInvoice(params.get('id')); break;
    case '/upload': html = viewUpload(); break;
    default: html = '<h1>مش موجودة</h1><p><a href="#/">الرئيسية</a></p>';
  }
  app.innerHTML = html;

  const lf = document.getElementById('loginForm'); if (lf) lf.addEventListener('submit', doLogin);
  const sf = document.getElementById('searchForm'); if (sf) sf.addEventListener('submit', doSearch);
  const gf = document.getElementById('gbForm'); if (gf) gf.addEventListener('submit', doGuestbook);
  const uf = document.getElementById('upForm'); if (uf) uf.addEventListener('submit', doUpload);
  window.scrollTo(0, 0);
}

document.addEventListener('DOMContentLoaded', () => {
  const rb = document.getElementById('resetBtn');
  if (rb) rb.addEventListener('click', () => {
    localStorage.removeItem(KEY); localStorage.removeItem(GBKEY); localStorage.removeItem(SESS);
    showToast('اتمسح كل التقدم.');
    render();
  });
  render();
});
window.addEventListener('hashchange', render);
