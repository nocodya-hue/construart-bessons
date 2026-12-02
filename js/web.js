// Construart Bessons · cabecera que cambia de tono, fotos que suben, disciplinas, obras con filtros y ficha, antes/después, vídeos y WhatsApp
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ahorro = !!(navigator.connection && navigator.connection.saveData);

  // ---------- cabecera: toma el tono de la sección que tiene debajo ----------
  const cab = $('#cab');
  const tramos = $$('main > section[data-tono], footer[data-tono]');
  const pinta = () => {
    const y = cab.offsetHeight / 2;
    const s = tramos.find((t) => { const r = t.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    cab.dataset.tono = s ? s.dataset.tono : 'oscuro';
    cab.classList.toggle('pegado', scrollY > 8);
  };
  addEventListener('scroll', pinta, { passive: true });
  addEventListener('resize', pinta);
  pinta();

  // ---------- fotos que suben y logo que se levanta al verlos ----------
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('.revela, .logo-v.anima').forEach((el) => io.observe(el));

  // ---------- vídeos: solo se reproducen mientras se ven ----------
  const videos = $$('video[data-auto]');
  if (!quieto && !ahorro) {
    const ioV = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); } else v.pause();
    }), { threshold: .3 });
    videos.forEach((v) => ioV.observe(v));
  } else {
    videos.forEach((v) => { if (v.closest('.reel')) v.controls = true; });
  }

  // ---------- disciplinas: la foto cambia con el ratón o el teclado ----------
  $$('.disc-item').forEach((li) => {
    const activa = () => { $$('.disc-item.activo').forEach((x) => x !== li && x.classList.remove('activo')); li.classList.add('activo'); };
    li.addEventListener('mouseenter', activa);
    li.addEventListener('focusin', activa);
  });

  // ---------- obras: filtros y «ver todas» ----------
  const PRIMERAS = 12;
  const obras = $$('.obra');
  const verTodas = $('#ver-todas');
  const chips = $$('.chip');
  let filtro = 'todas', todas = false;
  function pintaObras() {
    let n = 0;
    for (const o of obras) {
      const entra = filtro === 'todas' || o.dataset.tipo === filtro;
      o.classList.toggle('fuera', !entra);
      o.classList.toggle('oculta', entra && !todas && n >= PRIMERAS);
      if (entra) n++;
    }
    $('.obras-mas').hidden = todas || n <= PRIMERAS;
    verTodas.textContent = `Ver las ${n} obras`;
    chips.forEach((c) => { const si = c.dataset.f === filtro; c.classList.toggle('activo', si); c.setAttribute('aria-pressed', si); });
  }
  chips.forEach((c) => c.addEventListener('click', () => { filtro = c.dataset.f; pintaObras(); }));
  verTodas.addEventListener('click', () => {
    const visibles = obras.filter((o) => !o.classList.contains('fuera'));
    todas = true; pintaObras();
    const sig = visibles[PRIMERAS]; if (sig) sig.querySelector('button').focus({ preventScroll: true });
  });
  $$('[data-filtro]').forEach((a) => a.addEventListener('click', () => { filtro = a.dataset.filtro; pintaObras(); }));
  pintaObras();

  // ---------- ficha de obra (visor) ----------
  const DATOS = JSON.parse($('#datos').textContent);
  const visor = $('#visor'), vPic = $('#visor-pic');
  let actual = null, idx = 0, origen = null;
  const fuentes = ([id, w, , f], tipo) => f.map((a) => `img/${id}-${a}.${tipo} ${Math.min(a, w)}w`).join(', ');
  const tamanos = '(max-width: 1080px) 100vw, 66vw';
  function pintaFoto() {
    const fotos = actual.fotos, f = fotos[idx];
    vPic.replaceChildren();
    for (const tipo of ['avif', 'webp']) {
      const s = document.createElement('source');
      s.type = `image/${tipo}`; s.srcset = fuentes(f, tipo); s.sizes = tamanos;
      vPic.append(s);
    }
    const im = document.createElement('img');
    im.src = `img/${f[0]}-${f[3][f[3].length - 1]}.webp`; im.width = f[1]; im.height = f[2];
    im.alt = `${actual.t}, foto ${idx + 1} de ${fotos.length}`;
    vPic.append(im);
    $('#visor-c').textContent = fotos.length > 1 ? `${idx + 1} / ${fotos.length}` : '';
    $('.visor-ant').hidden = $('.visor-sig').hidden = fotos.length < 2;
    const sig = fotos[(idx + 1) % fotos.length];
    if (sig !== f) { const pre = new Image(); pre.src = `img/${sig[0]}-${sig[3][sig[3].length - 1]}.webp`; }
  }
  function abre(id) {
    actual = DATOS[id]; if (!actual) return;
    idx = 0; origen = document.activeElement;
    $('#visor-t').textContent = actual.t;
    const dl = $('#visor-datos');
    dl.replaceChildren();
    [['Tipo', actual.tipo], ['Ubicación', actual.l], ['Año', actual.a], ['Materiales', actual.mat], ['Fotos', String(actual.fotos.length)]]
      .filter(([, v]) => v).forEach(([k, v]) => {
        const fila = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = k; dd.textContent = v; fila.append(dt, dd); dl.append(fila);
      });
    $('#visor-d').textContent = actual.d;
    $('#visor-ig').href = actual.ig;
    pintaFoto();
    visor.showModal();
    visor.scrollTop = 0;
    document.documentElement.classList.add('sin-scroll');
  }
  const mueve = (d) => { if (!actual || actual.fotos.length < 2) return; idx = (idx + d + actual.fotos.length) % actual.fotos.length; pintaFoto(); };
  $$('[data-obra]').forEach((b) => b.addEventListener('click', () => abre(b.dataset.obra)));
  $('.visor-ant').addEventListener('click', () => mueve(-1));
  $('.visor-sig').addEventListener('click', () => mueve(1));
  $('[data-cerrar]').addEventListener('click', () => visor.close());
  visor.addEventListener('close', () => { document.documentElement.classList.remove('sin-scroll'); if (origen) origen.focus({ preventScroll: true }); });
  visor.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') mueve(-1); if (e.key === 'ArrowRight') mueve(1); });
  let x0 = null;
  vPic.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  vPic.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) mueve(dx < 0 ? 1 : -1); x0 = null; });

  // ---------- antes / después ----------
  $$('.par').forEach((p) => {
    const pon = (v) => { p.dataset.ver = v; $$('.conmuta button', p).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); };
    $$('.conmuta button', p).forEach((b) => b.addEventListener('click', () => pon(b.dataset.v)));
    $('.par-fotos', p).addEventListener('click', () => pon(p.dataset.ver === 'antes' ? 'despues' : 'antes'));
  });

  // ---------- formulario → WhatsApp ----------
  const form = $('#form'), error = $('#ct-error');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const nombre = form.elements.nombre;
    if (!d.nombre.trim()) { nombre.setAttribute('aria-invalid', 'true'); error.hidden = false; nombre.focus(); return; }
    nombre.removeAttribute('aria-invalid'); error.hidden = true;
    const txt = [`Hola, soy ${d.nombre.trim()}.`, `Os escribo desde vuestra web por: ${d.que}.`, d.donde.trim() && `La obra es en ${d.donde.trim()}.`, d.texto.trim()].filter(Boolean).join('\n');
    window.open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  });
  form.elements.nombre.addEventListener('input', (e) => { if (e.target.value.trim()) { e.target.removeAttribute('aria-invalid'); error.hidden = true; } });

  // el botón flotante se esconde sobre el bloque de contacto
  const flota = $('.flota');
  new IntersectionObserver((es) => es.forEach((e) => flota.classList.toggle('oculto', e.isIntersecting)), { threshold: .15 }).observe($('#contacto'));
})();
