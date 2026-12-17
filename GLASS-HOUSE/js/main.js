(() => {
  // Плавный скролл
  document.querySelectorAll('[data-scroll]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Секции
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.style.opacity = '1'; en.target.style.transform = 'none'; io.unobserve(en.target); }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.section').forEach(s => {
      s.style.opacity = '0'; s.style.transform = 'translateY(16px)';
      s.style.transition = 'opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1)';
      io.observe(s);
    });
  }

  // Параллакс мыши
  document.addEventListener('mousemove', e => {
    const x = (e.clientX / window.innerWidth - 0.5) * 2;
    const y = (e.clientY / window.innerHeight - 0.5) * 2;
    document.querySelectorAll('[data-parallax]').forEach(el => {
      const speed = parseFloat(el.dataset.parallax);
      el.style.transform = `translate(${x * speed * 100}px, ${y * speed * 100}px)`;
    });
    const glow = document.querySelector('.cursor-glow');
    if (glow) { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; }
  });

  // Типорайтер
  const tw = document.getElementById('typewriter');
  if (tw) {
    const text = tw.dataset.text;
    let i = 0;
    function type() {
      if (i < text.length) { tw.textContent += text.charAt(i); i++; setTimeout(type, 40 + Math.random()*30); }
    }
    tw.textContent = '';
    setTimeout(type, 1000);
  }

  // Форма
  const ctaForm = document.querySelector('.cta-form');
  if (ctaForm) {
    const successBlock = document.createElement('div');
    successBlock.className = 'cta-success';
    successBlock.innerHTML = `<div class="cta-success__icon">✓</div><h3 class="cta-success__title">Доступ запрошен</h3><p class="cta-success__desc">Заявка на плейтест принята.<br>Ждите сигнала из стеклянного лагеря.</p>`;
    ctaForm.parentNode.insertBefore(successBlock, ctaForm.nextSibling);

    ctaForm.addEventListener('submit', (e) => {
      e.preventDefault();
      ctaForm.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      ctaForm.style.opacity = '0'; ctaForm.style.transform = 'translateY(-10px)';
      setTimeout(() => {
        ctaForm.style.display = 'none';
        successBlock.style.display = 'flex';
        successBlock.style.animation = 'fade-in-up 0.5s var(--ease) forwards';
      }, 300);
    });
  }

  // Частицы
  const pCanvas = document.getElementById('particles');
  if (pCanvas) {
    const ctx = pCanvas.getContext('2d');
    let w = pCanvas.width = window.innerWidth;
    let h = pCanvas.height = window.innerHeight;
    const particles = Array.from({length: 60}, () => ({
      x: Math.random()*w, y: Math.random()*h, r: Math.random()*1.5+0.5, vy: Math.random()*-0.5-0.1, vx: (Math.random()-0.5)*0.2, alpha: Math.random()*0.5+0.1
    }));
    function draw() {
      ctx.clearRect(0,0,w,h);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random()*w; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fillStyle = `rgba(127, 211, 230, ${p.alpha})`; ctx.fill();
      });
      requestAnimationFrame(draw);
    }
    draw();
    window.addEventListener('resize', () => { w = pCanvas.width = window.innerWidth; h = pCanvas.height = window.innerHeight; });
  }
})();