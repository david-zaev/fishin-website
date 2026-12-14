(() => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero: drag through an example day at one spot.
  const range = document.getElementById('dayRange');
  if (range) {
    const scores = [34, 32, 30, 38, 54, 76, 82, 74, 58, 46, 40, 36, 34, 33, 36, 42, 50, 60, 70, 78, 72, 54, 42, 36];
    const why = h => {
      if (h === 4) return 'First light is close. Fish start to move.';
      if (h >= 5 && h <= 7) return 'Sunrise and moonset line up. Strong feeding spell.';
      if (h >= 8 && h <= 10) return 'The sun is climbing and fish move deeper.';
      if (h >= 11 && h <= 14) return 'Midday lull. A good time for lunch.';
      if (h >= 15 && h <= 17) return 'Pressure is slowly falling. The bite picks up.';
      if (h >= 18 && h <= 20) return 'Sunset at 19:52. The hour either side is prime time.';
      return 'Dark and slow. Get some sleep.';
    };
    const bars = document.getElementById('dayBars');
    const lake = document.getElementById('dayLake');
    const time = document.getElementById('dayTime');
    const score = document.getElementById('dayScore');
    const reason = document.getElementById('dayWhy');
    scores.forEach(s => {
      const i = document.createElement('i');
      i.style.setProperty('--s', s / 82 * 100 + '%');
      if (s >= 70) i.className = 'good';
      bars.appendChild(i);
    });
    // The lake at every hour.
    const narrow = window.matchMedia('(max-width: 480px)');
    const desktop = window.matchMedia('(min-width: 901px)');

    const src = k => `assets/day/${desktop.matches ? 'hd/' : ''}${String(k).padStart(2, '0')}${narrow.matches ? '-s' : ''}.webp`;
    const frames = { 6: lake.querySelector('img') };
    const load = k => {
      if (!frames[k]) {
        const im = new Image();
        im.alt = '';
        im.src = src(k);
        frames[k] = im;
      }
      const im = frames[k];
      return im.decode().then(() => im);
    };
    // Turning the phone swaps tall pictures for wide ones; hour 6 is a <picture> and does it by itself.
    const resizeFrames = () => Object.keys(frames).forEach(k => {
      if (+k !== 6 && frames[k].getAttribute('src') !== src(k)) frames[k].src = src(k);
    });
    narrow.addEventListener('change', resizeFrames);
    desktop.addEventListener('change', resizeFrames);
    let want = 6, up = 6, z = 1;
    const light = h => {
      const k = want = h;
      load(k).then(im => {
        if (want !== k || up === k) return; // the visitor has moved on
        up = k;
        im.style.zIndex = ++z;
        if (im.parentNode !== lake && k !== 6) lake.append(im);
        if (calm || !im.animate) return;
        im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
      }).catch(() => {});
    };

    const show = h => {
      const t = String(h).padStart(2, '0') + ':00';
      [...bars.children].forEach((b, n) => b.classList.toggle('on', n === h));
      score.textContent = scores[h];
      time.textContent = t;
      const text = why(h);
      if (reason.textContent !== text) reason.textContent = text;
      light(h);
      range.setAttribute('aria-valuetext', `${t}, Fish Score ${scores[h]}`);
    };
    const set = h => { range.value = h; show(h); };

    // One sweep from evening back to the best hour, then it's the visitor's.
    let timer = 0, touched = false;
    const stop = () => { clearInterval(timer); timer = 0; };
    const fromX = x => {
      const r = bars.getBoundingClientRect();
      return Math.min(23, Math.max(0, Math.floor((x - r.left) / r.width * 24)));
    };
    range.addEventListener('input', () => { touched = true; stop(); show(+range.value); });
    // Follow the pointer bar by bar; a native range thumb drifts from the bars at the ends.
    range.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' || e.buttons) { touched = true; stop(); set(fromX(e.clientX)); }
    });
    range.addEventListener('pointerdown', e => { touched = true; stop(); requestAnimationFrame(() => set(fromX(e.clientX))); });
    range.addEventListener('change', () => show(+range.value));

    set(6);
    // Once the page is loaded, fetch the other hours, evening to dawn first, then play them once.
    const rest = async () => {
      if (calm || touched || navigator.connection?.saveData || !('IntersectionObserver' in window)) return;
      const order = [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 5, 4, 21, 22, 23, 0, 1, 2, 3];
      try { await Promise.all(order.slice(0, 14).map(load)); } catch { return; }
      if (!desktop.matches) order.slice(14).forEach(k => load(k).catch(() => {}));
      if (touched) return;
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (touched) return;
        let h = 20;
        timer = setInterval(() => { set(h); if (h === 6) stop(); h -= 1; }, 170);
      }, { threshold: 0.6 });
      io.observe(bars);
    };
    if (document.readyState === 'complete') rest(); else window.addEventListener('load', rest);
  }

  // Nav button appears once the hero buttons are out of view.
  const nav = document.getElementById('nav');
  const ctas = document.querySelector('.hero .hero-ctas');
  if (nav && ctas && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => nav.classList.toggle('past-hero', !e.isIntersecting && e.boundingClientRect.top < 100), { rootMargin: '-68px 0px 0px 0px' }).observe(ctas);
  } else if (nav) {
    nav.classList.add('past-hero');
  }

  // Feature list follows the screen in view.
  const links = [...document.querySelectorAll('.split-list a')];
  if (links.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.fp').forEach(p => spy.observe(p));
  }

  document.querySelectorAll('.ask').forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
  }));
})();
