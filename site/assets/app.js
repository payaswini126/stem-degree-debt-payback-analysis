// Payback Radar dashboard: radar hero, field league, spread, gauges, tables, rupee calculator.
(async function () {
  const reduce = window.__reduce;
  const [S, P] = await Promise.all([fetch('/data/summary.json').then((r) => r.json()), fetch('/data/programs.json').then((r) => r.json())]);
  const COL = { 'Computer Science & IT': '#DFFF3A', 'Engineering': '#F9D65C', 'Engineering Technology': '#BDEFD5', 'Math & Statistics': '#6FA8F5', 'Data Science & Analytics': '#F26B5B', 'Physical Sciences': '#F7A8D8', 'Biological Sciences': '#A99BF0' };
  const usd = (v) => '$' + Math.round(v).toLocaleString('en-US');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- radar hero ---------- */
  const cv = document.getElementById('radar'), ctx = cv.getContext('2d');
  const fams = P.families;
  const blips = P.rows.filter((r) => r[4] === 1).map((r, i) => {
    const fi = r[3], dy = r[6] / r[7];
    const sector = (Math.PI * 2) / fams.length, h = ((i * 2654435761) >>> 0) / 4294967296;
    return { school: r[0], field: P.fields[r[2]], fam: fams[fi], dy, debt: r[6], earn: r[7], a: fi * sector + (0.12 + h * 0.76) * sector, r: Math.min(1, Math.sqrt(dy / 2)), glow: 0 };
  });
  let W, H, cx, cy, R, sweep = 0, mx = -1, my = -1, drag = null, hover = null, spin = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); cx = W / 2; cy = H / 2 + 10; R = Math.min(W, H) * (W < 700 ? .46 : .44); };
  size(); addEventListener('resize', size);
  cv.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; if (drag !== null) { spin += (mx - drag) * .004; drag = mx; } });
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX - cv.getBoundingClientRect().left; });
  addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('pointerleave', () => { mx = my = -1; hover = null; });
  const hud = document.getElementById('hud-read');
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const scrollK = Math.min(1, scrollY / (H || 1));
    ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = 1 - scrollK * .6;
    // rings
    [[.25, '0.25 yr'], [.5, '0.5'], [1, '1.0'], [2, '2.0 yrs of pay']].forEach(([v, l]) => {
      const rr = Math.sqrt(v / 2) * R; ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(21,19,31,.16)'; ctx.lineWidth = 1.5; ctx.setLineDash(v === 2 ? [] : [4, 6]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(21,19,31,.55)'; ctx.font = '11px JetBrains Mono, monospace'; ctx.fillText(l, 6, -rr - 5);
    });
    // sector spokes
    fams.forEach((f, i) => { const a = i * Math.PI * 2 / fams.length + spin; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.strokeStyle = 'rgba(21,19,31,.08)'; ctx.stroke(); });
    // sweep (follows cursor angle a little)
    const target = mx >= 0 ? Math.atan2(my - cy, mx - cx) : null;
    sweep += reduce ? 0 : .012; if (target !== null && !reduce) sweep += Math.sin(target - sweep) * .04;
    const g = ctx.createConicGradient ? ctx.createConicGradient(sweep - .9, 0, 0) : null;
    if (g) { g.addColorStop(0, 'rgba(223,255,58,0)'); g.addColorStop(.143, 'rgba(223,255,58,.55)'); g.addColorStop(.1431, 'rgba(223,255,58,0)'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, sweep - .9, sweep); ctx.fillStyle = g; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(sweep) * R, Math.sin(sweep) * R); ctx.strokeStyle = '#15131F'; ctx.lineWidth = 2; ctx.stroke();
    // blips
    hover = null; let best = 14;
    for (const b of blips) {
      const a = b.a + spin, x = Math.cos(a) * b.r * R, y = Math.sin(a) * b.r * R;
      const da = ((sweep - a) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2); if (da < .08) b.glow = 1; b.glow *= .975;
      const d = mx >= 0 ? Math.hypot(x + cx - mx, y + cy - my) : 99; if (d < best) { best = d; hover = b; }
      const s = 3.2 + b.glow * 3 + (d < 60 ? (60 - d) / 14 : 0);
      ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fillStyle = COL[b.fam] || '#999'; ctx.globalAlpha = (1 - scrollK * .6) * (.55 + b.glow * .45); ctx.fill();
      ctx.globalAlpha = (1 - scrollK * .6) * .9; ctx.lineWidth = 1; ctx.strokeStyle = '#15131F'; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (hover) { const a = hover.a + spin, x = Math.cos(a) * hover.r * R, y = Math.sin(a) * hover.r * R; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.strokeStyle = '#F26B5B'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
    if (hud) hud.innerHTML = hover ? `Blip: <b>${esc(hover.school.slice(0, 34))}</b><br>${esc(hover.field.slice(0, 34))} · ${hover.dy.toFixed(2)} yrs of pay` : 'Blip: <b>hover the radar</b><br>587 STEM master\'s programmes';
    if (!reduce) requestAnimationFrame(draw);
  }
  draw();

  /* ---------- field league with pill toggle ---------- */
  const league = document.getElementById('league'), tg = document.querySelector('.toggle'), ind = tg.querySelector('.ind');
  function renderLeague(cred) {
    const rows = S.q02_family_league.filter((r) => r.credential === cred).sort((a, b) => a.median_debt_years - b.median_debt_years);
    const max = Math.max(...rows.map((r) => r.median_debt_years));
    league.innerHTML = rows.map((r) => {
      const cmp = r.family.includes('comparison'); const c = cmp ? '#A99BF0' : (COL[r.family] || '#DFFF3A');
      return `<div class="bar"><div class="name">${esc(r.family.replace(' (comparison)', ''))}<small>${cmp ? 'non-STEM · ' : ''}${r.programs} programmes · pass 8%: ${Math.round(r.pass8_rate * 100)}%</small></div><div class="track" role="img" aria-label="${esc(r.family)}: ${r.median_debt_years.toFixed(2)} years of first-year pay"><div class="fill" style="width:${(r.median_debt_years / max * 100).toFixed(1)}%;background:${c}"></div></div><div class="val">${r.median_debt_years.toFixed(2)}y</div></div>`;
    }).join('');
    const bars = league.querySelectorAll('.bar'); requestAnimationFrame(() => __onView(bars));
  }
  function setTab(btn) {
    tg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b === btn));
    ind.style.width = btn.offsetWidth + 'px'; ind.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
    league.setAttribute('aria-labelledby', btn.id);
    __swap(() => renderLeague(btn.dataset.cred));
  }
  tg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setTab(b)));
  setTab(document.getElementById('t-ma'));

  /* ---------- within-field spread ---------- */
  const sp = S.q04_within_field_spread.slice().sort((a, b) => b.p90_p10_ratio - a.p90_p10_ratio);
  const smax = 2;
  const pct = (v) => Math.min(100, v / smax * 100).toFixed(1) + '%';
  document.getElementById('dumb').innerHTML = sp.map((r) => `<div class="drow"><div class="name"><strong>${esc(r.family)}</strong> · ${esc(r.credential)}<br><span class="mono" style="font-size:12px">${r.p10_debt_years.toFixed(2)} → ${r.p90_debt_years.toFixed(2)} yrs · ${r.p90_p10_ratio}x</span></div>
    <div class="dline" role="img" aria-label="${esc(r.family)} ${esc(r.credential)}: best 10% ${r.p10_debt_years}, median ${r.p50_debt_years}, worst 10% ${r.p90_debt_years} years of pay"><span class="rail" style="left:${pct(r.p10_debt_years)};width:calc(${pct(r.p90_debt_years)} - ${pct(r.p10_debt_years)})"></span><span class="dot" style="left:${pct(r.p10_debt_years)};background:#BDEFD5"></span><span class="dot" style="left:${pct(r.p50_debt_years)};background:#F9D65C"></span><span class="dot" style="left:${pct(r.p90_debt_years)};background:#F26B5B"></span></div></div>`).join('');
  __onView(document.querySelectorAll('.drow'));

  /* ---------- gauges ---------- */
  const order = ['Public', 'Private, nonprofit', 'Private, for-profit'], cls = ['c-mint', 'c-sun', 'c-dark', 'c-lilac', 'c-white', 'c-pink'];
  const gs = []; ["Master's", "Bachelor's"].forEach((cred) => order.forEach((c) => { const r = S.q05_control_pass_rate.find((x) => x.control === c && x.credential === cred); if (r) gs.push(r); }));
  document.getElementById('gauges').innerHTML = gs.map((r, i) => `<div class="card ${cls[i]} span4"><p class="lbl">${esc(r.credential)} · ${esc(r.control)}</p>
    <svg class="gauge" viewBox="0 0 200 120" role="img" aria-label="${Math.round(r.pass8_rate * 100)}% pass"><path class="g-bg" d="M10 110 A90 90 0 0 1 190 110" fill="none" stroke-width="18" stroke-linecap="round"/><path class="g-fg" d="M10 110 A90 90 0 0 1 190 110" fill="none" stroke="${i === 2 ? '#DFFF3A' : '#15131F'}" stroke-width="18" stroke-linecap="round" data-v="${r.pass8_rate}"/><text x="100" y="100" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="34" fill="currentColor">${Math.round(r.pass8_rate * 100)}%</text></svg>
    <p>${r.programs} programmes · median debt ${usd(r.median_debt)} · pay ${usd(r.median_earn1)}</p></div>`).join('');
  const gio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const p = e.target; p.style.strokeDashoffset = 283 * (1 - +p.dataset.v); gio.unobserve(p); } }), { threshold: .4 });
  document.querySelectorAll('.g-fg').forEach((p) => gio.observe(p));

  /* ---------- programme tables ---------- */
  const tb = document.getElementById('ptbody'), panel = document.getElementById('ptable');
  function renderTable(k) {
    tb.innerHTML = S[k].map((r) => { const dy = r.debt_years; const pass = (r.pay_share ?? (r.debt_mdn * S.pay_factor * 12 / r.earn1)) <= .08;
      return `<tr><td><strong>${esc(r.school)}</strong><br><span class="note" style="margin:0">${esc(r.control)}</span></td><td>${esc(r.field)}</td><td class="num">${Math.round(r.completers).toLocaleString('en-US')}</td><td class="num">${usd(r.debt_mdn)}</td><td class="num">${usd(r.earn1)}</td><td class="num"><span class="mini" style="width:${Math.min(80, dy * 30)}px;background:${pass ? '#BDEFD5' : '#F26B5B'}"></span>${dy.toFixed(2)} <span class="tag ${pass ? 'pass' : 'fail'}">${pass ? 'pass' : 'fail'}</span></td></tr>`; }).join('');
  }
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((x) => x.setAttribute('aria-selected', x === t)); panel.setAttribute('aria-labelledby', t.id);
    __swap(() => renderTable(t.dataset.k));
  }));
  renderTable('q10_biggest_cs_data_masters');

  /* ---------- rupee calculator ---------- */
  const fam = document.getElementById('c-fam'), cred = document.getElementById('c-cred');
  const stemFams = [...new Set(S.q02_family_league.filter((r) => !r.family.includes('comparison')).map((r) => r.family))];
  fam.innerHTML = stemFams.map((f) => `<option${f === 'Computer Science & IT' ? ' selected' : ''}>${esc(f)}</option>`).join('');
  const $ = (id) => document.getElementById(id);
  function calc() {
    const L = +$('c-loan').value * 1e5, rate = +$('c-rate').value, n = +$('c-ten').value * 12, i = rate / 1200;
    $('o-loan').textContent = `₹${$('c-loan').value} lakh`; $('o-rate').textContent = `${rate}%`; $('o-ten').textContent = `${$('c-ten').value} years`;
    let row = S.q02_family_league.find((r) => r.family === fam.value && r.credential === cred.value);
    if (!row) { cred.value = "Bachelor's"; row = S.q02_family_league.find((r) => r.family === fam.value && r.credential === cred.value); }
    const emi = L * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1);
    const monthly = row.median_earn1 * S.usd_inr / 12, share = emi / monthly;
    $('r-emi').textContent = '₹' + Math.round(emi).toLocaleString('en-IN');
    $('r-share').textContent = (share * 100).toFixed(1) + '%';
    $('r-meter').style.width = Math.min(100, share / .3 * 100).toFixed(1) + '%';
    const v = $('r-verdict'); v.className = 'verdict ' + (share <= .08 ? 'good' : share <= .15 ? 'ok' : 'bad');
    v.textContent = share <= .08 ? 'Comfortable: under 8%' : share <= .15 ? 'Tight: 8-15% of pay' : 'Risky: over 15% of pay';
    $('r-note').textContent = `Median first-year pay, ${row.family} ${row.credential.toLowerCase()}: ${usd(row.median_earn1)} ≈ ₹${Math.round(monthly).toLocaleString('en-IN')}/month gross. Meter full = 30% of pay.`;
  }
  ['c-loan', 'c-rate', 'c-ten', 'c-fam', 'c-cred'].forEach((id) => $(id).addEventListener('input', calc)); calc();
})();
