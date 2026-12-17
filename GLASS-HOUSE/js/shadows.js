(() => {
  const root = document.querySelector('[data-shadows]');
  if (!root) return;
  const board = root.querySelector('[data-shadows-board]');
  const tray = root.querySelector('[data-shadows-tray]');
  const status = root.querySelector('[data-shadows-status]');
  const resetBtn = root.querySelector('[data-shadows-reset]');
  const ctx = board.getContext('2d');
  
  const WALL_X = board.width - 20;
  const WALL_DEPTH = board.width * 0.75;
  const TARGET = { x: board.width * 0.6, y: board.height * 0.5, scale: 1 };
  const SHADOW_OFFSET_X = -70;
  
  const ITEMS = [
    { id:'key', shape:'key', label:'ключ' }, { id:'bar', shape:'bar', label:'брус' },
    { id:'ring', shape:'ring', label:'кольцо' }, { id:'wedge', shape:'wedge', label:'клин' }
  ];
  const placed = []; 
  let wave = 0; // Для анимации успеха

  function drawGlyph(c, shape, x, y, scale, blur, alpha, shake=0) {
    c.save();
    c.filter = `blur(${blur}px)`;
    c.globalAlpha = alpha;
    c.strokeStyle = '#b9e8f2'; c.fillStyle = 'rgba(185,232,242,.18)';
    c.lineWidth = 2 / Math.max(scale, .6);
    const s = 34 * scale;
    c.translate(x + shake, y + shake);
    switch(shape) {
      case 'key': c.beginPath(); c.arc(0,-s*.35,s*.45,Math.PI,0); c.lineTo(s*.45,s*.55); c.lineTo(-s*.45,s*.55); c.closePath(); c.stroke(); c.fill(); c.beginPath(); c.rect(-s*.12,s*.2,s*.24,s*.7); c.stroke(); break;
      case 'bar': c.beginPath(); c.rect(-s*.7,-s*.12,s*1.4,s*.24); c.stroke(); c.fill(); break;
      case 'ring': c.beginPath(); c.arc(0,0,s*.55,0,Math.PI*2); c.stroke(); c.fill(); c.beginPath(); c.arc(0,0,s*.28,0,Math.PI*2); c.clearRect(-s,-s,s*2,s*2); c.stroke(); break;
      case 'wedge': c.beginPath(); c.moveTo(0,-s*.6); c.lineTo(s*.6,s*.5); c.lineTo(-s*.6,s*.5); c.closePath(); c.stroke(); c.fill(); break;
    }
    c.restore();
  }

  function render() {
    ctx.clearRect(0,0,board.width,board.height);
    ctx.save(); ctx.strokeStyle='rgba(160,190,220,.06)'; ctx.lineWidth=1;
    for(let x=40; x<board.width; x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,board.height);ctx.stroke();}
    for(let y=40; y<board.height; y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(board.width,y);ctx.stroke();}
    ctx.restore();
    
    ctx.save(); ctx.strokeStyle='rgba(127,211,230,.35)'; ctx.setLineDash([6,6]);
    ctx.beginPath(); ctx.moveTo(WALL_X,0); ctx.lineTo(WALL_X,board.height); ctx.stroke(); ctx.restore();
    
    // Пульсирующая цель
    const pulse = Math.sin(Date.now() / 500) * 0.05 + 0.18;
    drawGlyph(ctx, 'key', TARGET.x, TARGET.y, TARGET.scale, 0, pulse);

    placed.forEach(p => {
      const dist = Math.max(0, WALL_X - p.x);
      const prox = Math.max(0, 1 - dist / WALL_DEPTH); 
      const blur = (1 - prox) * 18;                      
      const scale = 0.75 + prox * 0.6;                    
      const alpha = 0.35 + prox * 0.5;
      const shake = prox < 0.4 ? (Math.random() - 0.5) * 2 : 0; // Дрожание если далеко

      ctx.save(); ctx.globalAlpha=.9; ctx.fillStyle='rgba(127,211,230,.10)'; ctx.strokeStyle='rgba(127,211,230,.45)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI*2); ctx.fill(); ctx.stroke(); ctx.restore();
      
      drawGlyph(ctx, p.item.shape, p.x + SHADOW_OFFSET_X, p.y, scale, blur, alpha, shake);
    });

    if (wave > 0) {
      ctx.save(); ctx.strokeStyle = `rgba(127,224,168,${1 - wave})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(TARGET.x, TARGET.y, wave * 150, 0, Math.PI*2); ctx.stroke(); ctx.restore();
      wave -= 0.02;
    }

    evaluate();
  }

  function evaluate() {
    if (placed.length < 3) { setStatus(`Предметов на доске: ${placed.length}/3. Тени пока не складываются.`, ''); return; }
    let best = null, worst = null;
    placed.forEach(p => {
      const dist = Math.max(0, WALL_X - p.x);
      const prox = Math.max(0, 1 - dist / WALL_DEPTH);
      const off = Math.hypot((p.x + SHADOW_OFFSET_X) - TARGET.x, p.y - TARGET.y);
      const score = prox * 100 - off * 0.35;
      if (!best || score > best.score) best = { p, score, prox, off };
      if (!worst || score < worst.score) worst = { p, score, prox, off };
    });
    if (best.score > 55 && placed.length >= 3) {
      if (status.dataset.state !== 'ok') wave = 1; // Запускаем волну
      setStatus('Проход открыт.', 'ok');
    } else {
      const reason = worst.prox < 0.4 ? `тень «${worst.p.item.label}» слишком размыта — предмет далеко от стены` : `тень «${worst.p.item.label}» не совпадает с контуром`;
      setStatus(`Проход закрыт: ${reason}.`, 'bad');
    }
  }

  function setStatus(text, state) { status.textContent = text; status.dataset.state = state || ''; }

  function buildTray() {
    tray.innerHTML = '';
    ITEMS.forEach(item => {
      const el = document.createElement('div');
      el.className = 'shadow-item'; el.dataset.shape = item.shape; el.dataset.id = item.id;
      el.innerHTML = `<span class="shadow-item__glyph"></span><span>${item.label}</span>`;
      el.addEventListener('pointerdown', onGrab);
      tray.appendChild(el);
    });
  }

  function onGrab(e) {
    const el = e.currentTarget;
    if (el.classList.contains('shadow-item--placed')) return;
    const item = ITEMS.find(i => i.id === el.dataset.id);
    const rect = board.getBoundingClientRect();
    const sx = board.width / rect.width, sy = board.height / rect.height;
    const ghost = el.cloneNode(true);
    ghost.classList.add('shadow-item--ghost');
    ghost.style.cssText = `position:fixed; pointer-events:none; z-index:9999; opacity:.85; width:84px; height:84px; left:${e.clientX-42}px; top:${e.clientY-42}px;`;
    document.body.appendChild(ghost);
    
    // Хвост
    const trail = document.createElement('div');
    trail.style.cssText = `position:fixed; width:20px; height:20px; border-radius:50%; background:var(--accent); filter:blur(8px); pointer-events:none; z-index:9998; opacity:0.6; left:${e.clientX-10}px; top:${e.clientY-10}px; transition: all 0.1s;`;
    document.body.appendChild(trail);

    function move(ev) {
      ghost.style.left = ev.clientX - 42 + 'px'; ghost.style.top = ev.clientY - 42 + 'px';
      trail.style.left = ev.clientX - 10 + 'px'; trail.style.top = ev.clientY - 10 + 'px';
    }
    function up(ev) {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      ghost.remove(); trail.remove();
      const r = board.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
      placed.push({ item, x: (ev.clientX - r.left) * sx, y: (ev.clientY - r.top) * sy });
      el.classList.add('shadow-item--placed');
      render();
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  }

  function reset() {
    placed.length = 0; wave = 0;
    tray.querySelectorAll('.shadow-item--placed').forEach(el => el.classList.remove('shadow-item--placed'));
    render();
  }
  resetBtn.addEventListener('click', reset);
  
  window.autoSolveShadows = () => {
    reset();
    [ITEMS[0], ITEMS[1], ITEMS[2]].forEach(item => {
      tray.querySelector(`[data-id="${item.id}"]`).classList.add('shadow-item--placed');
      placed.push({ item, x: 500, y: board.height * 0.5 });
    });
    render();
  };

  // Постоянная анимация дрожания и волны
  setInterval(() => { if(placed.length > 0 || wave > 0) render(); }, 50);
  
  buildTray(); render();
})();