(async function () {
  const P = await fetch('/data/programs.json').then((r) => r.json());
  const S = await fetch('/data/summary.json').then((r) => r.json());
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const usd = (v) => v == null ? '—' : '$' + Math.round(v).toLocaleString('en-US');
  const $ = (id) => document.getElementById(id);
  const rows = P.rows.map((r, i) => ({ i, school: r[0], ctrl: P.controls[r[1]], field: P.fields[r[2]], fam: P.families[r[3]], ma: r[4], grads: r[5], debt: r[6], earn1: r[7], earn4: r[8], dy: r[6] / r[7], pass: r[6] * S.pay_factor * 12 / r[7] <= .08 }));
  $('f-ctrl').innerHTML += P.controls.map((c) => `<option>${esc(c)}</option>`).join('');
  const on = new Set(P.families);
  $('chips').innerHTML = P.families.map((f) => `<button type="button" class="chip" aria-pressed="true" data-f="${esc(f)}">${esc(f)}</button>`).join('');
  $('chips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; const f = b.dataset.f; on.has(f) ? on.delete(f) : on.add(f); b.setAttribute('aria-pressed', on.has(f)); page = 0; render(); });
  let page = 0, list = [], sel = null; const PER = 25;
  function render() {
    const q = $('q').value.trim().toLowerCase(), cr = $('f-cred').value, ct = $('f-ctrl').value, so = $('f-sort').value;
    list = rows.filter((r) => on.has(r.fam) && (cr === '' || r.ma === +cr) && (!ct || r.ctrl === ct) && (!q || (r.school + ' ' + r.field).toLowerCase().includes(q)));
    const k = { dy: (a, b) => a.dy - b.dy, dyd: (a, b) => b.dy - a.dy, earn: (a, b) => b.earn1 - a.earn1, grads: (a, b) => (b.grads || 0) - (a.grads || 0) }[so];
    list.sort(k);
    const pages = Math.max(1, Math.ceil(list.length / PER)); page = Math.min(page, pages - 1);
    const passN = list.filter((r) => r.pass).length;
    $('count').textContent = `${list.length.toLocaleString('en-US')} programmes match · ${list.length ? Math.round(passN / list.length * 100) : 0}% pass the 8% payment test`;
    $('rows').innerHTML = list.slice(page * PER, page * PER + PER).map((r) => `<tr data-i="${r.i}" tabindex="0"><td><strong>${esc(r.school)}</strong><br><span class="note" style="margin:0">${esc(r.ctrl)} · ${r.ma ? "Master's" : "Bachelor's"}</span></td><td>${esc(r.field)}</td><td class="num">${r.grads ?? '—'}</td><td class="num">${usd(r.debt)}</td><td class="num">${usd(r.earn1)}</td><td class="num">${usd(r.earn4)}</td><td class="num"><span class="mini" style="width:${Math.min(70, r.dy * 30)}px;background:${r.pass ? '#BDEFD5' : '#F26B5B'}"></span>${r.dy.toFixed(2)} <span class="tag ${r.pass ? 'pass' : 'fail'}">${r.pass ? 'pass' : 'fail'}</span></td></tr>`).join('');
    $('page').textContent = `${page + 1} / ${pages}`; $('prev').disabled = page === 0; $('next').disabled = page >= pages - 1;
  }
  ['q', 'f-cred', 'f-ctrl', 'f-sort'].forEach((id) => $(id).addEventListener('input', () => { page = 0; render(); }));
  $('prev').addEventListener('click', () => { page--; render(); }); $('next').addEventListener('click', () => { page++; render(); });
  const pick = (tr) => { if (!tr) return; sel = rows[+tr.dataset.i]; calc(); (window.__lenis ? window.__lenis.scrollTo($('pick'), { offset: -80 }) : $('pick').scrollIntoView()); };
  $('rows').addEventListener('click', (e) => pick(e.target.closest('tr')));
  $('rows').addEventListener('keydown', (e) => { if (e.key === 'Enter') pick(e.target.closest('tr')); });
  function calc() {
    const L = +$('x-loan').value * 1e5, rate = +$('x-rate').value, i = rate / 1200, n = 120;
    $('xo-loan').textContent = `₹${$('x-loan').value} lakh`; $('xo-rate').textContent = `${rate}%`;
    const emi = L * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1);
    $('x-emi').textContent = '₹' + Math.round(emi).toLocaleString('en-IN');
    if (!sel) return;
    $('p-name').textContent = sel.school;
    $('p-meta').textContent = `${sel.field} · ${sel.ma ? "Master's" : "Bachelor's"} · ${sel.ctrl} · median debt ${usd(sel.debt)} · pay year 1 ${usd(sel.earn1)}`;
    const share = emi / (sel.earn1 * S.usd_inr / 12);
    $('x-share').textContent = (share * 100).toFixed(1) + '%';
    const v = $('x-verdict'); v.className = 'verdict ' + (share <= .08 ? 'good' : share <= .15 ? 'ok' : 'bad');
    v.textContent = share <= .08 ? 'Comfortable: under 8%' : share <= .15 ? 'Tight: 8-15% of pay' : 'Risky: over 15% of pay';
  }
  ['x-loan', 'x-rate'].forEach((id) => $(id).addEventListener('input', calc));
  render(); calc();
})();
