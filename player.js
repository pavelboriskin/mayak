(() => {
  const intro = document.querySelector('#intro');
  const stage = intro.querySelector('.landscape');
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => n * n * (3 - 2 * n);
  let frame;
  function paint() {
    frame = null;
    const distance = intro.offsetHeight - stage.offsetHeight;
    if (distance <= 0) return;
    const t = clamp(-intro.getBoundingClientRect().top / distance);
    const logo = ease(clamp((t - .31) / .48));
    intro.style.setProperty('--mix', ease(clamp(t / .77)));
    intro.style.setProperty('--title', logo);
    intro.style.setProperty('--rise', (1 - logo) * 17 + 'px');
    intro.style.setProperty('--tail', ease(clamp((t - .53) / .46)));
    intro.style.setProperty('--hint', 1 - ease(clamp(t / .28)));
  }
  function queue() { if (!frame) frame = requestAnimationFrame(paint); }
  window.addEventListener('scroll', queue, {passive: true});
  window.addEventListener('resize', queue);
  window.addEventListener('pageshow', queue);
  paint();

  const root = document.querySelector('#trailer');
  const video = root.querySelector('video');
  const layer = root.querySelector('#player');
  const start = root.querySelector('.play');
  const bar = root.querySelector('.bar');
  const toggle = root.querySelector('.toggle');
  root.tabIndex = -1;
  const range = root.querySelector('input');
  const time = root.querySelector('time');
  const full = root.querySelector('.full');
  const fallback = root.querySelector('.fallback');
  const clock = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  let timer;
  function wake() {
    clearTimeout(timer);
    root.classList.remove('quiet');
    if (!video.paused) timer = setTimeout(() => {
      if (!video.paused && !bar.matches(':has(:focus-visible)') && !bar.matches(':hover')) root.classList.add('quiet');
    }, 1900);
  }
  function update() {
    if (!Number.isFinite(video.duration)) return;
    range.max = video.duration;
    range.value = video.currentTime;
    range.style.setProperty('--at', 100 * video.currentTime / video.duration + '%');
    time.textContent = clock(video.currentTime) + ' / ' + clock(video.duration);
    range.setAttribute('aria-valuetext', time.textContent);
  }
  function state() {
    const initial = video.ended || (video.paused && video.currentTime === 0);
    bar.hidden = initial;
    start.hidden = !initial;
    start.querySelector('span').textContent = video.ended ? 'Ещё раз' : 'Трейлер';
    start.setAttribute('aria-label', video.ended ? 'Посмотреть ещё раз' : 'Смотреть трейлер');
    toggle.setAttribute('aria-label', video.paused ? 'Продолжить' : 'Пауза');
    toggle.querySelector('path').setAttribute('d', video.paused ? 'M6 3.8 20 12 6 20.2Z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
    wake();
  }
  function fail() { layer.hidden = true; fallback.hidden = false; }
  function playback() {
    if (video.paused) video.play().catch(e => { if (e.name !== 'AbortError') { layer.hidden = true; video.controls = true; } });
    else video.pause();
  }
  async function expand() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (root.requestFullscreen) await root.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    } catch { if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); }
  }
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-label', document.fullscreenElement ? 'Свернуть' : 'На весь экран');
    wake();
  });
  layer.addEventListener('click', e => {
    if (e.target.closest('.bar')) return;
    if (root.classList.contains('quiet') && matchMedia('(pointer:coarse)').matches) return wake();
    playback();
    if (e.detail === 0) requestAnimationFrame(() => { if (!bar.hidden) toggle.focus({preventScroll:true}); });
  });
  toggle.addEventListener('click', playback);
  full.addEventListener('click', expand);
  range.addEventListener('input', () => { video.currentTime = Number(range.value); update(); wake(); });
  root.addEventListener('mousemove', wake);
  root.addEventListener('mouseleave', wake);
  root.addEventListener('focusin', wake);
  root.addEventListener('focusout', wake);
  root.addEventListener('keydown', e => {
    if (e.target.matches('input')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      video.currentTime += e.key === 'ArrowRight' ? 5 : -5;
    } else if (e.key.toLowerCase() === 'f') expand();
    else if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); playback(); }
    wake();
  });
  for (const event of ['play','pause','ended']) video.addEventListener(event, state);
  for (const event of ['loadedmetadata','timeupdate','seeked']) video.addEventListener(event, update);
  video.addEventListener('error', fail);
  video.controls = false;
  layer.hidden = false;
  full.hidden = !(document.fullscreenEnabled || video.webkitEnterFullscreen);
  update(); state();
  if (video.error) fail();
})();