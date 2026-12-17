(() => {
  const root = document.querySelector('[data-mapgen]');
  if (!root) return;
  const canvas = root.querySelector('[data-mapgen-canvas]');
  const logEl = root.querySelector('[data-mapgen-log]');
  const newBtn = root.querySelector('[data-mapgen-new]');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, CX = W / 2, CY = H / 2;
  
  let scanlineY = 0;
  let modules = [];
  let pulses = []; // Импульсы между точками
  let animPhase = 0;

  function generate() {
    const used = [];
    function overlap(x, y, r, pad = 12) { return used.some(u => Math.hypot(u.x - x, u.y - y) < u.r + r + pad); }
    const mods = [];
    
    const storage = { type:'storage', label:'Склад', x: CX+(Math.random()-.5)*40, y: CY+(Math.random()-.5)*40, r: 34 };
    used.push(storage); mods.push(storage);

    const patrolR = 130 + Math.random()*30;
    const pAngle = Math.random()*Math.PI*2;
    const term = { type:'terminal', label:'Терминал', x: CX+Math.cos(pAngle)*patrolR, y: CY+Math.sin(pAngle)*patrolR, r: 22 };
    used.push(term); mods.push(term);

    const clusters = 2 + Math.floor(Math.random()*2);
    for (let c = 0; c < clusters; c++) {
      const a = (c/clusters)*Math.PI*2 + Math.random()*.6;
      const d = 160 + Math.random()*50;
      const bx = CX + Math.cos(a)*d, by = CY + Math.sin(a)*d;
      const size = 2 + Math.floor(Math.random()*2);
      for (let i = 0; i < size; i++) {
        const aa = (i/size)*Math.PI*2 + Math.random()*.4;
        const rr = 26 + Math.random()*10;
        const x = bx + Math.cos(aa)*rr, y = by + Math.sin(aa)*rr;
        if (x<30||x>W-30||y<30||y>H-30) continue;
        if (overlap(x,y,12)) continue;
        const cam = { type:'camera', label:'Камера', x, y, r: 11, cluster: c };
        used.push(cam); mods.push(cam);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = Math.random()*Math.PI*2, d = 70 + Math.random()*140;
      const x = CX + Math.cos(a)*d, y = CY + Math.sin(a)*d;
      if (x<30||x>W-30||y<30||y>H-30) continue;
      if (overlap(x,y,18)) continue;
      const m = { type:'room', label:'Отсек', x, y, r: 18 };
      used.push(m); mods.push(m);
    }
    return { modules: mods, storage, terminal: term, patrolR };
  }

  function validate(gen) {
    const issues = [];
    const { modules, storage, terminal, patrolR } = gen;
    if (Math.hypot(storage.x-CX, storage.y-CY) > 60) issues.push('Склад слишком далеко от центра');
    if (Math.abs(Math.hypot(terminal.x-CX, terminal.y-CY) - patrolR) > patrolR*0.1) issues.push('Терминал не на маршруте патруля');
    const byC = {};
    modules.filter(m=>m.type==='camera').forEach(m => byC[m.cluster] = (byC[m.cluster]||0)+1);
    Object.entries(byC).forEach(([c,n]) => { if (n<2||n>3) issues.push(`Кластер камер ${c}: ${n} шт (нужно 2–3)`); });
    return issues;
  }

  function render(gen) {
    ctx.clearRect(0, 0, W, H);
    
    // Сетка
    ctx.save(); ctx.strokeStyle='rgba(160,190,220,.05)'; ctx.lineWidth=1;
    for(let x=40; x<W; x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=40; y<H; y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    ctx.restore();

    // Маршрут
    ctx.save(); ctx.strokeStyle='rgba(127,211,230,.22)'; ctx.setLineDash([5,7]);
    ctx.beginPath(); ctx.arc(CX, CY, gen.patrolR, 0, Math.PI*2); ctx.stroke(); ctx.restore();

    // Модули
    gen.modules.forEach((m, i) => {
      const delay = i * 0.05;
      const scale = Math.min(1, Math.max(0, (animPhase - delay) * 2));
      if (scale <= 0) return;
      
      const isS = m.type==='storage', isT = m.type==='terminal', isC = m.type==='camera';
      ctx.save();
      ctx.beginPath();
      ctx.fillStyle = isS ? 'rgba(127,211,230,.18)' : isT ? 'rgba(224,192,122,.18)' : isC ? 'rgba(185,232,242,.10)' : 'rgba(160,190,220,.05)';
      ctx.strokeStyle = isS ? 'rgba(127,211,230,.9)' : isT ? 'rgba(224,192,122,.9)' : isC ? 'rgba(185,232,242,.7)' : 'rgba(160,190,220,.35)';
      ctx.arc(m.x, m.y, m.r * scale, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.restore();
      
      ctx.save(); ctx.fillStyle = isS||isT ? '#dfe7ef' : 'rgba(139,151,166,.8)';
      ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(m.label, m.x, m.y + m.r + 12); ctx.restore();
    });

    // Импульсы
    pulses.forEach(p => {
      const dx = p.tx - p.x, dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) { p.dead = true; return; }
      p.x += (dx / dist) * 3; p.y += (dy / dist) * 3;
      ctx.save(); ctx.fillStyle = 'var(--accent)'; ctx.shadowBlur = 8; ctx.shadowColor = 'var(--accent)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI*2); ctx.fill(); ctx.restore();
    });
    pulses = pulses.filter(p => !p.dead);

    // Скан-линия
    ctx.save(); ctx.strokeStyle = 'rgba(127,211,230,.5)'; ctx.lineWidth = 1;
    ctx.shadowBlur = 10; ctx.shadowColor = 'var(--accent)';
    ctx.beginPath(); ctx.moveTo(0, scanlineY); ctx.lineTo(W, scanlineY); ctx.stroke(); ctx.restore();
    
    animPhase += 0.05;
    requestAnimationFrame(() => render(gen));
  }

  function writeLog(issues, ok) {
    logEl.innerHTML = '';
    if (ok) {
      const li = document.createElement('li'); li.dataset.ok = 'true'; li.textContent = 'OK · правила генерации соблюдены'; logEl.appendChild(li);
    }
    issues.forEach(msg => {
      const li = document.createElement('li'); li.dataset.ok = 'false'; li.textContent = '✗ ' + msg; logEl.appendChild(li);
    });
  }

  function rebuild() {
    let gen, issues, attempts = 0;
    do { gen = generate(); issues = validate(gen); attempts++; } while (issues.length && attempts < 8);
    modules = gen.modules;
    animPhase = 0;
    pulses = [];
    // Создаем импульсы между камерами и терминалом
    const term = gen.terminal;
    gen.modules.filter(m => m.type === 'camera').forEach(cam => {
      pulses.push({ x: cam.x, y: cam.y, tx: term.x, ty: term.y });
    });
    writeLog(issues, issues.length === 0);
  }

  function loopAnim() {
    scanlineY += 2;
    if (scanlineY > H) scanlineY = 0;
  }
  setInterval(loopAnim, 30);

  newBtn.addEventListener('click', rebuild);
  rebuild();
})();