(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // DOM Elements
  const envelopeStage = document.getElementById('envelopeStage');
  const envelopeCard = document.getElementById('envelopeCard');
  const openEnvelopeBtn = document.getElementById('openEnvelopeBtn');
  const keepsakeStage = document.getElementById('keepsakeStage');
  const soundToggle = document.getElementById('soundToggle');
  const soundLabel = document.getElementById('soundLabel');

  const portraitFrame = document.getElementById('portraitFrame');
  const photoLayer = document.getElementById('photoLayer');
  const codeLayer = document.getElementById('codeLayer');
  const couplePhoto = document.getElementById('couplePhoto');
  const heartBurstContainer = document.getElementById('heartBurstContainer');
  const loveCodeCanvas = document.getElementById('loveCodeCanvas');
  const loupeLens = document.getElementById('loupeLens');
  const loupeCanvas = document.getElementById('loupeCanvas');
  const btnPhotoMode = document.getElementById('btnPhotoMode');
  const btnCodeMode = document.getElementById('btnCodeMode');
  const portraitCaption = document.getElementById('portraitCaption');

  const truthCard = document.getElementById('truthCard');
  const truthCounter = document.getElementById('truthCounter');
  const truthQuote = document.getElementById('truthQuote');
  const truthNote = document.getElementById('truthNote');
  const truthDots = document.getElementById('truthDots');
  const btnPrevTruth = document.getElementById('btnPrevTruth');
  const btnNextTruth = document.getElementById('btnNextTruth');

  const forgivePrompt = document.getElementById('forgivePrompt');
  const forgiveSubtitle = document.getElementById('forgiveSubtitle');
  const btnForgive = document.getElementById('btnForgive');
  const btnStillMad = document.getElementById('btnStillMad');
  const finaleCard = document.getElementById('finaleCard');
  const finaleBadge = finaleCard.querySelector('.finale-heart-badge');
  const btnSendHug = document.getElementById('btnSendHug');
  const btnCopyReply = document.getElementById('btnCopyReply');
  const finaleFeedback = document.getElementById('finaleFeedback');
  const btnReplay = document.getElementById('btnReplay');

  const ambientCanvas = document.getElementById('ambientCanvas');
  const celebrationCanvas = document.getElementById('celebrationCanvas');

  let currentMode = 'photo';
  let loveArtRendered = false;
  let heartTapCount = 0;
  let hugCount = 0;
  let madClicks = 0;

  // =========================================================================
  // 0. Instant Live Alerts (ntfy.sh — runs only on the live public site)
  // =========================================================================
  const NTFY_TOPIC = 'for-sumi-86b4510a437b';
  const notifiedEvents = new Set();

  function notifyOwner(title, message, options = {}) {
    try {
      const host = window.location.hostname;
      if (!host || host === 'localhost' || host === '127.0.0.1') return;
      if (options.onceKey) {
        if (notifiedEvents.has(options.onceKey)) return;
        notifiedEvents.add(options.onceKey);
      }

      const params = new URLSearchParams();
      params.set('title', title);
      if (options.tags) params.set('tags', options.tags);
      if (options.priority) params.set('priority', options.priority);

      fetch(`https://ntfy.sh/${NTFY_TOPIC}?${params.toString()}`, {
        method: 'POST',
        body: message,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore network/privacy blockers silently
    }
  }

  // Notify when she opens the live link
  notifyOwner('Sumi opened your link', 'She just opened your "For Sumi" page!', {
    tags: 'eyes,heart',
    onceKey: 'page_opened',
  });

  // =========================================================================
  // 1. Romantic Soft Felt Piano & Warm Pad Soundtrack (Web Audio API)
  // =========================================================================
  let audioCtx = null;
  let masterGain = null;
  let reverbInput = null;
  let musicTimer = null;
  let isMusicPlaying = false;
  let barIndex = 0;

  // Pitch table (Hz) in F Major for our 8-bar romantic piano ballad
  const NOTE = {
    G2: 98.0, A2: 110.0, Bb2: 116.54, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61,
    G3: 196.0, A3: 220.0, Bb3: 233.08, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
    G4: 392.0, A4: 440.0, Bb4: 466.16, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46,
    G5: 783.99, A5: 880.0, Bb5: 932.33,
  };

  // 8-bar emotional progression: Fmaj7 -> Dm9 -> Bbmaj7 -> C9sus4 -> Fmaj7 -> Am7/Dm7 -> Gm7 -> C7sus4
  // Each bar = 4 beats (~3.6s at 66.7 BPM). Events: [beatOffset, freq, durationBeats, velocity]
  const BALLAD_BARS = [
    {
      pad: [NOTE.F3, NOTE.A3, NOTE.C4, NOTE.E4],
      left: [[0, NOTE.F3, 3.8, 0.52], [0.5, NOTE.C4, 3.2, 0.36], [1.0, NOTE.E4, 2.8, 0.32], [1.5, NOTE.A4, 2.3, 0.3], [2.5, NOTE.C4, 1.5, 0.28], [3.0, NOTE.E4, 1.2, 0.26]],
      right: [[0.0, NOTE.A5, 1.8, 0.55], [1.5, NOTE.G5, 0.8, 0.48], [2.0, NOTE.F5, 1.2, 0.5], [3.0, NOTE.E5, 1.1, 0.44]],
    },
    {
      pad: [NOTE.D3, NOTE.A3, NOTE.E4, NOTE.F4],
      left: [[0, NOTE.D3, 3.8, 0.52], [0.5, NOTE.A3, 3.2, 0.36], [1.0, NOTE.E4, 2.8, 0.34], [1.5, NOTE.F4, 2.3, 0.32], [2.5, NOTE.A3, 1.5, 0.28], [3.0, NOTE.E4, 1.2, 0.26]],
      right: [[0.0, NOTE.E5, 1.6, 0.52], [1.5, NOTE.D5, 1.0, 0.48], [2.5, NOTE.C5, 1.0, 0.46], [3.25, NOTE.A4, 1.0, 0.4]],
    },
    {
      pad: [NOTE.Bb2, NOTE.F3, NOTE.A3, NOTE.D4],
      left: [[0, NOTE.Bb2, 3.8, 0.5], [0.5, NOTE.F3, 3.2, 0.36], [1.0, NOTE.A3, 2.8, 0.34], [1.5, NOTE.D4, 2.3, 0.34], [2.5, NOTE.F3, 1.5, 0.28], [3.0, NOTE.A3, 1.2, 0.28]],
      right: [[0.0, NOTE.D5, 1.5, 0.54], [1.5, NOTE.C5, 0.75, 0.48], [2.0, NOTE.Bb4, 1.0, 0.46], [3.0, NOTE.A4, 0.65, 0.44], [3.5, NOTE.G4, 0.7, 0.42]],
    },
    {
      pad: [NOTE.C3, NOTE.G3, NOTE.Bb3, NOTE.D4],
      left: [[0, NOTE.C3, 3.8, 0.5], [0.5, NOTE.G3, 3.2, 0.36], [1.0, NOTE.D4, 2.6, 0.34], [2.0, NOTE.C4, 2.0, 0.32], [2.5, NOTE.E4, 1.6, 0.34], [3.0, NOTE.G4, 1.2, 0.3]],
      right: [[0.0, NOTE.A4, 1.4, 0.48], [1.25, NOTE.G4, 1.6, 0.46], [3.0, NOTE.C5, 1.2, 0.5]],
    },
    {
      pad: [NOTE.F3, NOTE.A3, NOTE.C4, NOTE.E4],
      left: [[0, NOTE.F3, 3.8, 0.54], [0.5, NOTE.C4, 3.2, 0.38], [1.0, NOTE.A4, 2.8, 0.34], [1.5, NOTE.E4, 2.3, 0.3], [2.5, NOTE.C4, 1.5, 0.3], [3.0, NOTE.A4, 1.2, 0.28]],
      right: [[0.0, NOTE.A5, 1.2, 0.58], [1.0, NOTE.Bb5, 0.85, 0.54], [1.75, NOTE.A5, 0.9, 0.52], [2.5, NOTE.G5, 0.85, 0.48], [3.25, NOTE.F5, 1.0, 0.48]],
    },
    {
      pad: [NOTE.A2, NOTE.E3, NOTE.C4, NOTE.D4],
      left: [[0, NOTE.A2, 2.0, 0.48], [0.5, NOTE.E3, 1.8, 0.34], [1.0, NOTE.C4, 1.5, 0.32], [2.0, NOTE.D3, 2.0, 0.5], [2.5, NOTE.A3, 1.6, 0.34], [3.0, NOTE.F4, 1.2, 0.32]],
      right: [[0.0, NOTE.E5, 1.4, 0.52], [1.25, NOTE.G5, 0.9, 0.5], [2.0, NOTE.F5, 1.2, 0.52], [3.0, NOTE.D5, 1.1, 0.46]],
    },
    {
      pad: [NOTE.G2, NOTE.D3, NOTE.Bb3, NOTE.F4],
      left: [[0, NOTE.G2, 3.8, 0.5], [0.5, NOTE.D3, 3.2, 0.36], [1.0, NOTE.Bb3, 2.8, 0.34], [1.5, NOTE.F4, 2.3, 0.32], [2.5, NOTE.D4, 1.5, 0.3], [3.0, NOTE.Bb3, 1.2, 0.28]],
      right: [[0.0, NOTE.D5, 1.1, 0.52], [1.0, NOTE.F5, 1.1, 0.54], [2.0, NOTE.E5, 0.8, 0.48], [2.75, NOTE.D5, 0.7, 0.46], [3.35, NOTE.C5, 0.9, 0.44]],
    },
    {
      pad: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.E4],
      left: [[0, NOTE.C3, 3.8, 0.5], [0.5, NOTE.G3, 3.2, 0.36], [1.0, NOTE.C4, 2.8, 0.34], [1.5, NOTE.F4, 1.2, 0.32], [2.5, NOTE.E4, 1.6, 0.32], [3.25, NOTE.G3, 1.0, 0.28]],
      right: [[0.0, NOTE.D5, 1.0, 0.5], [1.0, NOTE.C5, 1.2, 0.48], [2.25, NOTE.Bb4, 0.7, 0.44], [2.85, NOTE.A4, 0.65, 0.42], [3.4, NOTE.G4, 0.85, 0.4]],
    },
  ];

  function ensureAudioGraph() {
    if (audioCtx) return true;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);

    // Gentle warm room reverb using dual damped feedback delays
    const masterFilter = audioCtx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(2800, audioCtx.currentTime);

    const dryGain = audioCtx.createGain();
    dryGain.gain.setValueAtTime(0.76, audioCtx.currentTime);

    const wetGain = audioCtx.createGain();
    wetGain.gain.setValueAtTime(0.32, audioCtx.currentTime);

    const delay1 = audioCtx.createDelay(1.0);
    delay1.delayTime.setValueAtTime(0.24, audioCtx.currentTime);
    const delay2 = audioCtx.createDelay(1.0);
    delay2.delayTime.setValueAtTime(0.41, audioCtx.currentTime);

    const damp = audioCtx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.setValueAtTime(1450, audioCtx.currentTime);

    const fb = audioCtx.createGain();
    fb.gain.setValueAtTime(0.28, audioCtx.currentTime);

    reverbInput = audioCtx.createGain();
    reverbInput.gain.setValueAtTime(1.0, audioCtx.currentTime);

    reverbInput.connect(dryGain);
    dryGain.connect(masterFilter);

    reverbInput.connect(delay1);
    delay1.connect(damp);
    damp.connect(delay2);
    delay2.connect(wetGain);
    delay2.connect(fb);
    fb.connect(delay1);
    wetGain.connect(masterFilter);

    masterFilter.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    return true;
  }

  function playFeltPianoNote(freq, startTime, durationSec, velocity) {
    if (!audioCtx || !reverbInput) return;

    const noteFilter = audioCtx.createBiquadFilter();
    noteFilter.type = 'lowpass';
    noteFilter.frequency.setValueAtTime(Math.min(4200, freq * 5.2), startTime);
    noteFilter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.7), startTime + Math.min(1.6, durationSec));

    const env = audioCtx.createGain();
    const peak = 0.2 * velocity;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.022);
    env.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + 0.36);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec + 0.55);

    const oscBody = audioCtx.createOscillator();
    oscBody.type = 'triangle';
    oscBody.frequency.setValueAtTime(freq, startTime);

    const oscWarm = audioCtx.createOscillator();
    oscWarm.type = 'sine';
    oscWarm.frequency.setValueAtTime(freq * 1.0014, startTime);

    const oscHarm = audioCtx.createOscillator();
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, startTime);

    const harmGain = audioCtx.createGain();
    harmGain.gain.setValueAtTime(0.22, startTime);
    harmGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(0.85, durationSec * 0.6));

    oscBody.connect(noteFilter);
    oscWarm.connect(noteFilter);
    oscHarm.connect(harmGain);
    harmGain.connect(noteFilter);

    noteFilter.connect(env);
    env.connect(reverbInput);

    const stopAt = startTime + durationSec + 0.62;
    oscBody.start(startTime);
    oscWarm.start(startTime);
    oscHarm.start(startTime);
    oscBody.stop(stopAt);
    oscWarm.stop(stopAt);
    oscHarm.stop(stopAt);
  }

  function playWarmPadChord(freqs, startTime, durationSec) {
    if (!audioCtx || !reverbInput) return;

    const padEnv = audioCtx.createGain();
    padEnv.gain.setValueAtTime(0.0001, startTime);
    padEnv.gain.linearRampToValueAtTime(0.055, startTime + 1.1);
    padEnv.gain.setValueAtTime(0.05, startTime + Math.max(1.2, durationSec - 0.8));
    padEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec + 0.9);

    const padFilter = audioCtx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(950, startTime);

    padFilter.connect(padEnv);
    padEnv.connect(reverbInput);

    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * (1 + (i % 2 === 0 ? 0.0012 : -0.0012)), startTime);
      osc.connect(padFilter);
      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.95);
    });
  }

  function scheduleNextBar() {
    if (!isMusicPlaying || !audioCtx) return;

    const beatSec = 0.92; // ~65 BPM slow, intimate ballad tempo
    const barSec = beatSec * 4;
    const now = audioCtx.currentTime + 0.05;
    const bar = BALLAD_BARS[barIndex % BALLAD_BARS.length];

    playWarmPadChord(bar.pad, now, barSec);

    bar.left.forEach(([beat, freq, durBeats, vel]) => {
      playFeltPianoNote(freq, now + beat * beatSec, durBeats * beatSec, vel);
    });

    bar.right.forEach(([beat, freq, durBeats, vel]) => {
      playFeltPianoNote(freq, now + beat * beatSec, durBeats * beatSec, vel);
    });

    barIndex += 1;
    musicTimer = window.setTimeout(scheduleNextBar, barSec * 1000);
  }

  function startMusic() {
    try {
      if (!ensureAudioGraph()) return;
      if (isMusicPlaying) return;
      isMusicPlaying = true;
      updateSoundButton();

      const begin = () => {
        if (!isMusicPlaying || !audioCtx || !masterGain) return;
        const now = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.linearRampToValueAtTime(0.75, now + 0.7);
        scheduleNextBar();
      };

      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(begin).catch(() => {});
      } else {
        begin();
      }
    } catch {
      // Audio playback blocked or unavailable; fail silently
    }
  }

  function stopMusic() {
    isMusicPlaying = false;
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
    if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }
    updateSoundButton();
  }

  function updateSoundButton() {
    soundToggle.setAttribute('aria-pressed', String(isMusicPlaying));
    soundToggle.classList.toggle('is-muted', !isMusicPlaying);
    soundLabel.textContent = isMusicPlaying ? 'Music On' : 'Music Off';
  }

  soundToggle.addEventListener('click', () => {
    if (isMusicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  });

  // =========================================================================
  // 2. Ambient Floating Petals & Warm Champagne Dust Canvas
  // =========================================================================
  const ambientCtx = ambientCanvas.getContext('2d');
  let petals = [];
  let ambientWidth = 0;
  let ambientHeight = 0;

  function resizeAmbientCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ambientWidth = window.innerWidth;
    ambientHeight = window.innerHeight;
    ambientCanvas.width = Math.floor(ambientWidth * dpr);
    ambientCanvas.height = Math.floor(ambientHeight * dpr);
    ambientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initPetals() {
    const count = prefersReducedMotion ? 0 : Math.min(26, Math.max(14, Math.floor(window.innerWidth / 52)));
    petals = Array.from({ length: count }, () => ({
      x: Math.random() * ambientWidth,
      y: Math.random() * ambientHeight,
      size: 4 + Math.random() * 6,
      speedY: 0.25 + Math.random() * 0.45,
      speedX: (Math.random() - 0.5) * 0.3,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.015,
      swayOffset: Math.random() * Math.PI * 2,
      kind: Math.random() > 0.35 ? 'petal' : 'gold',
      alpha: 0.16 + Math.random() * 0.24,
    }));
  }

  function renderAmbient() {
    if (!prefersReducedMotion) {
      ambientCtx.clearRect(0, 0, ambientWidth, ambientHeight);
      const t = performance.now() * 0.001;

      for (const p of petals) {
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(t + p.swayOffset) * 0.24;
        p.angle += p.spin;

        if (p.y > ambientHeight + 20) {
          p.y = -20;
          p.x = Math.random() * ambientWidth;
        }
        if (p.x < -20) p.x = ambientWidth + 20;
        if (p.x > ambientWidth + 20) p.x = -20;

        ambientCtx.save();
        ambientCtx.translate(p.x, p.y);
        ambientCtx.rotate(p.angle);
        ambientCtx.globalAlpha = p.alpha;

        if (p.kind === 'petal') {
          ambientCtx.fillStyle = '#cf858f';
          ambientCtx.beginPath();
          ambientCtx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ambientCtx.fill();
        } else {
          ambientCtx.fillStyle = '#c49a58';
          ambientCtx.beginPath();
          ambientCtx.arc(0, 0, p.size * 0.28, 0, Math.PI * 2);
          ambientCtx.fill();
        }
        ambientCtx.restore();
      }
      requestAnimationFrame(renderAmbient);
    }
  }

  resizeAmbientCanvas();
  initPetals();
  renderAmbient();
  window.addEventListener('resize', () => {
    resizeAmbientCanvas();
    if (loveArtRendered) {
      renderLoveCodePortrait();
    }
  });

  // =========================================================================
  // 3. Act I — Envelope Wax Seal Opening Transition
  // =========================================================================
  function openEnvelope() {
    if (envelopeCard.classList.contains('is-opening')) return;
    envelopeCard.classList.add('is-opening');

    notifyOwner('Sumi opened the envelope', 'She just tapped the wax seal to read your letter!', {
      tags: 'love_letter',
      onceKey: 'envelope_opened',
    });

    // Start soft melody on user gesture
    startMusic();
    soundToggle.classList.remove('is-hidden');

    // Soft champagne sparkle burst on wax seal break
    const rect = openEnvelopeBtn.getBoundingClientRect();
    triggerCelebrationBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 26);

    window.setTimeout(() => {
      envelopeStage.classList.add('is-exiting');
    }, 680);

    window.setTimeout(() => {
      envelopeStage.classList.add('is-hidden');
      keepsakeStage.classList.remove('is-hidden');
      keepsakeStage.setAttribute('aria-hidden', 'false');
      window.scrollTo({ top: 0, behavior: 'instant' });
      revealKeepsakeSections();
      // Pre-render the "I Love You" typography portrait in the background
      if (couplePhoto.complete && couplePhoto.naturalWidth > 0) {
        renderLoveCodePortrait();
      }
    }, 1180);
  }

  openEnvelopeBtn.addEventListener('click', openEnvelope);
  envelopeCard.addEventListener('click', (e) => {
    if (e.target !== openEnvelopeBtn) {
      openEnvelope();
    }
  });

  function revealKeepsakeSections() {
    const items = Array.from(keepsakeStage.querySelectorAll('.reveal-item'));
    items.forEach((el, idx) => {
      window.setTimeout(() => {
        el.classList.add('is-visible');
      }, idx * 140);
    });
  }

  btnReplay.addEventListener('click', () => {
    keepsakeStage.classList.add('is-hidden');
    keepsakeStage.setAttribute('aria-hidden', 'true');
    keepsakeStage.querySelectorAll('.reveal-item').forEach((el) => el.classList.remove('is-visible'));
    envelopeStage.classList.remove('is-hidden', 'is-exiting');
    envelopeCard.classList.remove('is-opening');
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  // =========================================================================
  // 4. Portrait Heartbeat Tap + Pixel-Sampled "I LOVE YOU SUMI" Art Canvas
  // =========================================================================
  const heartbeatMessages = [
    'Every pixel of this smile means the world to me.',
    'My heart still skips a beat looking at you, Sumi.',
    'You are my favorite part of every single day.',
    'I would choose you in every lifetime.',
    'Still falling for this smile over and over again.',
  ];

  function spawnTapHearts(clientX, clientY) {
    const rect = portraitFrame.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    for (let i = 0; i < 4; i += 1) {
      const span = document.createElement('span');
      span.className = 'tap-heart';
      span.style.left = `${x + (Math.random() - 0.5) * 34}px`;
      span.style.top = `${y + (Math.random() - 0.5) * 18}px`;
      span.style.setProperty('--drift', `${(Math.random() - 0.5) * 46}px`);
      const size = 14 + Math.random() * 14;
      span.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
      heartBurstContainer.appendChild(span);
      window.setTimeout(() => span.remove(), 1400);
    }

    heartTapCount += 1;
    portraitCaption.textContent = heartbeatMessages[heartTapCount % heartbeatMessages.length];
  }

  photoLayer.addEventListener('click', (e) => {
    if (currentMode !== 'photo') return;
    spawnTapHearts(e.clientX, e.clientY);
  });

  // Render the couple's actual photo entirely out of "I LOVE YOU SUMI • " letters
  function renderLoveCodePortrait() {
    if (!couplePhoto.complete || couplePhoto.naturalWidth === 0) return;

    const frameRect = portraitFrame.getBoundingClientRect();
    const displayW = Math.max(300, Math.round(frameRect.width || 480));
    const displayH = Math.max(400, Math.round(frameRect.height || displayW * (4 / 3)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    loveCodeCanvas.width = Math.floor(displayW * dpr);
    loveCodeCanvas.height = Math.floor(displayH * dpr);

    const ctx = loveCodeCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Rich dark plum velvet backdrop so warm skin tones & embroidered gold pop vividly
    ctx.fillStyle = '#15060c';
    ctx.fillRect(0, 0, displayW, displayH);

    // Draw source image cropped cleanly to 3:4 onto an offscreen canvas
    const cols = displayW < 400 ? 74 : 90;
    const rows = Math.round(cols * (displayH / displayW) * 1.06);

    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

    const imgW = couplePhoto.naturalWidth;
    const imgH = couplePhoto.naturalHeight;
    const targetRatio = cols / rows;
    const imgRatio = imgW / imgH;

    let sx = 0;
    let sy = 0;
    let sw = imgW;
    let sh = imgH;

    if (imgRatio > targetRatio) {
      sw = imgH * targetRatio;
      sx = (imgW - sw) * 0.5;
    } else {
      sh = imgW / targetRatio;
      sy = (imgH - sh) * 0.22;
    }

    sCtx.drawImage(couplePhoto, sx, sy, sw, sh, 0, 0, cols, rows);
    const pixels = sCtx.getImageData(0, 0, cols, rows).data;

    // Soft under-portrait blend so both faces and smiles are unmistakably clear at a glance
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.drawImage(couplePhoto, sx, sy, sw, sh, 0, 0, displayW, displayH);
    ctx.restore();

    const phrase = 'ILOVEYOUSUMI♥';
    const cellW = displayW / cols;
    const cellH = displayH / rows;
    const fontSize = Math.max(5.8, cellH * 1.15);

    ctx.font = `700 ${fontSize.toFixed(1)}px "Plus Jakarta Sans", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let charIdx = 0;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const idx = (y * cols + x) * 4;
        let r = pixels[idx];
        let g = pixels[idx + 1];
        let b = pixels[idx + 2];

        // Lift midtones & skin tones warmly so their faces shine vibrantly
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const boost = lum < 90 ? 1.38 : 1.18;
        r = Math.min(255, Math.round(r * boost + 22));
        g = Math.min(255, Math.round(g * boost + 16));
        b = Math.min(255, Math.round(b * boost + 16));

        const ch = phrase[charIdx % phrase.length];
        charIdx += 1;

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillText(ch, (x + 0.5) * cellW, (y + 0.5) * cellH);
      }
    }

    // Deep velvet bottom scrim so the champagne caption is crisp
    const grad = ctx.createLinearGradient(0, displayH - 72, 0, displayH);
    grad.addColorStop(0, 'rgba(18, 5, 11, 0)');
    grad.addColorStop(0.55, 'rgba(18, 5, 11, 0.72)');
    grad.addColorStop(1, 'rgba(18, 5, 11, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, displayH - 72, displayW, 72);

    ctx.fillStyle = 'rgba(248, 236, 214, 0.96)';
    ctx.font = 'italic 600 13.5px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Every single letter says “I Love You, Sumi”', displayW / 2, displayH - 18);

    loveArtRendered = true;
  }

  couplePhoto.addEventListener('load', () => {
    if (!keepsakeStage.classList.contains('is-hidden')) {
      renderLoveCodePortrait();
    }
  });

  // Magnifying Loupe on pointer/touch move over the "I Love You" art
  function updateLoupe(clientX, clientY) {
    if (currentMode !== 'code' || !loveArtRendered) return;
    const rect = loveCodeCanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      loupeLens.classList.remove('is-active');
      return;
    }

    const lensSize = 124;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    loupeCanvas.width = lensSize * dpr;
    loupeCanvas.height = lensSize * dpr;

    const lCtx = loupeCanvas.getContext('2d');
    const zoom = 2.6;
    const srcScaleX = loveCodeCanvas.width / rect.width;
    const srcScaleY = loveCodeCanvas.height / rect.height;

    const sampleW = (lensSize / zoom) * srcScaleX;
    const sampleH = (lensSize / zoom) * srcScaleY;
    const sx = x * srcScaleX - sampleW / 2;
    const sy = y * srcScaleY - sampleH / 2;

    lCtx.fillStyle = '#15060c';
    lCtx.fillRect(0, 0, loupeCanvas.width, loupeCanvas.height);
    lCtx.drawImage(
      loveCodeCanvas,
      sx,
      sy,
      sampleW,
      sampleH,
      0,
      0,
      loupeCanvas.width,
      loupeCanvas.height
    );

    const clampedX = Math.max(66, Math.min(rect.width - 66, x));
    const clampedY = Math.max(66, Math.min(rect.height - 66, y - 24));
    loupeLens.style.left = `${clampedX}px`;
    loupeLens.style.top = `${clampedY}px`;
    loupeLens.classList.add('is-active');
  }

  codeLayer.addEventListener('pointermove', (e) => {
    updateLoupe(e.clientX, e.clientY);
  });

  codeLayer.addEventListener('pointerdown', (e) => {
    updateLoupe(e.clientX, e.clientY);
  });

  codeLayer.addEventListener('pointerleave', () => {
    loupeLens.classList.remove('is-active');
  });

  codeLayer.addEventListener('pointerup', () => {
    loupeLens.classList.remove('is-active');
  });

  function switchPortraitMode(mode) {
    currentMode = mode;
    const isCode = mode === 'code';

    btnPhotoMode.classList.toggle('is-active', !isCode);
    btnPhotoMode.setAttribute('aria-selected', String(!isCode));
    btnCodeMode.classList.toggle('is-active', isCode);
    btnCodeMode.setAttribute('aria-selected', String(isCode));

    photoLayer.classList.toggle('is-active', !isCode);
    codeLayer.classList.toggle('is-active', isCode);
    codeLayer.setAttribute('aria-hidden', String(!isCode));

    if (isCode) {
      if (!loveArtRendered) {
        renderLoveCodePortrait();
      }
      notifyOwner('Sumi found the hidden art', 'She switched to the "I Love You" typography portrait!', {
        tags: 'sparkles,heart',
        onceKey: 'love_art_viewed',
      });
      portraitCaption.textContent = 'Move your finger or mouse across the portrait to magnify the hidden “I LOVE YOU SUMI” letters.';
    } else {
      loupeLens.classList.remove('is-active');
      portraitCaption.textContent = 'Tap our photo to send a heartbeat, or switch to see every pixel written in “I Love You”.';
    }
  }

  btnPhotoMode.addEventListener('click', () => switchPortraitMode('photo'));
  btnCodeMode.addEventListener('click', () => switchPortraitMode('code'));

  // =========================================================================
  // 5. Five Little Truths Keepsake Deck
  // =========================================================================
  const truths = [
    {
      quote: 'Your smile turns ordinary moments into my favorite memories.',
      note: 'Even sitting side by side on a quiet ride feels like a celebration when it’s with you.',
    },
    {
      quote: 'You are the only person I ever want to make things right with.',
      note: 'No argument is ever bigger than how much I care about your heart and your peace.',
    },
    {
      quote: 'You make me want to be gentler, braver, and better every day.',
      note: 'Loving you has taught me what truly matters in life.',
    },
    {
      quote: 'Even when you’re upset with me, you are still my whole world.',
      note: 'I’ll always stay, always listen, and never stop showing up for you, Sumi.',
    },
    {
      quote: 'If I had to choose all over again, I would still find my way to you.',
      note: 'Today, tomorrow, and every single day after—it’s always you.',
    },
  ];

  let truthIndex = 0;

  function buildTruthDots() {
    truthDots.innerHTML = '';
    truths.forEach((_, idx) => {
      const dot = document.createElement('span');
      dot.className = `truth-dot${idx === truthIndex ? ' is-active' : ''}`;
      truthDots.appendChild(dot);
    });
  }

  function showTruth(nextIdx) {
    truthIndex = (nextIdx + truths.length) % truths.length;
    truthCard.classList.add('is-switching');

    window.setTimeout(() => {
      const item = truths[truthIndex];
      truthCounter.textContent = `${String(truthIndex + 1).padStart(2, '0')} / ${String(truths.length).padStart(2, '0')}`;
      truthQuote.textContent = item.quote;
      truthNote.textContent = item.note;
      Array.from(truthDots.children).forEach((dot, i) => {
        dot.classList.toggle('is-active', i === truthIndex);
      });
      truthCard.classList.remove('is-switching');
    }, 180);
  }

  buildTruthDots();
  btnPrevTruth.addEventListener('click', () => showTruth(truthIndex - 1));
  btnNextTruth.addEventListener('click', () => showTruth(truthIndex + 1));

  // Touch swipe support on the truths card
  let touchStartX = 0;
  truthCard.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  truthCard.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 42) {
      showTruth(dx < 0 ? truthIndex + 1 : truthIndex - 1);
    }
  }, { passive: true });

  // =========================================================================
  // 6. Forgiveness Prompt, Playful Gentle Responses & Celebration Shower
  // =========================================================================
  const gentlePleas = [
    'That’s fair—what if I owe you your favorite treat and my undivided attention?',
    'Okay, two favorite treats, a long hug, and I promise to listen to everything you say.',
    'Not even a tiny smile? Scroll up and look at how happy we look together...',
    'I’ll wait patiently as long as you need, Sumi. You’re worth every second.',
  ];

  const madButtonLabels = [
    'Hmm, maybe a little',
    'Tell me more...',
    'Okay, almost...',
    'Alright, you win',
  ];

  btnStillMad.addEventListener('click', () => {
    if (madClicks >= gentlePleas.length) {
      acceptForgiveness();
      return;
    }

    forgiveSubtitle.textContent = gentlePleas[madClicks];
    btnStillMad.textContent = madButtonLabels[madClicks];
    madClicks += 1;

    notifyOwner('Sumi is teasing you', `She clicked "Still a little mad" (${madClicks} of ${gentlePleas.length})`, {
      tags: 'pleading_face',
    });

    // Gently emphasize the primary button without annoying layout jumps
    const scale = Math.min(1.09, 1 + madClicks * 0.025);
    btnForgive.style.transform = `scale(${scale})`;
  });

  function acceptForgiveness() {
    forgivePrompt.classList.add('is-hidden');
    finaleCard.classList.remove('is-hidden');

    notifyOwner('SUMI FORGAVE YOU!', 'She clicked "Yes, I forgive you" — go give her the biggest hug!', {
      tags: 'tada,sparkling_heart,heart',
      priority: 'high',
      onceKey: 'forgiven',
    });

    // Launch warm celebration shower from center-top
    triggerCelebrationBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, 75);
    window.setTimeout(() => {
      triggerCelebrationBurst(window.innerWidth * 0.28, window.innerHeight * 0.36, 35);
      triggerCelebrationBurst(window.innerWidth * 0.72, window.innerHeight * 0.36, 35);
    }, 320);

    finaleCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  btnForgive.addEventListener('click', acceptForgiveness);

  btnSendHug.addEventListener('click', (e) => {
    hugCount += 1;
    finaleBadge.classList.remove('is-beating');
    void finaleBadge.offsetWidth;
    finaleBadge.classList.add('is-beating');

    if (hugCount === 1 || hugCount === 3 || hugCount === 5 || hugCount % 10 === 0) {
      notifyOwner('Sumi sent you a hug!', `She tapped "Send a Hug" (hug #${hugCount})`, {
        tags: 'hugging_face,heart',
      });
    }

    const rect = btnSendHug.getBoundingClientRect();
    triggerCelebrationBurst(rect.left + rect.width / 2, rect.top, 28);

    finaleFeedback.textContent =
      hugCount === 1
        ? 'Warmest hug received — holding you tight, Sumi.'
        : `${hugCount} hugs sent — I’m never letting go, Sumi.`;
  });

  btnCopyReply.addEventListener('click', async () => {
    const sweetReply = "Okay fine, I opened it... you're lucky I love you too ❤️";
    try {
      await navigator.clipboard.writeText(sweetReply);
      finaleFeedback.textContent = 'Copied! Paste it right into chat to make his whole day.';
      btnCopyReply.textContent = 'Copied to Clipboard';
      window.setTimeout(() => {
        btnCopyReply.textContent = 'Copy a Sweet Reply';
      }, 2800);
    } catch {
      finaleFeedback.textContent = `Send him this: “${sweetReply}”`;
    }
  });

  // =========================================================================
  // 7. Celebration Rose-Petal & Champagne-Gold Confetti Shower
  // =========================================================================
  const celebCtx = celebrationCanvas.getContext('2d');
  let confetti = [];
  let celebAnimating = false;

  function resizeCelebrationCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    celebrationCanvas.width = Math.floor(window.innerWidth * dpr);
    celebrationCanvas.height = Math.floor(window.innerHeight * dpr);
    celebCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCelebrationCanvas();
  window.addEventListener('resize', resizeCelebrationCanvas);

  const confettiPalette = ['#681e3a', '#c49a58', '#e2c693', '#d98a93', '#fff4ec', '#9e365b'];

  function triggerCelebrationBurst(originX, originY, count) {
    if (prefersReducedMotion) return;

    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
      const speed = 3.2 + Math.random() * 6.5;
      confetti.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        gravity: 0.11 + Math.random() * 0.05,
        drag: 0.988,
        size: 5 + Math.random() * 6,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        color: confettiPalette[Math.floor(Math.random() * confettiPalette.length)],
        shape: Math.random() > 0.4 ? 'heart' : 'petal',
        life: 1,
        decay: 0.008 + Math.random() * 0.007,
      });
    }

    if (!celebAnimating) {
      celebAnimating = true;
      requestAnimationFrame(animateCelebration);
    }
  }

  function drawMiniHeart(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size * 0.6, -size * 0.25, -size * 0.85, size * 0.35, 0, size * 0.95);
    ctx.bezierCurveTo(size * 0.85, size * 0.35, size * 0.6, -size * 0.25, 0, size * 0.35);
    ctx.fill();
  }

  function animateCelebration() {
    celebCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = confetti.length - 1; i >= 0; i -= 1) {
      const p = confetti[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > window.innerHeight + 40) {
        confetti.splice(i, 1);
        continue;
      }

      celebCtx.save();
      celebCtx.translate(p.x, p.y);
      celebCtx.rotate(p.rotation);
      celebCtx.globalAlpha = Math.min(1, p.life * 1.4);
      celebCtx.fillStyle = p.color;

      if (p.shape === 'heart') {
        drawMiniHeart(celebCtx, p.size);
      } else {
        celebCtx.beginPath();
        celebCtx.ellipse(0, 0, p.size * 0.8, p.size * 0.44, 0, 0, Math.PI * 2);
        celebCtx.fill();
      }
      celebCtx.restore();
    }

    if (confetti.length > 0) {
      requestAnimationFrame(animateCelebration);
    } else {
      celebAnimating = false;
    }
  }
})();
