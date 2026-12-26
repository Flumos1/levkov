// Поведение страниц: темы, меню, поиск услуг, пылинки в луче света, показательные форма и календарь.
{
  const $ = i => document.getElementById(i), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* хранение недоступно */ } } };
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  const look = v => { root.dataset.look = v; $$('[data-look-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lookSet === v)); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-look-set]');
    if (b) { look(b.dataset.lookSet); store.set('levkov-look', b.dataset.lookSet); }
    const l = e.target.closest('[data-lang-set]');
    if (l) store.set('levkov-lang', l.dataset.langSet);
    if (e.target.closest('#halt')) motion(!root.classList.contains('still'), true);
    const k = e.target.closest('[data-case]');
    if (k) { $$('[data-case]').forEach(x => x.setAttribute('aria-pressed', x === k)); $$('.cases [data-law]').forEach(x => { x.hidden = !!k.dataset.case && x.dataset.law !== k.dataset.case; }); }
    if (e.target.closest('#burger')) { const o = $('panel').classList.toggle('open'); $('burger').setAttribute('aria-expanded', o); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('panel')?.classList.contains('open')) { $('panel').classList.remove('open'); $('burger').setAttribute('aria-expanded', false); $('burger').focus(); } });

  // Остановка движения: кнопка на странице или настройка «меньше движения» в системе
  const motion = (off, save) => {
    root.classList.toggle('still', off); if (save) store.set('levkov-still', off ? '1' : '');
    const b = $('halt'); if (b) { b.textContent = off ? b.dataset.on : b.dataset.off; b.hidden = calm.matches; }
    $$('video').forEach(v => { v.muted = true; if (off || calm.matches) v.pause(); else v.play().catch(() => {}); });
  };
  // Первый экран чуть сдвигается вслед за курсором
  addEventListener('pointermove', e => {
    const s = document.querySelector('.scene'); if (!s || e.pointerType !== 'mouse' || calm.matches || root.classList.contains('still') || scrollY > innerHeight) return;
    s.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); s.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
  }, { passive: true });

  let frame = 0;
  function dust() {
    cancelAnimationFrame(frame);
    const c = $('dust'); if (!c || calm.matches) return;
    const x = c.getContext('2d'), P = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 2, v: .00012 + Math.random() * .0003, p: Math.random() * 6.3 }));
    let last = 0;
    const tick = now => {
      if (!c.isConnected) return;
      frame = requestAnimationFrame(tick);
      if (now - last < 33 || document.hidden || !c.offsetParent || root.classList.contains('still')) return; last = now;
      const w = c.clientWidth, h = c.clientHeight; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      x.clearRect(0, 0, w, h); x.fillStyle = root.dataset.look === 'dark' ? '#ffd766' : '#ffb800';
      for (const d of P) {
        d.y -= d.v; if (d.y < 0) { d.y = 1; d.x = Math.random(); }
        x.globalAlpha = (.35 + .35 * Math.sin(now / 1400 + d.p)) * Math.sin(Math.PI * d.y);
        x.beginPath(); x.arc(w * (.5 + d.x * .42 + .01 * Math.sin(now / 2600 + d.p)), h * (.15 + d.y * .8), d.r, 0, 6.3); x.fill();
      }
    };
    frame = requestAnimationFrame(tick);
  }

  function services() {
    const f = $('find'); if (!f) return;
    f.addEventListener('input', () => {
      const q = f.value.trim().toLowerCase(); let any = false;
      $$('[data-group]').forEach(g => { let on = false; $$('[data-find]', g).forEach(li => { const m = li.dataset.find.includes(q); li.hidden = !m; on ||= m; }); g.hidden = !on; any ||= on; });
      $('none').hidden = any;
    });
  }

  function form() {
    const f = $('req'); if (!f) return;
    let files = []; const list = $('flist');
    const draw = msg => {
      list.replaceChildren(...files.map((x, i) => { const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button'); s.textContent = x.name; b.type = 'button'; b.textContent = list.dataset.remove; b.setAttribute('aria-label', list.dataset.remove + ': ' + x.name); b.onclick = () => { files.splice(i, 1); draw(); $('f-files').focus(); }; li.append(s, b); return li; }));
      if (msg) { const li = document.createElement('li'); li.className = 'err'; li.textContent = msg; list.append(li); }
    };
    $('f-files').addEventListener('change', e => { const all = [...e.target.files], bad = all.filter(x => x.size > 10485760); files.push(...all.filter(x => x.size <= 10485760)); e.target.value = ''; draw(bad.map(x => `${x.name} ${list.dataset.big}`).join(', ')); });
    const check = el => {
      const ok = el.type === 'checkbox' ? el.checked : !!el.value.trim(), id = el.id + '-e'; $(id)?.remove();
      if (ok) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
      else { el.setAttribute('aria-invalid', true); el.setAttribute('aria-describedby', id); const s = document.createElement('span'); s.id = id; s.className = 'err'; s.textContent = f.querySelector('[data-need]').dataset.need; el.closest('label').append(s); }
      return ok;
    };
    f.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid')) check(e.target); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const bad = $$('[required]', f).filter(x => !check(x)); if (bad.length) { bad[0].focus(); return; }
      const v = [$('f-name').value, $('f-contact').value, f.querySelector('[name=way]:checked').value, $('f-topic').selectedOptions[0].text, $('f-text').value, files.map(x => x.name).join('\n') || '–'];
      $('sentl').replaceChildren(...$('sentl').dataset.l.split('|').map((k, i) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v[i]; d.append(a, b); return d; }));
      f.hidden = true; $('sent').hidden = false; $('sent').focus(); $('sent').scrollIntoView({ block: 'center' });
    });
    $('again').addEventListener('click', () => { $('sent').hidden = true; f.hidden = false; $('f-name').focus(); });
  }

  function calendar() {
    const c = $('cal'); if (!c) return;
    const now = new Date(), loc = c.dataset.locale, today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let shift = 0, day = null;
    const time = () => document.querySelector('[name=time]:checked'), ready = () => { $('book').disabled = !(day && time()); $('booked').hidden = true; };
    const draw = focus => {
      const m = new Date(now.getFullYear(), now.getMonth() + shift, 1), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), pad = (m.getDay() + 6) % 7;
      let h = `<div class="calh"><button type="button" id="cp" aria-label="${c.dataset.prev}"${shift ? '' : ' disabled'}>←</button><h2 aria-live="polite">${new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }).format(m)}</h2><button type="button" id="cn" aria-label="${c.dataset.next}"${shift > 4 ? ' disabled' : ''}>→</button></div><div class="grid">`;
      for (let i = 0; i < 7; i++) h += `<span>${new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(new Date(2024, 0, 1 + i))}</span>`;
      h += '<i></i>'.repeat(pad);
      for (let i = 1; i <= n; i++) { const d = new Date(m.getFullYear(), m.getMonth(), i), off = d <= today || d.getDay() % 6 === 0; h += `<button type="button" data-d="${i}"${off ? ' disabled' : ''} aria-pressed="${+d === +day}" aria-label="${new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', weekday: 'long' }).format(d)}">${i}</button>`; }
      c.innerHTML = h + '</div>'; if (focus) (c.querySelector(focus + ':enabled') || c.querySelector('.calh button:enabled')).focus();
    };
    c.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'cp') { shift--; draw('#cp'); } else if (b.id === 'cn') { shift++; draw('#cn'); }
      else { day = new Date(now.getFullYear(), now.getMonth() + shift, +b.dataset.d); draw(`[data-d="${b.dataset.d}"]`); $('pick').hidden = true; $('times').hidden = false; ready(); }
    });
    $('times').addEventListener('change', ready);
    $('book').addEventListener('click', () => { const s = $('booked'); s.querySelector('h2').textContent = `${s.dataset.t}: ${new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', weekday: 'short' }).format(day)}, ${time().value}`; s.hidden = false; s.focus(); });
    draw();
  }

  window.levkovInit = () => { look(root.dataset.look); motion(store.get('levkov-still') === '1'); dust(); services(); form(); calendar(); };
  if (document.querySelector('main')) window.levkovInit();
}
