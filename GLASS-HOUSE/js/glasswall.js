(() => {
  const root = document.querySelector('[data-glasswall]');
  if (!root) return;
  const canvas = root.querySelector('.glass-demo__canvas');
  const opacity = root.querySelector('[data-glass-opacity]');
  const paintBtn = root.querySelector('[data-glass-paint]');
  const resetBtn = root.querySelector('[data-glass-reset]');
  const hint = root.querySelector('[data-glass-hint]');
  const sil = root.querySelector('.glass-demo__silhouette');
  const rec = root.querySelector('.glass-demo__rec');
  const ctx = canvas.getContext('2d');
  
  const paint = document.createElement('canvas');
  paint.width = canvas.width; paint.height = canvas.height;
  const pctx = paint.getContext('2d');

  let painting = false, mode = false;

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const t = 1 - opacity.value / 100;
    ctx.fillStyle = `rgba(120,160,190,${0.08 + t * 0.32})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Блики стекла
    ctx.save(); ctx.globalAlpha = .06 + t * .1;
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#eaf6ff'; ctx.fillRect(40 + i * 110, 0, 2, canvas.height); }
    ctx.restore();

    // Разводы краски
    ctx.drawImage(paint, 0, 0);
    updateSilhouette();
  }

  function updateSilhouette() {
    const cx = canvas.width / 2 - 40, cy = canvas.height / 2 - 80;
    const data = pctx.getImageData(cx, cy, 80, 160).data;
    let filled = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 10) filled++;
    const ratio = filled / (80 * 160);
    sil.style.opacity = String(Math.max(0, (0.2 + (1 - opacity.value / 100) * 0.6) * (1 - ratio * 1.1)));
  }

  function paintAt(x, y) {
    pctx.save();
    pctx.fillStyle = 'rgba(14,20,28,0.85)';
    pctx.beginPath(); pctx.arc(x, y, 26, 0, Math.PI * 2); pctx.fill();
    // Легкий развод по краям
    pctx.globalAlpha = 0.3; pctx.beginPath(); pctx.arc(x + 4, y + 4, 22, 0, Math.PI * 2); pctx.fill();
    pctx.restore();
  }

  canvas.addEventListener('pointerdown', e => {
    if (!mode) return;
    painting = true;
    rec.style.opacity = '1';
    rec.style.animation = 'blink 1s infinite';
    const r = canvas.getBoundingClientRect();
    paintAt((e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height));
    render();
  });
  canvas.addEventListener('pointermove', e => {
    if (!painting) return;
    const r = canvas.getBoundingClientRect();
    paintAt((e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height));
    render();
  });
  canvas.addEventListener('pointerup', () => { painting = false; rec.style.opacity = '0'; rec.style.animation = 'none'; });
  canvas.addEventListener('pointerleave', () => { painting = false; rec.style.opacity = '0'; rec.style.animation = 'none'; });

  opacity.addEventListener('input', render);

  paintBtn.addEventListener('click', () => {
    mode = !mode;
    paintBtn.textContent = mode ? 'Смотреть' : 'Покрасить';
    paintBtn.classList.toggle('btn--ghost', mode);
    canvas.style.cursor = mode ? 'cell' : 'crosshair';
    hint.textContent = mode ? 'Краска закрывает обзор с двух сторон.' : 'Попробуй закрыть участок — и посмотри, что изменится с обеих сторон.';
  });

  resetBtn.addEventListener('click', () => {
    pctx.clearRect(0, 0, paint.width, paint.height);
    mode = false; paintBtn.textContent = 'Покрасить'; paintBtn.classList.remove('btn--ghost');
    canvas.style.cursor = 'crosshair'; render();
  });

  render();
})();