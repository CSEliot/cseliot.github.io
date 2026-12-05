(() => {
  "use strict";

  // =========================================================
  // State (faked game state driving real UI)
  // =========================================================
  const state = {
    activePlayer: "P1", // "P1" (X) | "P2" (O)
    timer: 15,
    timerPaused: false,
    turnsLeft: 26,
    phase: "SHUFFLE", // "SHUFFLE" | "REVEAL"
    winPct: 15,
    sfxEnabled: true,
    sfxVolume: 0.8,
    inMatch: false,
    rotX: -14,
    rotY: 4,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    dragDelta: 0,
    prevTimer: 15,
  };

  // =========================================================
  // Elements
  // =========================================================
  const hudP1 = document.getElementById("hud-p1");
  const hudP2 = document.getElementById("hud-p2");
  const p1WinEl = document.getElementById("p1-win");
  const hudTimer = document.getElementById("hud-timer");
  const timerBarFill = document.getElementById("timer-bar-fill");
  const timerValEl = document.getElementById("timer-value");
  const timerPausedPill = document.getElementById("timer-paused-pill");
  const hudTurns = document.getElementById("hud-turns");
  const phaseLabelEl = document.getElementById("phase-label");
  const turnsBgEl = document.getElementById("turns-bg");
  const turnsValEl = document.getElementById("turns-value");
  const hudBanner = document.getElementById("hud-banner");
  const bannerBgEl = document.getElementById("banner-bg");
  const bannerMarkEl = document.getElementById("banner-mark");
  const bannerTextEl = document.getElementById("banner-text");
  const cubeArena = document.querySelector(".cube-arena");
  const cubeRoot = document.getElementById("cube-root");
  const koOverlay = document.getElementById("ko-overlay");
  const koSub = document.getElementById("ko-sub");

  // Drawer controls
  const demoToggle = document.getElementById("demo-toggle");
  const demoDrawer = document.getElementById("demo-drawer");
  const drawerClose = document.getElementById("drawer-close");
  const btnTurnP1 = document.getElementById("btn-turn-p1");
  const btnTurnP2 = document.getElementById("btn-turn-p2");
  const btnPause = document.getElementById("btn-pause");
  const btnLowTime = document.getElementById("btn-low-time");
  const btnPhase = document.getElementById("btn-phase");
  const btnKo = document.getElementById("btn-ko");
  const winSlider = document.getElementById("win-slider");
  const winReadout = document.getElementById("win-readout");
  const btnSfx = document.getElementById("btn-sfx");
  const btnReset = document.getElementById("btn-reset");
  const btnOpenPostgame = document.getElementById("btn-open-postgame");

  // =========================================================
  // Lightweight Synthesized UI SFX (Web Audio API)
  // =========================================================
  let audioCtx = null;
  function playTone(freq, dur, type = "triangle", gainPeak = 0.08, slideTo = null) {
    if (!state.sfxEnabled || state.sfxVolume <= 0) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
      }
      const scaledPeak = Math.max(0.002, gainPeak * state.sfxVolume);
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(scaledPeak, audioCtx.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur + 0.02);
    } catch (_) {
      // Audio unavailable
    }
  }

  function sfxMark(isP1) {
    playTone(isP1 ? 420 : 320, 0.11, "sawtooth", 0.07, isP1 ? 680 : 520);
  }
  function sfxSpin() {
    playTone(180, 0.12, "triangle", 0.06, 360);
  }
  function sfxTickLow() {
    playTone(880, 0.07, "square", 0.04, 660);
  }
  function sfxKo() {
    playTone(150, 0.38, "sawtooth", 0.14, 52);
    setTimeout(() => playTone(520, 0.25, "square", 0.08, 240), 70);
  }

  // =========================================================
  // Faked 3D Rubik's Cube Gameplay
  // =========================================================
  const FRONT_INITIAL = [
    "c-blue",   "c-red",   "c-green",
    "c-yellow", "c-olive", "c-green",
    "c-red",    "c-olive", "c-blue",
  ];
  const TOP_INITIAL = [
    "c-white",  "c-yellow", "c-orange",
    "c-yellow", "c-blue",   "c-olive",
    "c-white",  "c-blue",   "c-orange",
  ];
  const MARK_KEYS = ["Q", "W", "E", "A", "S", "D", "Z", "X", "C"];

  let cubelets = [];

  function buildCubeModel() {
    cubelets = [];
    for (let y = -1; y <= 1; y++) {
      for (let x = -1; x <= 1; x++) {
        for (let z = -1; z <= 1; z++) {
          const frontIdx = (y + 1) * 3 + (x + 1);
          const topIdx = (z + 1) * 3 + (x + 1);
          cubelets.push({
            x, y, z,
            faces: {
              front:  z === 1  ? FRONT_INITIAL[frontIdx] : "c-inner",
              back:   z === -1 ? "c-orange" : "c-inner",
              top:    y === -1 ? TOP_INITIAL[topIdx] : "c-inner",
              bottom: y === 1  ? "c-white" : "c-inner",
              left:   x === -1 ? "c-blue" : "c-inner",
              right:  x === 1  ? "c-red" : "c-inner",
            },
            marks: { front: "", back: "", top: "", bottom: "", left: "", right: "" },
            hasTopPuck: y === -1 && x === 0 && z === 1,
          });
        }
      }
    }
  }

  function renderCube() {
    cubeRoot.innerHTML = "";
    const step = 7.55;
    const half = 3.7;

    const faceTransforms = {
      front:  `translateZ(${half}cqw)`,
      back:   `rotateY(180deg) translateZ(${half}cqw)`,
      right:  `rotateY(90deg) translateZ(${half}cqw)`,
      left:   `rotateY(-90deg) translateZ(${half}cqw)`,
      top:    `rotateX(90deg) translateZ(${half}cqw)`,
      bottom: `rotateX(-90deg) translateZ(${half}cqw)`,
    };

    cubelets.forEach((c) => {
      const el = document.createElement("div");
      el.className = "cubelet";
      el.style.transform = `translate3d(${c.x * step}cqw, ${c.y * step}cqw, ${c.z * step}cqw)`;

      for (const [side, tf] of Object.entries(faceTransforms)) {
        const f = document.createElement("div");
        f.className = "face";
        f.style.transform = tf;

        const sticker = document.createElement("div");
        sticker.className = `sticker ${c.faces[side]}`;

        if (side === "front" && c.z === 1) {
          const idx = (c.y + 1) * 3 + (c.x + 1);
          sticker.dataset.frontIndex = String(idx);
          sticker.title = `Place mark (${MARK_KEYS[idx]})`;
          sticker.addEventListener("click", (ev) => {
            ev.stopPropagation();
            if (state.inMatch && state.dragDelta < 6) {
              placeMarkOnFront(idx);
            }
          });
        }

        if (side === "top" && c.hasTopPuck) {
          const puck = document.createElement("div");
          puck.className = "top-puck";
          sticker.appendChild(puck);
        }

        if (c.marks[side]) {
          const mark = document.createElement("span");
          mark.className = `tile-mark ${c.marks[side] === "X" ? "is-x" : "is-o"}`;
          mark.textContent = c.marks[side];
          sticker.appendChild(mark);
        }

        f.appendChild(sticker);
        el.appendChild(f);
      }
      cubeRoot.appendChild(el);
    });

    applyCubeView();
  }

  function applyCubeView() {
    cubeRoot.style.transform = `rotateX(${state.rotX}deg) rotateY(${state.rotY}deg)`;
  }

  function spinLayer(axis, layer, dir) {
    sfxSpin();
    cubelets.forEach((c) => {
      if (c[axis] !== layer) return;
      const oldFaces = { ...c.faces };
      const oldMarks = { ...c.marks };

      if (axis === "y") {
        const nx = dir === 1 ? c.z : -c.z;
        const nz = dir === 1 ? -c.x : c.x;
        c.x = nx;
        c.z = nz;
        if (dir === 1) {
          c.faces.front = oldFaces.left;  c.marks.front = oldMarks.left;
          c.faces.right = oldFaces.front; c.marks.right = oldMarks.front;
          c.faces.back  = oldFaces.right; c.marks.back  = oldMarks.right;
          c.faces.left  = oldFaces.back;  c.marks.left  = oldMarks.back;
        } else {
          c.faces.front = oldFaces.right; c.marks.front = oldMarks.right;
          c.faces.left  = oldFaces.front; c.marks.left  = oldMarks.front;
          c.faces.back  = oldFaces.left;  c.marks.back  = oldMarks.left;
          c.faces.right = oldFaces.back;  c.marks.right = oldMarks.back;
        }
      } else if (axis === "x") {
        const ny = dir === 1 ? -c.z : c.z;
        const nz = dir === 1 ? c.y : -c.y;
        c.y = ny;
        c.z = nz;
        if (dir === 1) {
          c.faces.front  = oldFaces.bottom; c.marks.front  = oldMarks.bottom;
          c.faces.top    = oldFaces.front;  c.marks.top    = oldMarks.front;
          c.faces.back   = oldFaces.top;    c.marks.back   = oldMarks.top;
          c.faces.bottom = oldFaces.back;   c.marks.bottom = oldMarks.back;
        } else {
          c.faces.front  = oldFaces.top;    c.marks.front  = oldMarks.top;
          c.faces.bottom = oldFaces.front;  c.marks.bottom = oldMarks.front;
          c.faces.back   = oldFaces.bottom; c.marks.back   = oldMarks.bottom;
          c.faces.top    = oldFaces.back;   c.marks.top    = oldMarks.back;
        }
      }
    });
    renderCube();
  }

  function placeMarkOnFront(frontIdx) {
    const col = frontIdx % 3 - 1;
    const row = Math.floor(frontIdx / 3) - 1;
    const target = cubelets.find((c) => c.x === col && c.y === row && c.z === 1);
    if (!target) return;

    const symbol = state.activePlayer === "P1" ? "X" : "O";
    target.marks.front = symbol;

    sfxMark(state.activePlayer === "P1");
    renderCube();

    if (state.turnsLeft > 0) {
      state.turnsLeft -= 1;
      updateTurnsUi(true);
    }

    if (state.turnsLeft === 0) {
      if (state.phase === "SHUFFLE") {
        setPhase("REVEAL");
        state.turnsLeft = 16;
        updateTurnsUi();
      } else {
        triggerKo();
        return;
      }
    }

    setActivePlayer(state.activePlayer === "P1" ? "P2" : "P1");
    state.timer = 15;
    updateTimerUi(false, true);
  }

  // =========================================================
  // HUD Updates
  // =========================================================
  function triggerPop(el) {
    el.classList.remove("pop-hit");
    void el.offsetWidth;
    el.classList.add("pop-hit");
  }

  function updateTurnsUi(animate = false) {
    turnsValEl.textContent = String(state.turnsLeft);
    hudTurns.classList.toggle("is-low-turns", state.turnsLeft <= 5);
    if (animate) triggerPop(turnsValEl);
  }

  function setTimerPaused(paused) {
    state.timerPaused = paused;
    btnPause.textContent = paused ? "Resume Timer" : "Pause Timer";
    hudTimer.classList.toggle("is-paused", paused);
    timerPausedPill.setAttribute("aria-hidden", String(!paused));
  }

  function setDrawerOpen(open) {
    demoDrawer.classList.toggle("is-open", open);
    demoToggle.setAttribute("aria-expanded", String(open));
    demoToggle.classList.toggle("is-active", open);
  }

  function flashBanner(text, player, direction = "right") {
    const isP1 = player === "P1";
    bannerTextEl.textContent = text;
    bannerMarkEl.textContent = isP1 ? "X" : "O";
    hudBanner.classList.toggle("is-p1", isP1);
    hudBanner.classList.toggle("is-p2", !isP1);
    bannerBgEl.src = text === "SOLVE THE CUBE"
      ? "assets/banner-solve.svg"
      : "assets/banner-callout.svg";
    hudBanner.classList.remove("is-flash-right", "is-flash-left");
    void hudBanner.offsetWidth;
    hudBanner.classList.add(direction === "left" ? "is-flash-left" : "is-flash-right");
  }

  function updateControlsDimming() {
    const canMark = state.activePlayer === "P1";
    document.querySelectorAll('.control-row[data-action="mark"]').forEach((row) => {
      row.classList.toggle("is-dimmed", !canMark);
    });
    document.querySelectorAll('.control-row[data-action="spin"]').forEach((row) => {
      row.classList.toggle("is-dimmed", canMark);
    });
  }

  function setActivePlayer(player) {
    state.activePlayer = player;
    hudP1.classList.toggle("is-active", player === "P1");
    hudP2.classList.toggle("is-active", player === "P2");
    const activePlate = player === "P1" ? hudP1 : hudP2;
    activePlate.classList.remove("plate-recoil");
    void activePlate.offsetWidth;
    activePlate.classList.add("plate-recoil");
    flashBanner(
      player === "P1" ? "PLACE YOUR MARKER" : "SOLVE THE CUBE",
      player,
      player === "P1" ? "right" : "left"
    );
    updateControlsDimming();
    updateTimerUi();
  }

  function setPhase(phase) {
    state.phase = phase;
    phaseLabelEl.textContent = phase;
    hudTurns.classList.toggle("is-reveal", phase === "REVEAL");
    turnsBgEl.src = phase === "REVEAL" ? "assets/reveal-plate.svg" : "assets/shuffle-plate.svg";
    triggerPop(phaseLabelEl);
  }

  function updateTimerUi(triggerSlam = false, snapBar = false) {
    timerValEl.textContent = String(state.timer).padStart(2, "0");
    const isLow = state.timer <= 5;
    hudTimer.classList.toggle("is-low", isLow);
    hudTimer.classList.toggle("is-p2", state.activePlayer === "P2");
    const progress = Math.max(0, state.timer / 15);
    if (snapBar || state.timer > state.prevTimer) {
      timerBarFill.style.transition = "none";
      timerBarFill.style.setProperty("--timer-progress", String(progress));
      void timerBarFill.offsetWidth;
      timerBarFill.style.transition = "";
    } else {
      timerBarFill.style.setProperty("--timer-progress", String(progress));
    }
    state.prevTimer = state.timer;
    if (triggerSlam && isLow) {
      timerValEl.classList.remove("is-slam");
      void timerValEl.offsetWidth;
      timerValEl.classList.add("is-slam");
    }
  }

  function triggerKo() {
    sfxKo();
    koSub.textContent = state.activePlayer === "P1" ? "CSEliot WINS" : "OPPONENT WINS";
    koOverlay.classList.add("is-open");
    koOverlay.setAttribute("aria-hidden", "false");
    setTimerPaused(true);
  }

  function dismissKo() {
    koOverlay.classList.remove("is-open");
    koOverlay.setAttribute("aria-hidden", "true");
  }

  function resetMatch() {
    dismissKo();
    state.activePlayer = "P1";
    state.timer = 15;
    setTimerPaused(false);
    state.turnsLeft = 26;
    state.phase = "SHUFFLE";
    state.rotX = -14;
    state.rotY = 4;
    updateTurnsUi();
    hudTurns.classList.remove("is-reveal");
    phaseLabelEl.textContent = "SHUFFLE";
    turnsBgEl.src = "assets/shuffle-plate.svg";
    buildCubeModel();
    renderCube();
    setActivePlayer("P1");
    updateTimerUi(false, true);
  }

  // =========================================================
  // Keycap Highlighting & Input Bindings
  // =========================================================
  function setKeyPressed(keyName, pressed) {
    const el = document.querySelector(`.keycap[data-key="${keyName}"]`);
    if (el) el.classList.toggle("is-pressed", pressed);
  }

  function pulseKey(keyName) {
    setKeyPressed(keyName, true);
    setTimeout(() => setKeyPressed(keyName, false), 160);
  }

  window.addEventListener("keydown", (ev) => {
    const screen = document.getElementById("stage")?.dataset.screen;
    const isPostGame = screen === "postgame";
    const isPractice = screen === "practice";
    if (!state.inMatch && !isPostGame && !isPractice) return;
    const k = ev.key.toUpperCase();

    if (isPostGame || isPractice) {
      if (isPostGame && k === "R") { state.rotY -= 18; applyCubeView(); return; }
      if (isPostGame && k === "F") { state.rotY += 18; applyCubeView(); return; }
      if (k === "O") { spinLayer("y", -1, 1); return; }
      if (k === "P") { spinLayer("y", 1, -1); return; }
      if (k === "K") { spinLayer("x", -1, 1); return; }
      if (k === "L") { spinLayer("x", 1, -1); return; }
      return;
    }

    if (ev.key === "Tab") {
      ev.preventDefault();
      setDrawerOpen(!demoDrawer.classList.contains("is-open"));
      return;
    }
    if (ev.key === "Escape") {
      if (koOverlay.classList.contains("is-open")) {
        dismissKo();
        return;
      }
      if (demoDrawer.classList.contains("is-open")) {
        setDrawerOpen(false);
        return;
      }
    }

    const markIdx = MARK_KEYS.indexOf(k);
    if (markIdx !== -1) {
      pulseKey(k);
      placeMarkOnFront(markIdx);
      return;
    }

    if (k === "O") { pulseKey("O"); spinLayer("y", -1, 1); return; }
    if (k === "P") { pulseKey("P"); spinLayer("y", 1, -1); return; }
    if (k === "K") { pulseKey("K"); spinLayer("x", -1, 1); return; }
    if (k === "L") { pulseKey("L"); spinLayer("x", 1, -1); return; }
  });

  cubeArena.addEventListener("pointerdown", (ev) => {
    state.dragging = true;
    state.lastMouseX = ev.clientX;
    state.lastMouseY = ev.clientY;
    state.dragDelta = 0;
    setKeyPressed("DRAG", true);
  });

  window.addEventListener("pointermove", (ev) => {
    if (!state.dragging) return;
    const dx = ev.clientX - state.lastMouseX;
    const dy = ev.clientY - state.lastMouseY;
    state.lastMouseX = ev.clientX;
    state.lastMouseY = ev.clientY;
    state.dragDelta += Math.hypot(dx, dy);

    state.rotY = Math.max(-45, Math.min(45, state.rotY + dx * 0.45));
    state.rotX = Math.max(-45, Math.min(25, state.rotX - dy * 0.45));
    applyCubeView();
  });

  window.addEventListener("pointerup", () => {
    if (!state.dragging) return;
    state.dragging = false;
    setKeyPressed("DRAG", false);
    if (state.dragDelta > 45) {
      spinLayer("y", -1, state.rotY >= 4 ? 1 : -1);
      state.rotX = -14;
      state.rotY = 4;
      applyCubeView();
    }
  });

  // KO overlay click handled below (transitions to Post-Game)

  // Drawer buttons
  demoToggle.addEventListener("click", () => setDrawerOpen(!demoDrawer.classList.contains("is-open")));
  drawerClose.addEventListener("click", () => setDrawerOpen(false));
  btnTurnP1.addEventListener("click", () => setActivePlayer("P1"));
  btnTurnP2.addEventListener("click", () => setActivePlayer("P2"));

  btnPause.addEventListener("click", () => {
    setTimerPaused(!state.timerPaused);
  });

  btnLowTime.addEventListener("click", () => {
    state.timer = 4;
    setTimerPaused(false);
    updateTimerUi(true, true);
    sfxTickLow();
  });

  btnPhase.addEventListener("click", () => {
    setPhase(state.phase === "SHUFFLE" ? "REVEAL" : "SHUFFLE");
  });

  btnKo.addEventListener("click", triggerKo);

  winSlider.addEventListener("input", () => {
    state.winPct = Number(winSlider.value);
    winReadout.textContent = `${state.winPct}%`;
    p1WinEl.innerHTML = `${state.winPct}<span class="win-pct">%</span>`;
    triggerPop(p1WinEl);
  });

  btnSfx.addEventListener("click", () => {
    state.sfxEnabled = !state.sfxEnabled;
    btnSfx.textContent = `SFX: ${state.sfxEnabled ? "ON" : "OFF"}`;
    window.dispatchEvent(new CustomEvent("rubixo-sfx-sync", {
      detail: { enabled: state.sfxEnabled, volume: state.sfxVolume },
    }));
  });

  btnReset.addEventListener("click", resetMatch);

  btnOpenPostgame?.addEventListener("click", () => {
    setDrawerOpen(false);
    window.dispatchEvent(new CustomEvent("rubixo-open-postgame", {
      detail: { winner: state.activePlayer },
    }));
  });

  koOverlay.addEventListener("click", () => {
    dismissKo();
    window.dispatchEvent(new CustomEvent("rubixo-open-postgame", {
      detail: { winner: state.activePlayer },
    }));
  });

  // =========================================================
  // Countdown Loop
  // =========================================================
  setInterval(() => {
    if (!state.inMatch || state.timerPaused || koOverlay.classList.contains("is-open")) return;
    if (state.timer > 0) {
      state.timer -= 1;
      updateTimerUi(true);
      if (state.timer <= 5 && state.timer > 0) {
        sfxTickLow();
      }
      if (state.timer === 0) {
        setActivePlayer(state.activePlayer === "P1" ? "P2" : "P1");
        state.timer = 15;
        updateTimerUi(false, true);
      }
    }
  }, 1000);

  // Public bridge for menu.js
  window.RubixoHud = {
    enterMatch() {
      state.inMatch = true;
      resetMatch();
    },
    enterPostGame() {
      state.inMatch = false;
      state.dragging = false;
      setDrawerOpen(false);
      dismissKo();
      state.rotX = -14;
      state.rotY = 16;
      applyCubeView();
    },
    enterPractice() {
      state.inMatch = false;
      state.dragging = false;
      setDrawerOpen(false);
      dismissKo();
      buildCubeModel();
      renderCube();
      state.rotX = -8;
      state.rotY = 6;
      applyCubeView();
    },
    shufflePracticeCube() {
      const moves = [
        ["y", -1, 1], ["y", 1, -1], ["x", -1, 1], ["x", 1, -1],
      ];
      for (let i = 0; i < 6; i++) {
        const m = moves[Math.floor(Math.random() * moves.length)];
        spinLayer(m[0], m[1], m[2]);
      }
    },
    snapCube() {
      state.rotX = -14;
      state.rotY = 16;
      applyCubeView();
    },
    exitToMenu() {
      state.inMatch = false;
      state.dragging = false;
      setKeyPressed("DRAG", false);
      setDrawerOpen(false);
      dismissKo();
    },
    setSfxVolume(vol) {
      state.sfxVolume = Math.max(0, Math.min(1, vol));
      state.sfxEnabled = state.sfxVolume > 0;
      btnSfx.textContent = `SFX: ${state.sfxEnabled ? "ON" : "OFF"}`;
    },
    playUiTone: playTone,
  };

  // Init
  buildCubeModel();
  renderCube();
  updateControlsDimming();
  updateTurnsUi();
  updateTimerUi(false, true);
})();
