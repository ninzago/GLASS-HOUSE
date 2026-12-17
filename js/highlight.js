(() => {
  const root = document.querySelector('[data-highlight]');
  if (!root) return;
  const pool = root.querySelector('[data-highlight-pool]');
  const strip = root.querySelector('[data-highlight-strip]');
  const makeBtn = root.querySelector('[data-highlight-make]');
  const status = root.querySelector('[data-highlight-status]');

  const EVENTS = [
    { id:'theft', label:'кража со склада' }, { id:'hide', label:'предмет под халатом' },
    { id:'patrol', label:'патруль у терминала' }, { id:'paint', label:'закрашенная стена' },
    { id:'search', label:'обыск' }, { id:'interrog', label:'допрос' },
    { id:'escape', label:'проход открыт' }, { id:'talk', label:'разговор в микрофон' },
  ];
  const selected = new Set();
  let dragSrc = null;

  function buildPool() {
    pool.innerHTML = '';
    EVENTS.forEach(ev => {
      const b = document.createElement('button');
      b.className = 'hl-event'; b.type = 'button'; b.textContent = ev.label; b.dataset.id = ev.id;
      b.addEventListener('click', () => toggle(ev));
      // Анимация при нажатии
      b.addEventListener('mousedown', () => { b.style.transform = 'scale(0.95)'; });
      b.addEventListener('mouseup', () => { b.style.transform = ''; });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
      pool.appendChild(b);
    });
  }

  function toggle(ev) {
    if (selected.has(ev.id)) selected.delete(ev.id);
    else selected.add(ev.id);
    const btn = pool.querySelector(`[data-id="${ev.id}"]`);
    btn.dataset.selected = selected.has(ev.id) ? 'true' : 'false';
  }

  function make() {
    strip.innerHTML = '';
    if (selected.size === 0) { status.textContent = 'Выбери хотя бы одно событие.'; return; }
    const order = EVENTS.filter(e => selected.has(e.id));
    order.forEach((ev, i) => {
      const frame = document.createElement('div');
      frame.className = 'hl-frame'; frame.draggable = true;
      frame.innerHTML = `<span>#${i + 1}<br>${ev.label}</span>`;
      
      // Drag-and-drop логика
      frame.addEventListener('dragstart', (e) => { dragSrc = frame; e.dataTransfer.effectAllowed = 'move'; });
      frame.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
      frame.addEventListener('drop', (e) => {
        e.preventDefault();
        if (dragSrc !== frame) {
          const nodes = Array.from(strip.children);
          const srcIdx = nodes.indexOf(dragSrc);
          const dstIdx = nodes.indexOf(frame);
          if (srcIdx < dstIdx) frame.parentNode.insertBefore(dragSrc, frame.nextSibling);
          else frame.parentNode.insertBefore(dragSrc, frame);
        }
      });
      
      strip.appendChild(frame);
    });
    // Анимация плёнки
    strip.classList.remove('film-strip-anim');
    void strip.offsetWidth; // Reflow
    strip.classList.add('film-strip-anim');
    status.textContent = `Раскадровка: ${order.length} кадров.`;
  }

  makeBtn.addEventListener('click', make);
  buildPool();
})();