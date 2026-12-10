/* =========================================================
   BeFly Travel Shopping ABC — LP 2027
   Mesma lógica da LP original:
   - Modal "Quero esse pacote" com 5 perguntas obrigatórias
   - Mensagem formatada para o WhatsApp (5511976500047)
   - Conversão Google Ads (gtag_report_conversion) + window.open
   - Formulário "Viagem personalizada"
   - Envio opcional do lead para um webhook (ver CONFIG)
   ========================================================= */

const CONFIG = {
  whatsapp: '5511976500047',
  // Na LP original os leads também iam para o banco do Lovable.
  // Para manter isso aqui, cole a URL de um webhook (ex.: Google Apps Script,
  // Make, Zapier, n8n). Ele recebe um POST com JSON. Vazio = só WhatsApp.
  leadWebhook: '',
};

/* Pacotes — dados das cotações Orinter (valores por pessoa = total do casal / 2) */
const PACKAGES = {
  bahia: {
    title: 'Iberostar Waves Bahia — 8 dias All Inclusive',
    pricePerPerson: 'R$ 7.766,92',
    priceCouple: 'R$ 15.533,84',
    travelDate: '23 de março de 2027',
    perPersonOptionLabel: '1 pessoa – R$ 7.766,92',
    coupleOptionLabel: '2 pessoas (casal) – R$ 15.533,84',
  },
  europa: {
    title: 'Paris e Itália — de Paris a Roma',
    pricePerPerson: 'R$ 14.842,83',
    priceCouple: 'R$ 29.685,66',
    travelDate: '27 de março de 2027',
    perPersonOptionLabel: '1 pessoa – R$ 14.842,83',
    coupleOptionLabel: '2 pessoas (casal) – R$ 29.685,66',
  },
};

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;

/* ---------- Conversão (idêntica à original) ---------- */
function reportConversion(url) {
  if (typeof window === 'undefined') return false;
  if (typeof window.gtag_report_conversion === 'function') return window.gtag_report_conversion(url) ?? false;
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'conversion', {
      send_to: 'AW-18410080630/Y6t9CMmX1eccEPaSzspE',
      value: 1,
      currency: 'BRL',
      event_callback: () => { if (url) window.location.href = url; },
    });
  }
  return false;
}

function saveLead(data) {
  if (!CONFIG.leadWebhook) return;
  try {
    fetch(CONFIG.leadWebhook, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, pagina: location.href, data: new Date().toISOString() }),
      keepalive: true,
    }).catch(() => {});
  } catch (_) { /* silencioso, como na original */ }
}

/* ---------- Texto palavra a palavra ---------- */
function splitWords(el) {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const parts = child.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const inner = document.createElement('span');
          inner.className = 'w-in';
          inner.style.setProperty('--wi', i++);
          inner.textContent = p;
          w.appendChild(inner);
          frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== 'BR') {
        walk(child);
      }
    });
  };
  walk(el);
}
$$('[data-split]').forEach(splitWords);

/* ---------- Revelação ao rolar ---------- */
$$('.includes').forEach((ul) => $$('li', ul).forEach((li, i) => li.style.setProperty('--i', i)));

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    if (e.target.matches('[data-count]')) countUp(e.target);
    io.unobserve(e.target);
  });
}, { threshold: 0, rootMargin: '0px 0px -12% 0px' });

$$('.reveal, .reveal-up, .split, .includes, .flight, .timeline, [data-count]').forEach((el) => io.observe(el));

// Hero entra imediatamente
requestAnimationFrame(() => $$('.hero .reveal, .hero .split').forEach((el) => el.classList.add('is-in')));

/* ---------- Vídeo do Iberostar (sem som): aparece por cima da foto quando carrega ---------- */
$$('.pkg-video').forEach((v) => {
  v.addEventListener('playing', () => v.classList.add('is-ready'), { once: true });
  v.querySelector('source')?.addEventListener('error', () => v.remove()); // sem arquivo: fica só a foto
});

/* ---------- Slideshow do hero ---------- */
const slides = $$('.hero__slides img');
const caps = $$('.hero__caption span');
let slide = 0;
const showSlide = (n) => {
  slides.forEach((img, i) => img.classList.toggle('is-on', i === n));
  caps.forEach((c, i) => c.classList.toggle('is-on', i === n));
};
showSlide(0);
if (!reduceMotion && slides.length > 1) setInterval(() => { slide = (slide + 1) % slides.length; showSlide(slide); }, 6000);

/* ---------- Contadores ---------- */
function countUp(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  if (reduceMotion) { el.textContent = target + suffix; return; }
  const dur = 1400;
  const t0 = performance.now();
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - k, 4);
    el.textContent = Math.round(target * eased) + suffix;
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Header, progresso, parallax, rota ---------- */
const nav = $('#nav');
const progress = $('.progress span');
const heroMedia = $('[data-parallax]');
const innerParallax = $$('[data-parallax-inner]');
const waFloat = $('.wa-float');
const route = $('[data-route]');
let lastY = window.scrollY;

function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);

  nav.classList.toggle('is-scrolled', y > 40);
  const menuOpen = $('.nav__burger').getAttribute('aria-expanded') === 'true';
  nav.classList.toggle('is-hidden', !menuOpen && y > innerHeight && y > lastY + 4);
  if (y < lastY - 4) nav.classList.remove('is-hidden');
  lastY = y;

  waFloat.classList.toggle('is-on', y > innerHeight * 0.6);

  if (!reduceMotion) {
    if (heroMedia && y < innerHeight * 1.2) heroMedia.style.transform = `translate3d(0, ${y * Number(heroMedia.dataset.parallax)}px, 0)`;
    innerParallax.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const center = r.top + r.height / 2 - innerHeight / 2;
      const media = el.querySelector('video, img');
      const lim = r.height * 0.07;
      const py = Math.max(-lim, Math.min(lim, -center * Number(el.dataset.parallaxInner)));
      if (media) media.style.setProperty('--py', `${py.toFixed(1)}px`);
    });
  }
}

let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { onScroll(); ticking = false; });
}, { passive: true });

/* Rota da Europa: percorre sozinha, parando em cada cidade, em loop */
if (route) initRouteLoop();

function initRouteLoop() {
  const line = $('.route__line', route);
  const runner = $('.route__runner', route);
  const stops = $$('.stop', route);
  const days = $$('[data-timeline] li');
  const now = $('.route__now', route);
  const nowImg = $('.route__now-img', now);
  const nowBar = $('.route__now-bar', now);
  const len = line.getTotalLength();
  line.style.strokeDasharray = len;

  // posição real (em comprimento) de cada parada no caminho
  const samples = [];
  for (let i = 0; i <= 600; i++) { const l = (len * i) / 600; const pt = line.getPointAtLength(l); samples.push([l, pt.x, pt.y]); }
  const at = stops.map((s) => {
    const c = s.querySelector('circle');
    const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy');
    let best = samples[0], bd = Infinity;
    samples.forEach((sm) => { const d = (sm[1] - cx) ** 2 + (sm[2] - cy) ** 2; if (d < bd) { bd = d; best = sm; } });
    return best[0];
  });
  at[0] = 0; at[at.length - 1] = len;

  // linha do tempo: [tipo, duração, de, até, índice da parada]
  const steps = [['hold', 1700, 0, 0, 0]];
  for (let i = 1; i < stops.length; i++) {
    const dist = at[i] - at[i - 1];
    steps.push(['move', Math.max(650, (dist / len) * 7000), at[i - 1], at[i], i]);
    const minor = stops[i].classList.contains('stop--minor');
    steps.push(['hold', i === stops.length - 1 ? 3000 : minor ? 900 : 1700, at[i], at[i], i]);
  }
  steps.push(['reset', 700, len, len, stops.length - 1]);
  const total = steps.reduce((a, s) => a + s[1], 0);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let current = -1;
  function arrive(i) {
    if (i === current) return;
    current = i;
    stops.forEach((s, k) => s.classList.toggle('is-on', k <= i));
    const d = stops[i].dataset;
    $('[data-now-city]', now).textContent = d.city;
    $('[data-now-days]', now).textContent = d.days;
    $('[data-now-note]', now).textContent = d.note;
    const img = d.img || 'assets/bus.png';
    nowImg.classList.toggle('is-icon', !d.img);
    if (nowImg.getAttribute('src') !== img) nowImg.src = img;
    now.classList.remove('is-swap'); void now.offsetWidth; now.classList.add('is-swap');
    days.forEach((li) => li.classList.toggle('is-current', li.dataset.stops.split(' ').includes(String(i))));
  }

  function render(l) {
    line.style.strokeDashoffset = len - l;
    const pt = line.getPointAtLength(l);
    runner.setAttribute('cx', pt.x);
    runner.setAttribute('cy', pt.y);
    nowBar.style.setProperty('--rp', (l / len).toFixed(3));
  }

  if (reduceMotion) { render(len); arrive(stops.length - 1); stops.forEach((s) => s.classList.add('is-on')); return; }

  let clock = 0, last = 0, running = false, raf = 0;
  function frame(t) {
    if (!running) return;
    clock = (clock + Math.min(64, t - (last || t))) % total;
    last = t;
    let acc = 0;
    for (const [type, dur, from, to, idx] of steps) {
      if (clock < acc + dur) {
        const k = (clock - acc) / dur;
        if (type === 'move') {
          render(from + (to - from) * ease(k));
          if (k > 0.97) arrive(idx);
        } else if (type === 'hold') {
          render(to);
          arrive(idx);
          route.classList.remove('is-resetting');
        } else {
          route.classList.add('is-resetting');
          if (k > 0.85) { render(0); current = -1; stops.forEach((s) => s.classList.remove('is-on')); }
        }
        break;
      }
      acc += dur;
    }
    raf = requestAnimationFrame(frame);
  }

  render(0); arrive(0);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  }, { threshold: 0.2 }).observe(route);
}

/* Voos: ajusta a trajetória do avião ao tamanho da linha */
function sizeFlights() {
  $$('.flight__track').forEach((track) => {
    const w = track.clientWidth;
    const h = track.querySelector('svg').clientHeight;
    const sx = w / 200, sy = h / 40;
    const d = `M${4 * sx} ${34 * sy} Q${100 * sx} ${-14 * sy} ${196 * sx} ${34 * sy}`;
    track.querySelector('.flight__plane').style.setProperty('--flight-path', `path("${d}")`);
  });
}
sizeFlights();
window.addEventListener('resize', () => { sizeFlights(); onScroll(); });
onScroll();

/* ---------- Link ativo no menu ---------- */
const navLinks = $$('.nav__links a');
const sectionIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['destinos', 'personalizada', 'quem-somos', 'contato'].forEach((id) => { const s = document.getElementById(id); if (s) sectionIO.observe(s); });

/* ---------- Menu mobile ---------- */
const burger = $('.nav__burger');
const mobileMenu = $('#mobile-menu');
let menuScrollY = 0;
function setMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  mobileMenu.classList.toggle('is-open', open);
  nav.classList.toggle('menu-open', open);
  if (open) { nav.classList.remove('is-hidden'); menuScrollY = window.scrollY; }
}
burger.addEventListener('click', (e) => { e.stopPropagation(); setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
$$('a', mobileMenu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('click', (e) => { if (mobileMenu.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
window.addEventListener('scroll', () => { if (mobileMenu.classList.contains('is-open') && Math.abs(window.scrollY - menuScrollY) > 60) setMenu(false); }, { passive: true });
window.matchMedia('(min-width: 1024px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });

/* ---------- Micro-interações (só mouse) ---------- */
if (finePointer && !reduceMotion) {
  $$('.magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--bx', `${((e.clientX - r.left) / r.width - 0.5) * 10}px`);
      btn.style.setProperty('--by', `${((e.clientY - r.top) / r.height - 0.5) * 8}px`);
    });
    btn.addEventListener('pointerleave', () => { btn.style.setProperty('--bx', '0px'); btn.style.setProperty('--by', '0px'); });
  });

  $$('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', `${x * 8}deg`);
      card.style.setProperty('--rx', `${-y * 8}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });

  $$('.spot').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}


/* ---------- Máscara de telefone ---------- */
$$('[data-phone]').forEach((input) => {
  input.addEventListener('input', () => {
    const d = input.value.replace(/\D/g, '').slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
    input.value = v;
  });
});

/* ---------- Modal "Quero esse pacote" ---------- */
const modal = $('#lead-modal');
const leadForm = $('#lead-form');
const qBox = $('#lead-questions');
const leadError = $('#lead-error');
let current = null;

const questions = (c) => [
  { key: 'Ciente do valor', label: `1) Essa viagem é ${c.pricePerPerson} por pessoa e para casal ${c.priceCouple}. Está ciente em continuar?`,
    options: ['Sim', 'Sim, mas preciso verificar condições de pagamento', 'Não, achei o valor alto'] },
  { key: 'Disponibilidade', label: `2) Você tem disponibilidade para viajar em ${c.travelDate}?`,
    options: ['Sim, tenho disponibilidade', 'Não, mas tenho interesse no pacote'] },
  { key: 'Quantas pessoas', label: '3) Quantas pessoas vão nessa experiência?',
    options: [c.perPersonOptionLabel, c.coupleOptionLabel, '3 pessoas ou mais'] },
  { key: 'O que falta para comprar', label: '4) O que está faltando para você comprar essa viagem?',
    options: ['Apenas falar com o consultor', 'Vou decidir nos próximos dias', 'Estou procurando a melhor agência'] },
  { key: 'Melhor horário', label: '5) Melhor momento para receber a ligação do nosso time de vendas?',
    options: ['Pela manhã (9h às 11h50)', 'No almoço (12h às 14h)', 'À tarde (14h às 17h)', 'À noite (18h às 20h)'] },
];

function openLead(id) {
  current = PACKAGES[id];
  $('#lead-title').textContent = current.title;
  leadError.hidden = true;
  qBox.innerHTML = '';
  questions(current).forEach((q, qi) => {
    const fs = document.createElement('fieldset');
    fs.className = 'q';
    fs.style.setProperty('--i', qi);
    fs.dataset.key = q.key;
    const lg = document.createElement('legend');
    lg.textContent = q.label;
    fs.appendChild(lg);
    q.options.forEach((opt) => {
      const lab = document.createElement('label');
      const inp = document.createElement('input');
      inp.type = 'radio';
      inp.name = `q${qi}`;
      inp.value = opt;
      inp.addEventListener('change', () => fs.classList.remove('is-missing'));
      lab.append(inp, document.createTextNode(opt));
      fs.appendChild(lab);
    });
    qBox.appendChild(fs);
  });
  modal.showModal();
}

function closeLead() {
  if (!modal.open) return;
  if (reduceMotion) { modal.close(); return; }
  modal.classList.add('is-closing');
  setTimeout(() => { modal.classList.remove('is-closing'); modal.close(); }, 280);
}

$$('[data-open-lead]').forEach((b) => b.addEventListener('click', () => openLead(b.dataset.openLead)));
$('[data-close]', modal).addEventListener('click', closeLead);
modal.addEventListener('click', (e) => { if (e.target === modal) closeLead(); });
modal.addEventListener('cancel', (e) => { e.preventDefault(); closeLead(); });

leadForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(leadForm);
  const sets = $$('.q', qBox);
  const answers = sets.map((fs, i) => fd.get(`q${i}`) || '');
  const missingField = [...leadForm.querySelectorAll('input[name="nome"], input[name="whatsapp"], input[name="email"]')].find((i) => !i.checkValidity());
  sets.forEach((fs, i) => fs.classList.toggle('is-missing', !answers[i]));
  if (missingField) { missingField.reportValidity(); return; }
  if (answers.some((a) => !a)) { leadError.hidden = false; sets.find((fs, i) => !answers[i]).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  leadError.hidden = true;

  const c = current;
  const nome = fd.get('nome'), whatsapp = fd.get('whatsapp'), email = fd.get('email');
  const [s, l, d, p, h] = answers;

  saveLead({
    source: c.title, nome, whatsapp, email, destino: c.title, pessoas: d,
    respostas: { 'Ciente do valor': s, Disponibilidade: l, 'Quantas pessoas': d, 'O que falta para comprar': p, 'Melhor horário': h },
  });

  const url = waLink([
    `*Interesse: ${c.title}*`,
    '',
    `Nome: ${nome}`,
    `WhatsApp: ${whatsapp}`,
    `E-mail: ${email}`,
    '',
    `1) Ciência do valor (${c.pricePerPerson} / casal ${c.priceCouple}): ${s}`,
    `2) Disponibilidade em ${c.travelDate}: ${l}`,
    `3) Quantas pessoas: ${d}`,
    `4) O que está faltando para comprar: ${p}`,
    `5) Melhor horário para ligação: ${h}`,
  ].join('\n'));

  reportConversion(url);
  window.open(url, '_blank');
  closeLead();
});

/* ---------- Formulário "Viagem personalizada" ---------- */
$('#custom-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const v = (k) => (fd.get(k) || '').toString();

  saveLead({
    source: 'Viagem personalizada', nome: v('nome'), whatsapp: v('whatsapp'), email: v('email'),
    destino: v('destino'), pessoas: v('pessoas'), crianca: v('crianca'), observacoes: v('observacoes'),
  });

  const url = waLink([
    '*Solicitação de viagem personalizada*',
    '',
    `Nome: ${v('nome')}`,
    `WhatsApp: ${v('whatsapp')}`,
    `E-mail: ${v('email')}`,
    `Destino de interesse: ${v('destino')}`,
    `Quantas pessoas: ${v('pessoas')}`,
    `Vai levar criança: ${v('crianca')}`,
    `Observações: ${v('observacoes') || '-'}`,
  ].join('\n'));

  reportConversion(url);
  window.open(url, '_blank');
});

/* ---------- Ano no rodapé ---------- */
$$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
