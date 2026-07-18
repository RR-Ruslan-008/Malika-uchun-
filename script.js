/* ==========================================================================
   MALIKAM — Premium Birthday Experience
   Vanilla JS. No external libraries. Optimized for low-end mobile devices.
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  0. CACHED DOM REFERENCES
   * ------------------------------------------------------------------ */
  const dom = {
    curtain:        document.getElementById('curtain'),
    canvas:         document.getElementById('ambient-canvas'),
    soundToggle:    document.getElementById('sound-toggle'),
    soundIcon:      document.getElementById('sound-icon'),
    music:          document.getElementById('bg-music'),
    progressWrap:   document.getElementById('progress-wrap'),
    progressText:   document.getElementById('progress-text'),
    progressFill:   document.getElementById('progress-fill'),
    fxLayer:        document.getElementById('fx-layer'),

    screenWelcome:  document.getElementById('screen-welcome'),
    line1:          document.getElementById('welcome-line-1'),
    line2:          document.getElementById('welcome-line-2'),
    line3:          document.getElementById('welcome-line-3'),
    btnStart:       document.getElementById('btn-start'),

    screenQuestion: document.getElementById('screen-question'),
    questionCard:   document.getElementById('question-card'),
    questionText:   document.getElementById('question-text'),
    btnYes:         document.getElementById('btn-yes'),
    btnNo:          document.getElementById('btn-no'),

    screenBlackout: document.getElementById('screen-blackout'),

    screenFinal:    document.getElementById('screen-final-question'),
    btnFinalYes:    document.getElementById('btn-final-yes'),
    btnFinalNo:     document.getElementById('btn-final-no'),

    screenBirthday: document.getElementById('screen-birthday'),
    typewriter:     document.getElementById('typewriter-text'),
    envelopeWrap:   document.getElementById('envelope-wrap'),
    envelope:       document.getElementById('envelope'),
    letterWrap:     document.getElementById('letter-wrap'),
    endingMessage:  document.getElementById('ending-message'),
    btnRestart:     document.getElementById('btn-restart'),
  };

  /* ------------------------------------------------------------------ *
   *  1. CONTENT
   * ------------------------------------------------------------------ */
  const QUESTIONS = [
    "🎂 Bugungi tug'ilgan kun siznikimi?",
    "😊 Malika, kayfiyatlar va ishlar a'lo darajadami?",
    "🤭 Meni taniysizmi?",
    "🥹 Kel, 3–4 yil ichidagi eng aziz bo'lgan xotiralarni eslaymiz.\n\nTayyormisan? ✨",
    "😅 Esingdami, birinchi marta senga atab xat yozib, she'ri bilan Asil orqali So'nggi qo'ng'iroqda berganim?\n\nO'shanda ham yuzma-yuz ko'rishishga yuragim betlamagandi. 🙈",
    "🎨 Undan keyin seni rasmingni chizib kitob orasiga qo'yganim.\n\n😅😂 Esingdami?",
    "🫠 Keyin Instagram'dan senga yozib she'rlar ham yuborardim.\n\nXotirangdami? 💌",
    "😂 Telegram'da sen bilan yaqinlashish uchun blocklasang ham qayta-qayta yozganim.\n\n😂😂 Eslayapsanmi?",
    "🍫 So'ng o'zimizcha shokolad qo'yganimiz.\n\n😅 O'shanda Bachala aytgandi.\n\nBu ham esingdami?",
    "📚 Ona tilidan tayyorlanib yurganingda har xil bahonalar qilib sen bilan yozishganim.\n\nBu ajoyib xotirani hech qachon unutmayman.\n\nSenchi? 😊",
    "🤭 So'ng yana blocklab, blockdan ochib, keyin seni botga chaqirganim.\n\nEhh...\n\n🙂 Yodingdami?",
    "😂 Keyin yana boshqa akkauntdan Telegram'da senga doston-doston xabarlar yozganimchi?\n\n😂😂 Esingdami?",
    "🥹 Va nihoyat...\n\n4 yil deganda o'z shijoatimni to'plab sen bilan yuzma-yuz gaplashganimiz.\n\n❤️ Xaaa...\n\nJuda ajoyib xotiralar edi.\n\nEslaysizmi MALIKAM? 🙃",
  ];

  const NO_ESCAPE_MESSAGES = [
    "🥺 Ishonching komilmi?",
    "😢 Nega yo'q?",
    "❤️ Yana bir bor o'ylab ko'r.",
    "🙃 Eeeeeyyy...",
  ];

  const BIRTHDAY_MESSAGE =
    "💖\n\nYuzingdan tabassum hech ham arimasin. 🙃\n" +
    "Har bir kuning baxt va quvonchga to'lsin.\n" +
    "Orzularing birin-ketin amalga oshsin.\n" +
    "Doimo kulib yur.\n" +
    "Bugungi kuning xuddi o'zing kabi chiroyli o'tsin.\n" +
    "Yana bir bor...\n" +
    "Tug'ilgan kuning muborak! ❤️";

  /* ------------------------------------------------------------------ *
   *  2. SCREEN MANAGER — fade / scale / blur transitions between panels
   * ------------------------------------------------------------------ */
  let activeScreen = null;

  function showScreen(nextScreen, { instant = false } = {}) {
    return new Promise((resolve) => {
      const prevScreen = activeScreen;

      if (prevScreen && prevScreen !== nextScreen) {
        prevScreen.classList.add('is-leaving');
        prevScreen.classList.remove('is-active');
        const cleanupPrev = () => {
          prevScreen.hidden = true;
          prevScreen.classList.remove('is-leaving');
        };
        if (instant) cleanupPrev();
        else setTimeout(cleanupPrev, 550);
      }

      nextScreen.hidden = false;
      // Force reflow so the transition reliably triggers
      void nextScreen.offsetWidth;
      requestAnimationFrame(() => {
        nextScreen.classList.add('is-active');
      });

      activeScreen = nextScreen;
      setTimeout(resolve, instant ? 0 : 560);
    });
  }

  /* ------------------------------------------------------------------ *
   *  3. AMBIENT BACKGROUND PARTICLES (canvas, GPU-friendly, low count)
   * ------------------------------------------------------------------ */
  const AmbientParticles = (() => {
    const ctx = dom.canvas.getContext('2d');
    let particles = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let running = false;

    const GLYPHS = {
      heart:   ['❤️', '💕', '💗'],
      sparkle: ['✨'],
      petal:   ['🌸'],
    };
    const PARTICLE_COUNT = 22; // kept low for battery/CPU friendliness

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      dom.canvas.width = width * dpr;
      dom.canvas.height = height * dpr;
      dom.canvas.style.width = width + 'px';
      dom.canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeParticle() {
      const kinds = ['heart', 'sparkle', 'petal'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const glyphSet = GLYPHS[kind];
      return {
        glyph: glyphSet[Math.floor(Math.random() * glyphSet.length)],
        x: Math.random() * width,
        y: Math.random() * height,
        size: 10 + Math.random() * 16,
        speed: 6 + Math.random() * 14, // px per second, slow & calm
        drift: (Math.random() - 0.5) * 10,
        opacity: 0.25 + Math.random() * 0.45,
        rotation: (Math.random() - 0.5) * 0.6,
        rotationSpeed: (Math.random() - 0.5) * 0.15,
      };
    }

    function init() {
      resize();
      particles = Array.from({ length: PARTICLE_COUNT }, makeParticle);
    }

    let lastTime = 0;
    function tick(time) {
      if (!running) return;
      const delta = Math.min((time - lastTime) / 1000, 0.1) || 0;
      lastTime = time;

      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.y -= p.speed * delta;
        p.x += p.drift * delta;
        p.rotation += p.rotationSpeed * delta;

        if (p.y < -30) {
          p.y = height + 30;
          p.x = Math.random() * width;
        }
        if (p.x < -30) p.x = width + 30;
        if (p.x > width + 30) p.x = -30;

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.font = `${p.size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.glyph, 0, 0);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (running) return;
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    }

    window.addEventListener('resize', () => {
      resize();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });

    return { init, start, stop };
  })();

  /* ------------------------------------------------------------------ *
   *  4. BURST FX — hearts / sparkles / confetti / balloons
   *     Pure CSS-driven, self-cleaning DOM particles (no rAF loop needed)
   * ------------------------------------------------------------------ */
  function spawnFx(el, durationMs) {
    dom.fxLayer.appendChild(el);
    const cleanup = () => el.remove();
    el.addEventListener('animationend', cleanup, { once: true });
    // Safety net in case animationend doesn't fire (e.g. tab backgrounded)
    setTimeout(cleanup, durationMs + 400);
  }

  function heartBurst(originX, originY, count = 14) {
    const emojis = ['❤️', '💖', '💕', '💗', '✨', '😍'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'fx-particle';
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];

      const angle = Math.random() * Math.PI * 2;
      const distance = 70 + Math.random() * 160;
      const endX = Math.cos(angle) * distance;
      const endY = Math.sin(angle) * distance - 40; // slight upward bias
      const scale = 0.6 + Math.random() * 1.1;
      const rotate = (Math.random() - 0.5) * 260;
      const duration = 700 + Math.random() * 500;

      el.style.left = originX + 'px';
      el.style.top = originY + 'px';
      el.style.fontSize = (14 + Math.random() * 14) + 'px';
      el.style.setProperty('--fx-end-transform',
        `translate(${endX}px, ${endY}px) scale(${scale}) rotate(${rotate}deg)`);
      el.style.animation = `fxBurst ${duration}ms forwards`;

      spawnFx(el, duration);
    }
  }

  function confettiBurst(count = 26) {
    const colors = ['#ffb6c1', '#f8c8dc', '#e9d5ff', '#ffe5d4', '#f3d9a4', '#ffffff'];
    const vw = window.innerWidth;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'fx-particle';
      el.style.left = (Math.random() * vw) + 'px';
      el.style.top = '-16px';
      el.style.width = '8px';
      el.style.height = '14px';
      el.style.display = 'inline-block';
      el.style.background = colors[Math.floor(Math.random() * colors.length)];
      el.style.borderRadius = '2px';

      const fall = window.innerHeight + 60;
      const rotate = 200 + Math.random() * 500;
      const duration = 1800 + Math.random() * 1400;

      el.style.setProperty('--fx-fall-distance', fall + 'px');
      el.style.setProperty('--fx-rotate', rotate + 'deg');
      el.style.animation = `fxFallConfetti ${duration}ms linear forwards`;

      spawnFx(el, duration);
    }
  }

  function balloonBurst(count = 8) {
    const emojis = ['🎈', '🎈', '🎈'];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'fx-particle';
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      el.style.left = (Math.random() * vw * 0.8 + vw * 0.1) + 'px';
      el.style.top = vh + 'px';
      el.style.fontSize = (30 + Math.random() * 18) + 'px';

      const rise = vh + 120;
      const drift = (Math.random() - 0.5) * 120;
      const duration = 2600 + Math.random() * 1200;

      el.style.setProperty('--fx-rise-distance', -rise + 'px');
      el.style.setProperty('--fx-drift', drift + 'px');
      el.style.animation = `fxRiseBalloon ${duration}ms ease-in forwards`;

      spawnFx(el, duration);
    }
  }

  function grandCelebration() {
    // Elegant, layered celebration lasting ~2.5s — never chaotic
    confettiBurst(30);
    balloonBurst(7);
    heartBurst(window.innerWidth / 2, window.innerHeight / 2, 22);
    setTimeout(() => heartBurst(window.innerWidth * 0.3, window.innerHeight * 0.6, 12), 400);
    setTimeout(() => heartBurst(window.innerWidth * 0.7, window.innerHeight * 0.6, 12), 800);
    setTimeout(() => confettiBurst(18), 1000);
  }

  /* ------------------------------------------------------------------ *
   *  5. MUSIC CONTROL — smooth fade in/out, persists across screens
   * ------------------------------------------------------------------ */
  const Music = (() => {
    const TARGET_VOLUME = 0.22;
    let muted = false;
    let fadeInterval = null;

    function fadeTo(target, duration = 600) {
      clearInterval(fadeInterval);
      const steps = 20;
      const stepTime = duration / steps;
      const startVol = dom.music.volume;
      const delta = (target - startVol) / steps;
      let i = 0;
      fadeInterval = setInterval(() => {
        i++;
        dom.music.volume = Math.max(0, Math.min(1, startVol + delta * i));
        if (i >= steps) clearInterval(fadeInterval);
      }, stepTime);
    }

    function start() {
      dom.music.volume = 0;
      const playPromise = dom.music.play();
      if (playPromise && playPromise.catch) {
        playPromise.then(() => fadeTo(TARGET_VOLUME, 900)).catch(() => {
          // Autoplay blocked or file missing — fail silently, UX unaffected
        });
      }
    }

    function toggle() {
      muted = !muted;
      if (muted) {
        fadeTo(0, 350);
      } else {
        fadeTo(TARGET_VOLUME, 350);
      }
      dom.soundIcon.textContent = muted ? '🔇' : '🔊';
      return muted;
    }

    return { start, toggle };
  })();

  dom.soundToggle.addEventListener('click', () => Music.toggle());

  /* ------------------------------------------------------------------ *
   *  6. BUTTON MICRO-INTERACTIONS — ripple + heart particles on tap
   * ------------------------------------------------------------------ */
  function attachRipple(button) {
    button.addEventListener('pointerdown', (e) => {
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height) * 1.4;
      const x = (e.clientX ?? rect.left + rect.width / 2) - rect.left - size / 2;
      const y = (e.clientY ?? rect.top + rect.height / 2) - rect.top - size / 2;
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      button.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });
  }
  [dom.btnStart, dom.btnYes, dom.btnNo, dom.btnFinalYes, dom.btnFinalNo, dom.btnRestart]
    .forEach((btn) => btn && attachRipple(btn));

  /* ------------------------------------------------------------------ *
   *  7. "NO" BUTTON ESCAPE BEHAVIOR — shared by every question screen
   * ------------------------------------------------------------------ */
  function createNoButtonController(button, cardEl) {
    let counter = 0;
    let messageTimeout = null;
    const message = document.createElement('div');
    message.className = 'no-escape-message';
    message.style.cssText = [
      'position:fixed', 'top:96px', 'left:50%', 'transform:translateX(-50%)',
      'z-index:25', 'padding:8px 18px', 'border-radius:999px',
      'background:rgba(255,255,255,0.7)', 'backdrop-filter:blur(8px)',
      'font-size:14px', 'font-weight:600', 'color:#5b4a55',
      'opacity:0', 'transition:opacity 300ms ease', 'pointer-events:none',
      'white-space:nowrap',
    ].join(';');
    document.body.appendChild(message);

    function showMessage(text) {
      clearTimeout(messageTimeout);
      message.textContent = text;
      message.style.opacity = '1';
      messageTimeout = setTimeout(() => { message.style.opacity = '0'; }, 1200);
    }

    function escape() {
      counter += 1;
      const msgIndex = Math.min(counter, NO_ESCAPE_MESSAGES.length) - 1;
      showMessage(NO_ESCAPE_MESSAGES[msgIndex]);
      if (counter >= NO_ESCAPE_MESSAGES.length) {
        button.classList.add('is-faded');
      }
      moveToRandomPosition();
    }

    function moveToRandomPosition() {
      const btnRect = button.getBoundingClientRect();
      const margin = 16;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardRect = cardEl.getBoundingClientRect();

      // Build a pool of safe zones around the card, then pick randomly —
      // guarantees the button stays visible without ever covering the card.
      const zones = [];
      if (cardRect.top - margin - btnRect.height > margin) {
        zones.push({ minX: margin, maxX: vw - btnRect.width - margin, minY: margin, maxY: cardRect.top - margin - btnRect.height });
      }
      if (vh - (cardRect.bottom + margin) - btnRect.height > margin) {
        zones.push({ minX: margin, maxX: vw - btnRect.width - margin, minY: cardRect.bottom + margin, maxY: vh - margin - btnRect.height });
      }
      if (cardRect.left - margin - btnRect.width > margin) {
        zones.push({ minX: margin, maxX: cardRect.left - margin - btnRect.width, minY: margin, maxY: vh - margin - btnRect.height });
      }
      if (vw - (cardRect.right + margin) - btnRect.width > margin) {
        zones.push({ minX: cardRect.right + margin, maxX: vw - margin - btnRect.width, minY: margin, maxY: vh - margin - btnRect.height });
      }

      let x, y;
      if (zones.length > 0) {
        const zone = zones[Math.floor(Math.random() * zones.length)];
        x = zone.minX + Math.random() * Math.max(1, zone.maxX - zone.minX);
        y = zone.minY + Math.random() * Math.max(1, zone.maxY - zone.minY);
      } else {
        // Fallback for very small viewports: clamp to visible corners
        x = margin + Math.random() * Math.max(1, vw - btnRect.width - margin * 2);
        y = margin + Math.random() * Math.max(1, vh - btnRect.height - margin * 2);
      }

      button.style.position = 'fixed';
      button.style.left = x + 'px';
      button.style.top = y + 'px';
      button.style.transition = 'left 380ms cubic-bezier(0.22,1,0.36,1), top 380ms cubic-bezier(0.22,1,0.36,1)';
    }

    function reset() {
      counter = 0;
      clearTimeout(messageTimeout);
      message.style.opacity = '0';
      button.classList.remove('is-faded');
      button.style.position = '';
      button.style.left = '';
      button.style.top = '';
      button.style.transition = '';
    }

    button.addEventListener('click', escape);
    return { reset };
  }

  const noButtonMain = createNoButtonController(dom.btnNo, dom.questionCard);
  const noButtonFinal = createNoButtonController(dom.btnFinalNo, dom.screenFinal.querySelector('.question-card'));

  /* ------------------------------------------------------------------ *
   *  8. QUESTION FLOW ENGINE
   * ------------------------------------------------------------------ */
  let currentQuestionIndex = 0;
  let awaitingTransition = false;

  function renderQuestion(index) {
    dom.questionText.textContent = QUESTIONS[index];
    dom.progressText.textContent = `${index + 1} / ${QUESTIONS.length}`;
    const pct = ((index + 1) / QUESTIONS.length) * 100;
    dom.progressFill.style.width = pct + '%';
    noButtonMain.reset();
  }

  function handleYes() {
    if (awaitingTransition) return;
    awaitingTransition = true;

    dom.btnYes.classList.add('is-pressed');
    const rect = dom.btnYes.getBoundingClientRect();
    heartBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);

    setTimeout(async () => {
      dom.btnYes.classList.remove('is-pressed');
      currentQuestionIndex += 1;
      if (currentQuestionIndex < QUESTIONS.length) {
        renderQuestion(currentQuestionIndex);
        awaitingTransition = false;
      } else {
        await runMidStorySequence();
        awaitingTransition = false;
      }
    }, 1000);
  }

  async function runMidStorySequence() {
    await showScreen(dom.screenBlackout);
    await wait(1000);
    // text is already visible via CSS fade-in animation on screen show
    await wait(2000);
    await showScreen(dom.screenFinal);
  }

  function handleFinalYes() {
    if (awaitingTransition) return;
    awaitingTransition = true;
    dom.btnFinalYes.classList.add('is-pressed');
    grandCelebration();

    setTimeout(async () => {
      await showScreen(dom.screenBirthday);
      startBirthdaySequence();
      awaitingTransition = false;
    }, 2600);
  }

  dom.btnYes.addEventListener('click', handleYes);
  dom.btnFinalYes.addEventListener('click', handleFinalYes);

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /* ------------------------------------------------------------------ *
   *  9. BIRTHDAY PAGE — typewriter, envelope reveal, ending
   * ------------------------------------------------------------------ */
  let typewriterTimer = null;

  function typeWriter(text, el, speedMs = 34) {
    return new Promise((resolve) => {
      el.textContent = '';
      let i = 0;
      const cursor = document.createElement('span');
      cursor.className = 'cursor';

      function step() {
        if (i <= text.length) {
          el.textContent = text.slice(0, i);
          el.appendChild(cursor);
          i++;
          typewriterTimer = setTimeout(step, speedMs);
        } else {
          cursor.remove();
          resolve();
        }
      }
      step();
    });
  }

  async function startBirthdaySequence() {
    dom.typewriter.textContent = '';
    dom.envelopeWrap.hidden = true;
    dom.letterWrap.hidden = true;
    dom.endingMessage.hidden = true;
    dom.btnRestart.hidden = true;

    await wait(400);
    await typeWriter(BIRTHDAY_MESSAGE, dom.typewriter);
    await wait(2000);
    dom.envelopeWrap.hidden = false;
  }

  dom.envelope.addEventListener('click', async () => {
    dom.envelope.classList.add('is-opening');
    await wait(600);
    dom.envelopeWrap.hidden = true;
    dom.letterWrap.hidden = false;
    heartBurst(window.innerWidth / 2, window.innerHeight * 0.35, 10);

    await wait(1800);
    dom.endingMessage.hidden = false;
    await wait(900);
    dom.btnRestart.hidden = false;
  });

  /* ------------------------------------------------------------------ *
   *  10. RESTART
   * ------------------------------------------------------------------ */
  dom.btnRestart.addEventListener('click', async () => {
    clearTimeout(typewriterTimer);
    currentQuestionIndex = 0;
    dom.envelope.classList.remove('is-opening');
    noButtonMain.reset();
    noButtonFinal.reset();
    await showScreen(dom.screenWelcome);
    // Welcome lines were already revealed once; keep them visible on restart
  });

  /* ------------------------------------------------------------------ *
   *  11. WELCOME SEQUENCE
   * ------------------------------------------------------------------ */
  function playWelcomeSequence() {
    setTimeout(() => dom.line1.classList.add('is-shown'), 150);
    setTimeout(() => dom.line2.classList.add('is-shown'), 1150);
    setTimeout(() => dom.line3.classList.add('is-shown'), 2350);
  }

  dom.btnStart.addEventListener('click', async () => {
    Music.start();
    dom.progressWrap.hidden = false;
    renderQuestion(0);
    await showScreen(dom.screenQuestion);
  });

  /* ------------------------------------------------------------------ *
   *  12. BOOT SEQUENCE
   * ------------------------------------------------------------------ */
  function boot() {
    AmbientParticles.init();
    AmbientParticles.start();

    activeScreen = dom.screenWelcome;
    dom.screenWelcome.hidden = false;

    setTimeout(() => {
      dom.curtain.classList.add('is-hidden');
      requestAnimationFrame(() => dom.screenWelcome.classList.add('is-active'));
      playWelcomeSequence();
    }, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
