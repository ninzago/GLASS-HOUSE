(() => {
  const root = document.querySelector('[data-utility]');
  if (!root) return;
  const fill = root.querySelector('[data-utility-fill]');
  const valEl = root.querySelector('[data-utility-value]');
  const logEl = root.querySelector('[data-utility-log]');
  const acts = root.querySelectorAll('[data-utility-act]');
  const SHIFT_SECONDS = 600;
  let value = 100, tick = null, lastTick = 0;

  function setValue(v) {
    value = Math.max(0, Math.min(100, v));
    fill.style.width = value + '%';
    valEl.textContent = Math.round(value);
    fill.dataset.alert = value <= 15 ? 'danger' : value <= 40 ? 'warn' : '';
    
    if (value <= 15) { triggerAlert('Допрос.', 'bad'); root.style.boxShadow = '0 0 20px rgba(224,122,122,0.2)'; }
    else if (value <= 40) { triggerAlert('Обыск.', 'warn'); root.style.boxShadow = '0 0 20px rgba(224,192,122,0.2)'; }
    else { root.style.boxShadow = ''; }
  }

  let alerted = new Set();
  function triggerAlert(text, kind) {
    if (alerted.has(text)) return;
    alerted.add(text);
    log(text, kind);
    // Глитч на цифре
    valEl.classList.add('glitch-text');
    setTimeout(() => valEl.classList.remove('glitch-text'), 600);
  }

  function log(text, kind) {
    const s = document.createElement('span'); s.textContent = '> ' + text;
    if (kind) s.dataset.kind = kind;
    logEl.prepend(s);
    if (logEl.children.length > 6) logEl.lastChild.remove();
  }

  function startClock() {
    stopClock(); lastTick = performance.now(); tick = requestAnimationFrame(loop);
  }
  function stopClock() { if (tick) cancelAnimationFrame(tick); tick = null; }
  function loop(t) {
    const dt = (t - lastTick) / 1000; lastTick = t;
    setValue(value - (100 / SHIFT_SECONDS) * dt);
    tick = requestAnimationFrame(loop);
  }

  const ACTIONS = {
    take: () => { setValue(value + 8); log('Взял предмет (+8 полезности).', 'good'); },
    hide: () => { setValue(value - 4); log('Спрятал под халат (−4 полезности, +подозрение).', 'warn'); },
    talk: () => { setValue(value - 6); log('Сказал в микрофон (−6 полезности).', 'bad'); },
    reset: () => { alerted.clear(); logEl.innerHTML = ''; setValue(100); log('Новая смена.', 'good'); startClock(); }
  };

  acts.forEach(btn => btn.addEventListener('click', () => { const fn = ACTIONS[btn.dataset.utilityAct]; if (fn) fn(); }));
  setValue(100); startClock();
})();