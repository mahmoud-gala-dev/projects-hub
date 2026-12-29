/* مركز المشاريع — عرض ثابت بيقرأ المواضيع من GitHub Issues مباشرة (ريبو عام، بدون توكن) */
const REPO = 'mahmoud-gala-dev/projects-hub';
const state = { issues: [], issuesError: null, issuesLoaded: false, filter: 'all' };

const STATUS = {
  live:   { cls: 'b-live', txt: 'شغال وحي' },
  work:   { cls: 'b-work', txt: 'شغال عليه' },
  wait:   { cls: 'b-wait', txt: 'مستني حاجة' },
  stop:   { cls: 'b-stop', txt: 'متوقف' },
  unk:    { cls: 'b-unk', txt: 'غير متحقق' }
};

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function ring(score, small) {
  const size = small ? 44 : 54, r = small ? 18 : 22, c = 2 * Math.PI * r;
  if (score == null) {
    return `<div class="ring${small ? ' small' : ''}"><svg width="${size}" height="${size}">
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#2a3341" stroke-width="5" stroke-dasharray="3 5"/>
    </svg><span class="val" style="color:#8b94a3">؟</span></div>`;
  }
  const dash = c * score / 100;
  const col = score >= 80 ? '#2fbf71' : score >= 50 ? '#f0b429' : '#f0555b';
  return `<div class="ring${small ? ' small' : ''}"><svg width="${size}" height="${size}">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#2a3341" stroke-width="5"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="5"
      stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}"/>
  </svg><span class="val" style="color:${col}">${score}%</span></div>`;
}

function badge(status) {
  const s = STATUS[status] || STATUS.unk;
  return `<span class="badge ${s.cls}">${s.txt}</span>`;
}

function projectIssues(id) {
  return state.issues.filter(i => (i.labels || []).some(l => l === 'project:' + id));
}

async function loadIssues() {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/issues?state=all&per_page=100&sort=updated`,
      { headers: { 'Accept': 'application/vnd.github+json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const all = await res.json();
    state.issues = all.filter(i => !i.pull_request).map(i => {
      i.labels = (i.labels || []).map(l => typeof l === 'string' ? l : (l && l.name) || '');
      return i;
    });
  } catch (e) {
    state.issuesError = e.message;
  }
  state.issuesLoaded = true;
}

/* ---------- home ---------- */
function home() {
  const P = DATA.projects;
  const open = state.issues.filter(i => i.state === 'open').length;
  const waiting = P.filter(p => p.status === 'wait').length;
  const live = P.filter(p => p.status === 'live').length;

  const filters = [['all','الكل'],['live','شغال وحي'],['work','شغال عليه'],['wait','مستني حاجة'],['stop','متوقف']];
  const shown = state.filter === 'all' ? P : P.filter(p => p.status === state.filter);

  return `
  <h1>مركز المشاريع</h1>
  <p class="lead">كل مشروع اشتغلت عليه في مكان واحد: تقرير مختصر، المميزات، العيوب اللي اتصلحت واللي لسه، تقارير QA، المهام اللي اتنفذت، والمعلّق. والأرقام كلها بأساسها مكتوب جنبها.</p>

  <div class="note">
    <b>إزاي نتناقش:</b> كل موضوع معلّق أو مهمة معلّقة لها <b>Issue</b> في ريبو المشروع على GitHub — تفتحه، ترد بكلامك، وأنا أقرأه وأنفّذ أو أرد عليك. الصفحة دي بتقرا المواضيع من GitHub لحظيًا، فحالة كل موضوع (مفتوح/مقفول) بتظهر هنا أول ما تتغير.
  </div>

  <div class="stats">
    <div class="stat"><b>${P.length}</b><span>مشروع</span></div>
    <div class="stat"><b>${live}</b><span>شغال وحي</span></div>
    <div class="stat"><b>${waiting}</b><span>مستني حاجة</span></div>
    <div class="stat"><b>${state.issuesLoaded ? open : '—'}</b><span>موضوع مفتوح</span></div>
    <div class="stat"><b>${DATA.dateLabel}</b><span>آخر تحديث</span></div>
  </div>

  <div class="filters">
    ${filters.map(([k, t]) => `<button class="chip-btn ${state.filter === k ? 'on' : ''}" data-filter="${k}">${t}</button>`).join('')}
  </div>

  <div class="grid">
    ${shown.map(p => {
      const iss = projectIssues(p.id).filter(i => i.state === 'open').length;
      return `<a class="card" href="#/p/${p.id}">
        <div class="row">
          <div>
            <h3>${esc(p.name)}</h3>
            <p class="tag">${esc(p.tagline)}</p>
          </div>
          ${ring(p.readiness ? p.readiness.score : null, true)}
        </div>
        <div class="meta">
          ${badge(p.status)}
          <span>آخر تحديث: ${esc(p.lastUpdate)}</span>
          ${iss ? `<span>· ${iss} موضوع مفتوح</span>` : ''}
        </div>
      </a>`;
    }).join('')}
  </div>

  ${state.issuesError ? `<p class="err">تعذّر تحميل المواضيع من GitHub (${esc(state.issuesError)}). الصفحات باقي شغالة، بس حالة المواضيع مش ظاهرة.</p>` : ''}

  <div class="panel" style="margin-top:22px">
    <h2>إزاي بيحسب نسبة الجاهزية</h2>
    <p class="muted" style="margin:0 0 10px">النسبة مش رأي. هي 4 فحوص، كل واحدة بتتحسب من دليل:</p>
    <ul class="list">
      <li><b>الكود موجود</b> — ريبو معروف واتفتح.</li>
      <li><b>نسخة حية</b> — لينك اتفتح فعلًا وردّ بمحتوى (تاريخ الفحص مكتوب في صفحة المشروع).</li>
      <li><b>اختبارات أو فحص آلي</b> — عدد الاختبارات أو الفحص المذكور.</li>
      <li><b>مفيش عيب حاجز مفتوح</b> — من تقرير QA أو المراجعة.</li>
    </ul>
    <p class="muted" style="margin:10px 0 0">النسبة = عدد الفحوص الناجحة ÷ عدد الفحوص اللي قدرت أتأكد منها. الفحص اللي مش معايا دليله بيتكتب «غير متحقق» وبيتشال من الحساب — مش بيتحسب لا نجاح ولا فشل. لو أقل من 3 فحوص متحققة، النسبة بتتكتب «؟».</p>
  </div>`;
}

/* ---------- project page ---------- */
function project(id) {
  const p = DATA.projects.find(x => x.id === id);
  if (!p) return `<p class="err">مفيش مشروع بالاسم ده.</p><p><a href="#/">رجوع للرئيسية</a></p>`;
  const iss = projectIssues(p.id);
  const openIss = iss.filter(i => i.state === 'open');
  const closedIss = iss.filter(i => i.state === 'closed');

  const issueBlock = i => `<div class="issue">
    <div class="t">
      <b>${esc(i.title)}</b>
      <span class="pill ${i.state}">${i.state === 'open' ? 'مفتوح' : 'مقفول'}</span>
    </div>
    <div class="b">${esc((i.body || '').replace(/\r/g, '').replace(/\*\*/g, '').replace(/^---$/gm, '').slice(0, 700))}${(i.body || '').length > 700 ? '…' : ''}</div>
    <div class="acts"><a href="${esc(i.html_url)}" target="_blank" rel="noopener">رد على الموضوع ↗</a>
    <span class="muted">#${i.number} · ${esc((i.updated_at || '').slice(0, 10))}</span></div>
  </div>`;

  const checks = (p.checks || []).map(c => {
    const ic = c.ok === true ? '<span class="ic ic-ok">✔</span>' : c.ok === false ? '<span class="ic ic-no">✘</span>' : '<span class="ic ic-unk">؟</span>';
    return `<li>${ic}<div>${esc(c.label)}<span class="ev">${esc(c.evidence)}</span></div></li>`;
  }).join('');

  return `
  <a class="back" href="#/">← كل المشاريع</a>
  <div class="row" style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap">
    <div>
      <h1 style="margin:0 0 4px">${esc(p.name)}</h1>
      <p class="lead" style="margin:0">${esc(p.tagline)}</p>
    </div>
    <div style="display:flex;align-items:center;gap:12px">
      ${badge(p.status)}
      ${ring(p.readiness ? p.readiness.score : null)}
    </div>
  </div>

  <div class="split" style="margin-top:18px">
    <div>
      <div class="panel">
        <h2>نظرة عامة</h2>
        ${(p.overview || []).map(t => `<p style="margin:0 0 10px">${esc(t)}</p>`).join('')}
        ${p.statusNote ? `<p class="muted" style="margin:0">${esc(p.statusNote)}</p>` : ''}
      </div>

      <div class="panel">
        <h2>المميزات</h2>
        <ul class="list">${(p.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      </div>

      <div class="panel">
        <h2>العيوب والإصلاحات</h2>
        ${(p.defects && p.defects.length) ? `<table><thead><tr><th>البند</th><th>الخطورة</th><th>الحالة</th></tr></thead><tbody>
          ${p.defects.map(d => `<tr>
            <td>${d.id ? `<b>${esc(d.id)}</b> — ` : ''}${esc(d.title)}${d.note ? `<div class="muted" style="font-size:12.5px">${esc(d.note)}</div>` : ''}</td>
            <td>${d.sev ? `<span class="sev s-${d.sev}">${d.sev === 'high' ? 'عالية' : d.sev === 'med' ? 'متوسطة' : 'منخفضة'}</span>` : '—'}</td>
            <td>${d.fixed ? '<span class="sev s-fix">اتصلح</span>' : 'مفتوح'}</td>
          </tr>`).join('')}
        </tbody></table>` : '<p class="muted" style="margin:0">مفيش تقرير عيوب موثّق لسه.</p>'}
      </div>

      <div class="panel">
        <h2>تقارير QA</h2>
        ${(p.qa && p.qa.length) ? `<table><thead><tr><th>التقرير</th><th>التاريخ</th><th>النتيجة</th></tr></thead><tbody>
          ${p.qa.map(q => `<tr><td>${q.link ? `<a href="${esc(q.link)}" target="_blank" rel="noopener">${esc(q.name)}</a>` : esc(q.name)}</td><td>${esc(q.date || '')}</td><td>${esc(q.result || '')}</td></tr>`).join('')}
        </tbody></table>` : '<p class="muted" style="margin:0">مفيش تقرير QA مخصوص للمشروع.</p>'}
      </div>

      <div class="panel">
        <h2>المهام اللي اتنفذت</h2>
        ${(p.done && p.done.length) ? `<ul class="list">${p.done.map(d => `<li><b>${esc(d.date)}</b> — ${esc(d.title)}</li>`).join('')}</ul>` : '<p class="muted" style="margin:0">مفيش سجل مهام موثّق.</p>'}
      </div>

      <div class="panel">
        <h2>المعلّق</h2>
        ${(p.pending && p.pending.length) ? p.pending.map(x => `<div class="issue pend" style="background:transparent">
          <b>${esc(x.title)}</b>
          <div class="b" style="margin:6px 0 0">
            <div><span class="muted">ليه مفتوح:</span> ${esc(x.why)}</div>
            <div><span class="muted">محتاج منك:</span> ${esc(x.need)}</div>
            <div><span class="muted">رأيي:</span> ${esc(x.recommend)}</div>
          </div>
        </div>`).join('') : '<p class="muted" style="margin:0">مفيش حاجة معلّقة.</p>'}
      </div>
    </div>

    <aside>
      <div class="panel">
        <h2>أساس نسبة الجاهزية</h2>
        <ul class="check">${checks}</ul>
        <p class="muted" style="margin:10px 0 0;font-size:12.5px">${esc(p.readiness ? p.readiness.basis : 'النسبة مش محسوبة — أقل من 3 فحوص متحققة.')}</p>
      </div>

      <div class="panel">
        <h2>الروابط</h2>
        <div class="links">
          ${p.repo ? `<a href="${esc(p.repo)}" target="_blank" rel="noopener">الريبو ↗</a>` : ''}
          ${p.live ? `<a href="${esc(p.live)}" target="_blank" rel="noopener">النسخة الحية ↗</a>` : ''}
          ${(p.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}
        </div>
      </div>

      <div class="panel">
        <h2>المواضيع (${openIss.length} مفتوح${closedIss.length ? ` · ${closedIss.length} مقفول` : ''})</h2>
        ${state.issuesLoaded ? (openIss.length ? openIss.map(issueBlock).join('') : '<p class="muted" style="margin:0 0 10px">مفيش موضوع مفتوح للمشروع ده.</p>') : '<p class="muted">بيحمّل المواضيع…</p>'}
        ${state.issuesError ? `<p class="err" style="font-size:13px">تعذّر تحميل المواضيع (${esc(state.issuesError)}).</p>` : ''}
        ${closedIss.length ? `<details><summary>المواضيع المقفولة (${closedIss.length})</summary>${closedIss.map(issueBlock).join('')}</details>` : ''}
        <p style="margin:12px 0 0"><a href="https://github.com/${REPO}/issues/new?labels=${encodeURIComponent('project:' + p.id)}&title=${encodeURIComponent('[' + p.name + '] ')}" target="_blank" rel="noopener">افتح موضوع جديد للمشروع ده ↗</a></p>
      </div>

      <div class="panel">
        <h2>المصادر</h2>
        <ul class="list" style="font-size:13px;color:var(--ink2)">${(p.sources || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      </div>
    </aside>
  </div>`;
}

/* ---------- topics page ---------- */
function topics() {
  const byProj = {};
  state.issues.filter(i => i.state === 'open').forEach(i => {
    const lab = (i.labels || []).find(l => l.indexOf('project:') === 0) || 'project:other';
    (byProj[lab] = byProj[lab] || []).push(i);
  });
  if (!state.issuesLoaded) return '<h1>المواضيع المفتوحة</h1><p class="muted">بيحمّل…</p>';
  if (state.issuesError) return `<h1>المواضيع المفتوحة</h1><p class="err">تعذّر تحميل المواضيع من GitHub (${esc(state.issuesError)}).</p>`;
  const keys = Object.keys(byProj);
  if (!keys.length) return '<h1>المواضيع المفتوحة</h1><p class="muted">مفيش مواضيع مفتوحة دلوقتي.</p>';

  return `<h1>المواضيع المفتوحة</h1>
  <p class="lead">كل موضوع هنا Issue على GitHub — اضغط «رد على الموضوع» واكتب ردك، وأنا هقرأه وأنفّذ.</p>
  ${keys.map(k => {
    const id = k.replace('project:', '');
    const p = DATA.projects.find(x => x.id === id);
    return `<div class="panel">
      <h2><a href="#/p/${id}">${esc(p ? p.name : id)}</a> <span class="muted" style="font-size:13px">(${byProj[k].length})</span></h2>
      ${byProj[k].map(i => `<div class="issue">
        <div class="t"><b>${esc(i.title)}</b><span class="pill open">مفتوح</span></div>
        <div class="b">${esc((i.body || '').replace(/\*\*/g, '').slice(0, 400))}${(i.body || '').length > 400 ? '…' : ''}</div>
        <div class="acts"><a href="${esc(i.html_url)}" target="_blank" rel="noopener">رد على الموضوع ↗</a><span class="muted">#${i.number}</span></div>
      </div>`).join('')}
    </div>`;
  }).join('')}`;
}

/* ---------- router ---------- */
function render() {
  const h = location.hash.replace(/^#/, '') || '/';
  const app = document.getElementById('app');
  if (h.indexOf('/p/') === 0) app.innerHTML = project(h.slice(3));
  else if (h === '/topics') app.innerHTML = topics();
  else app.innerHTML = home();

  app.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => {
    state.filter = b.getAttribute('data-filter'); render();
  }));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

document.getElementById('stamp').textContent = `آخر تحديث للمحتوى: ${DATA.dateLabel} — المواضيع بتتحدّث لحظيًا من GitHub.`;
window.addEventListener('hashchange', render);
loadIssues().then(render);
render();
