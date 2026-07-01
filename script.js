/* ═══════════════════════════════════════════════════
   VAIDYA — AYURVEDA WELLNESS CENTRE
   Premium JavaScript
═══════════════════════════════════════════════════ */

'use strict';

/* ── Globals ── */
const RAF = requestAnimationFrame;
let mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let follower = { x: mouse.x, y: mouse.y };

/* ══════════════════════════════════
   1. SMOOTH SCROLL (Lenis-style)
══════════════════════════════════ */
class SmoothScroll {
  constructor() {
    this.current = 0;
    this.target = 0;
    this.ease = 0.085;
    this.on = false;
    this.init();
  }
  init() {
    // Use native smooth scroll via CSS for simplicity + performance
    document.documentElement.style.scrollBehavior = 'smooth';
  }
  get scrollY() { return window.scrollY; }
}
const smoothScroll = new SmoothScroll();

/* ══════════════════════════════════
   2. CURSOR
══════════════════════════════════ */
const cursor = document.getElementById('cursor');
const cursorFollower = document.getElementById('cursorFollower');

document.addEventListener('mousemove', e => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  cursor.style.left = e.clientX + 'px';
  cursor.style.top = e.clientY + 'px';
});

function animateFollower() {
  follower.x += (mouse.x - follower.x) * 0.12;
  follower.y += (mouse.y - follower.y) * 0.12;
  cursorFollower.style.left = follower.x + 'px';
  cursorFollower.style.top = follower.y + 'px';
  RAF(animateFollower);
}
animateFollower();

/* ══════════════════════════════════
   3. SCROLL PROGRESS
══════════════════════════════════ */
const progressBar = document.getElementById('scrollProgress');
window.addEventListener('scroll', () => {
  const pct = window.scrollY / (document.body.scrollHeight - window.innerHeight) * 100;
  progressBar.style.width = pct + '%';
}, { passive: true });

/* ══════════════════════════════════
   4. NAVBAR
══════════════════════════════════ */
const navbar = document.getElementById('navbar');
const menuBtn = document.getElementById('menuBtn');
const mobileMenu = document.getElementById('mobileMenu');
let menuOpen = false;

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

menuBtn.addEventListener('click', () => {
  menuOpen = !menuOpen;
  mobileMenu.classList.toggle('open', menuOpen);
  menuBtn.querySelector('span:first-child').style.transform = menuOpen ? 'rotate(45deg) translate(4px, 4px)' : '';
  menuBtn.querySelector('span:last-child').style.transform = menuOpen ? 'rotate(-45deg) translate(4px, -4px)' : '';
});

document.querySelectorAll('.mobile-nav-link').forEach(link => {
  link.addEventListener('click', () => {
    menuOpen = false;
    mobileMenu.classList.remove('open');
    menuBtn.querySelector('span:first-child').style.transform = '';
    menuBtn.querySelector('span:last-child').style.transform = '';
  });
});

/* ══════════════════════════════════
   5. HERO HEADLINE SPLIT
══════════════════════════════════ */
document.querySelectorAll('.hero-headline .split-line, .booking-title .split-line').forEach(line => {
  const text = line.textContent;
  line.innerHTML = `<span class="word-inner">${text}</span>`;
});

/* ══════════════════════════════════
   6. HERO WebGL CANVAS
══════════════════════════════════ */
(function initHeroCanvas() {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return;

  function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  window.addEventListener('resize', resize);

  const vsrc = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0, 1); }
  `;
  const fsrc = `
    precision mediump float;
    uniform float u_time;
    uniform vec2 u_res;
    uniform vec2 u_mouse;

    float noise(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float smoothNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = noise(i), b = noise(i + vec2(1,0));
      float c = noise(i + vec2(0,1)), d = noise(i + vec2(1,1));
      return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, amp = 0.5;
      for (int i = 0; i < 5; i++) {
        v += smoothNoise(p) * amp;
        p = p * 2.0 + vec2(1.7, 9.2);
        amp *= 0.5;
      }
      return v;
    }
    void main() {
      vec2 uv = gl_FragCoord.xy / u_res;
      vec2 m = u_mouse / u_res;
      float t = u_time * 0.18;

      vec2 p = uv * 3.0;
      p += vec2(t * 0.3, t * 0.15);

      float n1 = fbm(p + fbm(p + fbm(p)));
      float n2 = fbm(p + vec2(3.0, 1.7) + t * 0.1);

      float dist = length(uv - m) * 2.0;
      float ripple = sin(dist * 12.0 - t * 3.0) * 0.05 / (dist + 0.3);

      float final = n1 * 0.6 + n2 * 0.4 + ripple;

      vec3 c1 = vec3(0.055, 0.23, 0.18);
      vec3 c2 = vec3(0.1, 0.36, 0.26);
      vec3 c3 = vec3(0.79, 0.66, 0.3);

      vec3 col = mix(c1, c2, final);
      col = mix(col, c3, pow(final, 3.0) * 0.4);

      gl_FragColor = vec4(col, 0.7);
    }
  `;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsrc));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsrc));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uRes  = gl.getUniformLocation(prog, 'u_res');
  const uMouse = gl.getUniformLocation(prog, 'u_mouse');

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  let start = performance.now();
  (function render() {
    const t = (performance.now() - start) / 1000;
    gl.uniform1f(uTime, t);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uMouse, mouse.x, canvas.height - mouse.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    RAF(render);
  })();
})();

/* ══════════════════════════════════
   7. HERO PARTICLES
══════════════════════════════════ */
(function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  const count = 25;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 4 + 2;
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      width: ${size}px;
      height: ${size}px;
      animation-duration: ${Math.random() * 15 + 10}s;
      animation-delay: ${Math.random() * -20}s;
      opacity: ${Math.random() * 0.6 + 0.2};
    `;
    container.appendChild(p);
  }
})();

/* ══════════════════════════════════
   8. PHILOSOPHY SCROLL REVEAL (61 frames)
══════════════════════════════════ */
(function initPhilosophyCanvas() {
  const section = document.querySelector('.philosophy');
  const canvas = document.getElementById('philosophyCanvas');
  const counterEl = document.getElementById('frameCounter');
  const scrollSpace = document.querySelector('.philosophy-scroll-space');
  const textLeft = document.querySelector('.philosophy-text--left');
  const textRight = document.querySelector('.philosophy-text--right');
  if (!canvas || !section || !scrollSpace) return;

  const ctx = canvas.getContext('2d');
  const TOTAL = 61;
  const images = [];
  let loaded = 0;
  let currentFrame = 0;

  function pad(n) { return String(n).padStart(3, '0'); }

  function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    drawFrame(currentFrame);
  }

  function drawFrame(idx) {
    const img = images[idx];
    if (!img || !img.complete) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const x = (canvas.width - w) / 2;
    const y = (canvas.height - h) / 2;
    ctx.drawImage(img, x, y, w, h);
    if (counterEl) counterEl.textContent = String(idx + 1).padStart(2, '0');
  }

  // Preload all frames
  for (let i = 1; i <= TOTAL; i++) {
    const img = new Image();
    img.src = `Scroll reveal section/ezgif-frame-${pad(i)}.jpg`;
    img.onload = () => {
      loaded++;
      if (loaded === 1) { resize(); drawFrame(0); }
    };
    images.push(img);
  }

  window.addEventListener('resize', resize);

  // Scroll-driven frame sequencing
  function onScroll() {
    const stickyTop = section.offsetTop;
    const spaceHeight = scrollSpace.offsetHeight;
    const scrolled = window.scrollY - stickyTop;
    const progress = Math.max(0, Math.min(1, scrolled / spaceHeight));

    // Slide text out as scroll progresses
    const slideAmt = progress * 120;
    if (textLeft) textLeft.style.transform = `translateX(${-slideAmt}px)`;
    if (textRight) textRight.style.transform = `translateX(${slideAmt}px)`;
    const opacity = 1 - progress * 1.4;
    if (textLeft) textLeft.style.opacity = Math.max(0, opacity);
    if (textRight) textRight.style.opacity = Math.max(0, opacity);

    const frameIdx = Math.min(TOTAL - 1, Math.floor(progress * TOTAL));
    if (frameIdx !== currentFrame) {
      currentFrame = frameIdx;
      drawFrame(currentFrame);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  resize();
})();

/* ══════════════════════════════════
   9. INTERSECTION OBSERVER — REVEALS
══════════════════════════════════ */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const delay = el.dataset.delay ? parseInt(el.dataset.delay) : (el.dataset.index ? parseInt(el.dataset.index) * 80 : 0);
      setTimeout(() => el.classList.add('visible'), delay);
      revealObserver.unobserve(el);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

document.querySelectorAll('.reveal-up, .reveal-card, .reveal-item, .reveal-gallery, .reveal-doctor, .reveal-step').forEach(el => {
  revealObserver.observe(el);
});

/* ══════════════════════════════════
   10. COUNTER ANIMATION
══════════════════════════════════ */
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-num[data-count]').forEach(el => counterObserver.observe(el));

function animateCounter(el) {
  const target = parseInt(el.dataset.count);
  const duration = 1800;
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target).toLocaleString();
    if (progress < 1) RAF(step);
  }
  RAF(step);
}

/* ══════════════════════════════════
   11. JOURNEY TIMELINE
══════════════════════════════════ */
(function initJourneyTimeline() {
  const section = document.querySelector('.journey');
  const lineFill = document.getElementById('journeyLineFill');
  const steps = document.querySelectorAll('.journey-step');
  if (!section || !lineFill) return;

  window.addEventListener('scroll', () => {
    const rect = section.getBoundingClientRect();
    const sectionH = section.offsetHeight;
    const progress = Math.max(0, Math.min(1, (-rect.top + window.innerHeight * 0.4) / sectionH));
    lineFill.style.height = (progress * 100) + '%';

    steps.forEach((step, i) => {
      const stepRect = step.getBoundingClientRect();
      if (stepRect.top < window.innerHeight * 0.7) {
        step.classList.add('visible');
      }
    });
  }, { passive: true });
})();

/* ══════════════════════════════════
   12. TESTIMONIALS CAROUSEL
══════════════════════════════════ */
(function initTestimonials() {
  const track = document.getElementById('testiTrack');
  const prevBtn = document.getElementById('testiPrev');
  const nextBtn = document.getElementById('testiNext');
  const dotsContainer = document.getElementById('testiDots');
  if (!track) return;

  const cards = track.querySelectorAll('.testi-card');
  const total = cards.length;
  let current = 0;
  let autoTimer;

  // Build dots
  cards.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'testi-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', `Testimonial ${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    dotsContainer.appendChild(dot);
  });

  function goTo(idx) {
    current = (idx + total) % total;
    const cardW = cards[0].offsetWidth + 24; // gap
    track.style.transform = `translateX(-${current * cardW}px)`;
    dotsContainer.querySelectorAll('.testi-dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
    });
  }

  prevBtn?.addEventListener('click', () => { goTo(current - 1); resetAuto(); });
  nextBtn?.addEventListener('click', () => { goTo(current + 1); resetAuto(); });

  function resetAuto() {
    clearInterval(autoTimer);
    autoTimer = setInterval(() => goTo(current + 1), 5000);
  }
  autoTimer = setInterval(() => goTo(current + 1), 5000);

  window.addEventListener('resize', () => goTo(current));
})();

/* ══════════════════════════════════
   13. MAGNETIC BUTTONS
══════════════════════════════════ */
document.querySelectorAll('.magnetic').forEach(el => {
  el.addEventListener('mousemove', e => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) * 0.35;
    const dy = (e.clientY - cy) * 0.35;
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  el.addEventListener('mouseleave', () => {
    el.style.transform = '';
  });
});

/* ══════════════════════════════════
   14. BOOKING CANVAS (Particles WebGL)
══════════════════════════════════ */
(function initBookingCanvas() {
  const canvas = document.getElementById('bookingCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }
  resize();
  window.addEventListener('resize', () => { resize(); initParts(); });

  function initParts() {
    particles = [];
    const n = Math.floor(canvas.width * canvas.height / 8000);
    for (let i = 0; i < n; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.5 + 0.5,
        dx: (Math.random() - 0.5) * 0.4,
        dy: (Math.random() - 0.5) * 0.4,
        a: Math.random() * 0.6 + 0.1
      });
    }
  }
  initParts();

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.dx; p.y += p.dy;
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201, 168, 76, ${p.a})`;
      ctx.fill();
    });

    // Draw connections
    particles.forEach((p, i) => {
      particles.slice(i + 1).forEach(q => {
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(201, 168, 76, ${(1 - dist / 120) * 0.15})`;
          ctx.stroke();
        }
      });
    });
    RAF(render);
  }
  render();

  // Booking reveals
  const bookingObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        document.querySelector('.booking-eyebrow')?.classList.add('visible');
      }
    });
  }, { threshold: 0.3 });
  const bookingSection = document.getElementById('booking');
  if (bookingSection) bookingObserver.observe(bookingSection);
})();

/* ══════════════════════════════════
   15. PARALLAX — KERALA LAYER
══════════════════════════════════ */
window.addEventListener('scroll', () => {
  const kerala = document.querySelector('.kerala');
  if (!kerala) return;
  const rect = kerala.getBoundingClientRect();
  const progress = -rect.top / window.innerHeight;
  const mist = kerala.querySelector('.kerala-mist');
  if (mist) mist.style.transform = `translateY(${progress * -30}px)`;
}, { passive: true });

/* ══════════════════════════════════
   16. ACTIVE NAV LINKS
══════════════════════════════════ */
(function initActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const id = e.target.id;
        navLinks.forEach(l => {
          l.classList.toggle('active', l.getAttribute('href') === `#${id}`);
        });
      }
    });
  }, { threshold: 0.3 });

  sections.forEach(s => obs.observe(s));
})();

/* ══════════════════════════════════
   17. PAGE LOAD ANIMATION
══════════════════════════════════ */
window.addEventListener('load', () => {
  document.body.style.opacity = '1';

  // Stagger philosophy stats
  document.querySelectorAll('.phil-stat').forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(16px)';
    el.style.transition = `opacity .6s ${0.1 + i * 0.1}s, transform .6s ${0.1 + i * 0.1}s`;
  });

  const philObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        document.querySelectorAll('.phil-stat').forEach(el => {
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';
        });
        philObserver.disconnect();
      }
    });
  }, { threshold: 0.4 });

  const philSection = document.querySelector('.philosophy');
  if (philSection) philObserver.observe(philSection);
});

/* ══════════════════════════════════
   18. THERAPY CARDS 3D TILT
══════════════════════════════════ */
document.querySelectorAll('.therapy-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rx = (e.clientY - cy) / rect.height * -12;
    const ry = (e.clientX - cx) / rect.width * 12;
    card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-8px)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});

/* ══════════════════════════════════
   19. HORIZONTAL SCROLL — GALLERY touch
══════════════════════════════════ */
(function initGalleryDrag() {
  const masonry = document.getElementById('galleryMasonry');
  if (!masonry) return;
  // Gallery is CSS grid — touch drag on mobile
  let isDown = false, startX, scrollLeft;
  masonry.addEventListener('mousedown', e => {
    isDown = true; startX = e.pageX - masonry.offsetLeft;
    scrollLeft = masonry.scrollLeft;
  });
  masonry.addEventListener('mouseleave', () => isDown = false);
  masonry.addEventListener('mouseup', () => isDown = false);
  masonry.addEventListener('mousemove', e => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - masonry.offsetLeft;
    masonry.scrollLeft = scrollLeft - (x - startX) * 1.5;
  });
})();

/* ══════════════════════════════════
   20. FOOTER NEWSLETTER
══════════════════════════════════ */
document.querySelector('.newsletter-form')?.addEventListener('submit', e => {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  const input = e.target.querySelector('input');
  if (input.value && input.value.includes('@')) {
    btn.textContent = '✓ Subscribed';
    btn.style.background = '#5A7A5E';
    input.value = '';
    setTimeout(() => {
      btn.textContent = 'Subscribe';
      btn.style.background = '';
    }, 3000);
  }
});

console.log('%c✦ Vaidya Wellness', 'font-size:20px;color:#C9A84C;font-family:Georgia,serif');
console.log('%cDesigned with intention. Built with care.', 'color:#5A7A5E');
