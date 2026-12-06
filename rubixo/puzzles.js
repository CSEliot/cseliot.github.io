(() => {
  "use strict";

  const MASCOT_ASSETS = {
    idle: "assets/mascot/animations/idle-blink.webp",
    speaking: "assets/mascot/animations/speaking.webp",
    neutral: "assets/mascot/emotions/neutral-happy.png",
    encouraging: "assets/mascot/emotions/encouraging.png",
    oops: "assets/mascot/emotions/oops-mistake.png",
    thinking: "assets/mascot/emotions/thinking.png",
    hint: "assets/mascot/emotions/hint-idea.png",
    celebrate: "assets/mascot/emotions/excited-celebrate.png",
    wink: "assets/mascot/emotions/proud-wink.png",
    surprised: "assets/mascot/emotions/surprised.png",
    worried: "assets/mascot/emotions/worried-last-heart.png",
    sad: "assets/mascot/emotions/sad-out-of-hearts.png",
  };

  const SQUARE_NAMES = [
    "Top-Left", "Top-Center", "Top-Right",
    "Mid-Left", "Center", "Mid-Right",
    "Bottom-Left", "Bottom-Center", "Bottom-Right",
  ];

  const DAILY_PUZZLES = [
    {
      date: "DEC 5, 2026",
      title: "Diagonal Finisher",
      solvedBy: "12,480",
      frontColors: [
        "c-white", "c-red",   "c-blue",
        "c-white", "c-white", "c-white",
        "c-red",   "c-white", "c-white",
      ],
      topColors: [
        "c-blue", "c-green", "c-orange",
        "c-white", "c-green", "c-red",
        "c-red",  "c-white", "c-blue",
      ],
      initialMarks: [
        "X", "",  "O",
        "",  "X", "O",
        "O", "",  "",
      ],
      solutionIdx: 8,
      winLine: [0, 4, 8],
      hintText: "Look along the main diagonal from Top-Left to Bottom-Right, and block O's column!",
    },
    {
      date: "DEC 4, 2026",
      title: "Corner Fork",
      solvedBy: "18,910",
      frontColors: [
        "c-green", "c-yellow", "c-white",
        "c-blue",  "c-white",  "c-orange",
        "c-white", "c-red",    "c-green",
      ],
      topColors: [
        "c-red", "c-white", "c-blue",
        "c-green", "c-yellow", "c-orange",
        "c-white", "c-blue", "c-red",
      ],
      initialMarks: [
        "O", "",  "X",
        "",  "X", "O",
        "",  "O", "",
      ],
      solutionIdx: 6,
      winLine: [2, 4, 6],
      hintText: "Top-Right and Center already have X. Which corner completes the slash?",
    },
    {
      date: "DEC 3, 2026",
      title: "Center Sweep",
      solvedBy: "24,305",
      frontColors: [
        "c-orange", "c-white", "c-blue",
        "c-yellow", "c-white", "c-red",
        "c-green",  "c-white", "c-blue",
      ],
      topColors: [
        "c-white", "c-red", "c-green",
        "c-blue", "c-orange", "c-yellow",
        "c-green", "c-white", "c-red",
      ],
      initialMarks: [
        "O", "X", "",
        "",  "",  "O",
        "X", "X", "O",
      ],
      solutionIdx: 4,
      winLine: [1, 4, 7],
      hintText: "Control the middle! Check the center vertical column.",
    },
    {
      date: "DEC 2, 2026",
      title: "Bottom Row Finish",
      solvedBy: "9,742",
      frontColors: [
        "c-blue",   "c-blue",  "c-orange",
        "c-yellow", "c-green", "c-red",
        "c-white",  "c-white", "c-white",
      ],
      topColors: [
        "c-yellow", "c-blue", "c-green",
        "c-red", "c-white", "c-orange",
        "c-blue", "c-red", "c-green",
      ],
      initialMarks: [
        "O", "O", "",
        "X", "O", "",
        "X", "",  "X",
      ],
      solutionIdx: 7,
      winLine: [6, 7, 8],
      hintText: "Two X marks are anchoring the bottom row. Drop one right between them!",
    },
    {
      date: "DEC 1, 2026",
      title: "Top Edge Snipe",
      solvedBy: "31,120",
      frontColors: [
        "c-white", "c-white", "c-white",
        "c-red",   "c-blue",  "c-green",
        "c-orange","c-yellow","c-blue",
      ],
      topColors: [
        "c-green", "c-orange", "c-white",
        "c-blue", "c-red", "c-yellow",
        "c-red", "c-green", "c-blue",
      ],
      initialMarks: [
        "",  "X", "X",
        "O", "O", "",
        "",  "O", "X",
      ],
      solutionIdx: 0,
      winLine: [0, 1, 2],
      hintText: "Top-Center and Top-Right are waiting for one more X on the left corner.",
    },
  ];

  // Elements
  const pzMascot = document.getElementById("pz-mascot");
  const pzBubbleIcon = document.getElementById("pz-bubble-icon");
  const pzBubbleTitle = document.getElementById("pz-bubble-title");
  const pzBubbleBody = document.getElementById("pz-bubble-body");
  const pzHeartsEl = document.getElementById("pz-hearts");
  const pzDateLabel = document.getElementById("pz-date-label");
  const pzDateBtn = document.getElementById("btn-pz-date");
  const pzDateDropdown = document.getElementById("pz-date-dropdown");
  const pzPrevBtn = document.getElementById("btn-pz-prev-day");
  const pzNextBtn = document.getElementById("btn-pz-next-day");
  const pzSolvedEl = document.getElementById("pz-solved-count");
  const pzRetryBtn = document.getElementById("btn-pz-retry");
  const pzRetryLabel = document.getElementById("pz-retry-label");
  const pzBackBtn = document.getElementById("btn-pz-back");
  const pzSoundBtn = document.getElementById("btn-pz-sound");
  const pzShareBtn = document.getElementById("btn-pz-share");
  const pzHintBtn = document.getElementById("btn-pz-hint");
  const pzMenuKeyBtn = document.getElementById("btn-pz-menu");
  const pzRetryKeyBtn = document.getElementById("btn-pz-retry-key");

  // VS Bot mascot elements
  const p2BotAvatar = document.getElementById("p2-bot-avatar");
  const botCallout = document.getElementById("bot-callout");
  const botCalloutText = document.getElementById("bot-callout-text");
  const chipBotDiff = document.getElementById("chip-bot-diff");

  const DIFFICULTIES = ["EASY", "NORMAL", "HARD"];
  let botDiffIdx = 1; // NORMAL
  let botCalloutTimer = null;

  // Puzzle state
  let currentDayIdx = 0; // index 0 = DEC 5, 2026
  let activeMarks = [];
  let heartsLeft = 5;
  let lastWrongIdx = null;
  let puzzleSolved = false;
  let puzzleFailed = false;
  let hintActive = false;
  const solvedDates = new Set();

  // Hold Q tracking in Puzzles mode
  let holdQTimer = null;
  let holdQStartedAt = 0;
  let holdQExited = false;

  // Shared Mascot Animator (with .webp -> .gif fallback)
  const mascotTimers = new WeakMap();

  function attachFallback(imgEl) {
    if (!imgEl || imgEl.dataset.fallbackWired) return;
    imgEl.dataset.fallbackWired = "1";
    imgEl.addEventListener("error", () => {
      const cur = imgEl.getAttribute("src") || "";
      if (cur.endsWith(".webp")) {
        imgEl.setAttribute("src", cur.replace(/\.webp$/, ".gif"));
      }
    });
  }

  attachFallback(pzMascot);
  attachFallback(p2BotAvatar);

  function setMascotSrc(imgEl, src) {
    if (!imgEl) return;
    if (imgEl.getAttribute("src") !== src) {
      imgEl.setAttribute("src", src);
    }
  }

  function playMascotSpeech(imgEl, settledSrc, speakMs = 1050, returnToIdleAfterMs = 0) {
    if (!imgEl) return;
    const prev = mascotTimers.get(imgEl);
    if (prev) {
      clearTimeout(prev.t1);
      clearTimeout(prev.t2);
    }
    setMascotSrc(imgEl, MASCOT_ASSETS.speaking);
    const t1 = setTimeout(() => {
      setMascotSrc(imgEl, settledSrc);
      if (returnToIdleAfterMs > 0) {
        const t2 = setTimeout(() => setMascotSrc(imgEl, MASCOT_ASSETS.idle), returnToIdleAfterMs);
        mascotTimers.set(imgEl, { t1: null, t2 });
      }
    }, speakMs);
    mascotTimers.set(imgEl, { t1, t2: null });
  }

  function clearMascotTimers(imgEl) {
    const prev = mascotTimers.get(imgEl);
    if (prev) {
      clearTimeout(prev.t1);
      clearTimeout(prev.t2);
      mascotTimers.delete(imgEl);
    }
  }

  // Hearts SVG renderer
  function renderHearts(animateCrackIdx = -1) {
    if (!pzHeartsEl) return;
    const fullSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.35 10.55 20.03C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35Z"/></svg>`;
    const brokenSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L11 20.45l1.2-3.4-2.1-3.1 2.4-3.3-1.4-2.9L12 5.09Zm4.5-2.09c-1.74 0-3.41.81-4.5 2.09l.7 2.66 1.4 2.9-2.4 3.3 2.1 3.1-1.15 3.32.8-.72C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3Z"/></svg>`;

    let html = "";
    for (let i = 0; i < 5; i++) {
      const isFull = i < heartsLeft;
      const cls = `pz-heart ${isFull ? "is-full" : "is-broken"}${i === animateCrackIdx ? " is-pop" : ""}`;
      html += `<span class="${cls}" aria-hidden="true">${isFull ? fullSvg : brokenSvg}</span>`;
    }
    pzHeartsEl.innerHTML = html;
    pzHeartsEl.setAttribute("aria-label", `${heartsLeft} of 5 attempts remaining`);
  }

  function setBubble(kind, iconChar, title, body) {
    if (pzBubbleIcon) {
      pzBubbleIcon.className = `pz-bubble-icon is-${kind}`;
      pzBubbleIcon.innerHTML = iconChar;
    }
    if (pzBubbleTitle) pzBubbleTitle.textContent = title;
    if (pzBubbleBody) pzBubbleBody.textContent = body;
  }

  function renderDateDropdown() {
    if (!pzDateDropdown) return;
    pzDateDropdown.innerHTML = DAILY_PUZZLES.map((p, idx) => {
      const isActive = idx === currentDayIdx;
      const tag = solvedDates.has(p.date) ? "SOLVED" : p.title.split(" ")[0];
      return `<button type="button" class="pz-date-opt${isActive ? " is-active" : ""}" role="option" aria-selected="${isActive}" data-day-idx="${idx}">
        <span>${p.date}</span>
        <span class="pz-date-opt-tag">${tag}</span>
      </button>`;
    }).join("");

    pzDateDropdown.querySelectorAll(".pz-date-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.dayIdx);
        closeDateDropdown();
        loadPuzzle(idx);
        window.RubixoMenu?.playNavSfx?.(520);
      });
    });
  }

  function closeDateDropdown() {
    pzDateDropdown?.classList.remove("is-open");
    pzDateBtn?.setAttribute("aria-expanded", "false");
  }

  function updateSoundButtonUi() {
    const on = window.RubixoHud?.getSfxEnabled?.() ?? true;
    if (pzSoundBtn) {
      pzSoundBtn.classList.toggle("is-muted", !on);
      pzSoundBtn.setAttribute("aria-pressed", String(on));
    }
  }

  function syncCubeToPuzzle() {
    const p = DAILY_PUZZLES[currentDayIdx];
    const decos = {
      wrongIdx: lastWrongIdx,
      winIndices: puzzleSolved ? p.winLine : [],
      hintIndices: hintActive && !puzzleSolved && !puzzleFailed ? [p.solutionIdx] : [],
    };
    window.RubixoHud?.setPuzzleState?.(activeMarks, decos);
  }

  function loadPuzzle(dayIdx, opts = {}) {
    currentDayIdx = Math.max(0, Math.min(DAILY_PUZZLES.length - 1, dayIdx));
    const p = DAILY_PUZZLES[currentDayIdx];

    activeMarks = [...p.initialMarks];
    heartsLeft = 5;
    lastWrongIdx = null;
    puzzleSolved = false;
    puzzleFailed = false;
    hintActive = false;

    if (pzDateLabel) pzDateLabel.textContent = p.date;
    if (pzSolvedEl) pzSolvedEl.textContent = `Solved by ${p.solvedBy}`;
    if (pzRetryLabel) pzRetryLabel.textContent = "RETRY";
    if (pzPrevBtn) pzPrevBtn.disabled = currentDayIdx >= DAILY_PUZZLES.length - 1;
    if (pzNextBtn) pzNextBtn.disabled = currentDayIdx <= 0;

    renderHearts();
    renderDateDropdown();
    updateSoundButtonUi();

    if (opts.isRetry) {
      setBubble("info", "X", "Fresh start! Your turn as X", "No pressure. Try another square to complete a 3-in-a-row line.");
      playMascotSpeech(pzMascot, MASCOT_ASSETS.encouraging, 850, 2200);
    } else {
      setBubble("info", "X", `${p.title}: Your turn`, "You play as X. Place one mark to complete a 3-in-a-row line!");
      playMascotSpeech(pzMascot, MASCOT_ASSETS.idle, 900);
    }

    window.RubixoHud?.enterPuzzles?.(
      {
        frontColors: p.frontColors,
        topColors: p.topColors,
        marks: activeMarks,
        decorations: { wrongIdx: null, winIndices: [], hintIndices: [] },
      },
      handlePuzzleMove
    );
  }

  function handlePuzzleMove(idx) {
    if (puzzleSolved || puzzleFailed) return;
    const p = DAILY_PUZZLES[currentDayIdx];
    if (activeMarks[idx]) return; // already occupied

    if (idx === p.solutionIdx) {
      activeMarks[idx] = "X";
      lastWrongIdx = null;
      hintActive = false;
      puzzleSolved = true;
      solvedDates.add(p.date);
      syncCubeToPuzzle();
      renderDateDropdown();

      if (pzRetryLabel) pzRetryLabel.textContent = "NEXT PUZZLE";
      setBubble("win", "&#10003;", `${SQUARE_NAMES[idx]} is right!`, `Clean 3-in-a-row on ${p.date}! Ready for the next puzzle?`);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.celebrate, 1000);
      window.RubixoHud?.playUiTone?.(660, 0.14, "triangle", 0.09, 980);
      return;
    }

    // Wrong move: lose a heart, show red X badge on that square, mascot reacts warmly
    lastWrongIdx = idx;
    const tempMarks = [...activeMarks];
    tempMarks[idx] = "X";
    heartsLeft = Math.max(0, heartsLeft - 1);
    renderHearts(heartsLeft);

    window.RubixoHud?.setPuzzleState?.(tempMarks, {
      wrongIdx: idx,
      winIndices: [],
      hintIndices: hintActive ? [p.solutionIdx] : [],
    });
    window.RubixoHud?.playUiTone?.(240, 0.16, "sawtooth", 0.06, 170);

    if (heartsLeft === 0) {
      puzzleFailed = true;
      setBubble("wrong", "&#10005;", `${SQUARE_NAMES[idx]} is incorrect`, "Out of hearts! Hit Retry anytime. Zero shame, infinite tries.");
      playMascotSpeech(pzMascot, MASCOT_ASSETS.sad, 1100);
    } else if (heartsLeft === 1) {
      const sq = SQUARE_NAMES[idx];
      setBubble("wrong", "&#10005;", `${sq} is incorrect`, "One heart left! Take a breath or tap Hint for a clue.");
      playMascotSpeech(pzMascot, MASCOT_ASSETS.worried, 1050);
    } else {
      const sq = SQUARE_NAMES[idx];
      const words = ["zero", "one", "two", "three", "four", "five"][heartsLeft] || String(heartsLeft);
      setBubble("wrong", "&#10005;", `${sq} is incorrect`, `There's a better move on the cube. You still have ${words} more ${heartsLeft === 1 ? "attempt" : "attempts"}.`);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.oops, 1050, 2600);
    }
  }

  // Wire Puzzle Controls
  pzBackBtn?.addEventListener("click", () => {
    closeDateDropdown();
    window.RubixoMenu?.stepBack?.();
  });

  pzMenuKeyBtn?.addEventListener("click", () => {
    closeDateDropdown();
    window.RubixoMenu?.stepBack?.();
  });

  pzSoundBtn?.addEventListener("click", () => {
    window.RubixoHud?.toggleSfx?.();
    updateSoundButtonUi();
    window.RubixoMenu?.playNavSfx?.(520);
  });

  window.addEventListener("rubixo-sfx-sync", updateSoundButtonUi);

  pzPrevBtn?.addEventListener("click", () => {
    if (currentDayIdx < DAILY_PUZZLES.length - 1) {
      closeDateDropdown();
      loadPuzzle(currentDayIdx + 1);
      window.RubixoMenu?.playNavSfx?.(440);
    }
  });

  pzNextBtn?.addEventListener("click", () => {
    if (currentDayIdx > 0) {
      closeDateDropdown();
      loadPuzzle(currentDayIdx - 1);
      window.RubixoMenu?.playNavSfx?.(520);
    }
  });

  pzDateBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const nextOpen = !pzDateDropdown?.classList.contains("is-open");
    pzDateDropdown?.classList.toggle("is-open", nextOpen);
    pzDateBtn.setAttribute("aria-expanded", String(nextOpen));
  });

  document.addEventListener("click", (ev) => {
    if (!ev.target.closest(".pz-date-wrap")) closeDateDropdown();
  });

  pzRetryBtn?.addEventListener("click", () => {
    closeDateDropdown();
    if (puzzleSolved) {
      const nextIdx = (currentDayIdx + 1) % DAILY_PUZZLES.length;
      loadPuzzle(nextIdx);
      window.RubixoMenu?.playNavSfx?.(580);
    } else {
      loadPuzzle(currentDayIdx, { isRetry: true });
      window.RubixoMenu?.playNavSfx?.(480);
    }
  });

  pzRetryKeyBtn?.addEventListener("click", () => {
    closeDateDropdown();
    loadPuzzle(currentDayIdx, { isRetry: true });
    window.RubixoMenu?.playNavSfx?.(480);
  });

  pzHintBtn?.addEventListener("click", () => {
    if (puzzleSolved || puzzleFailed) return;
    const p = DAILY_PUZZLES[currentDayIdx];
    hintActive = true;
    syncCubeToPuzzle();
    setBubble("hint", "!", "RubiXO's Hint", p.hintText);
    playMascotSpeech(pzMascot, MASCOT_ASSETS.hint, 950);
    window.RubixoMenu?.playNavSfx?.(620);
  });

  pzShareBtn?.addEventListener("click", () => {
    const p = DAILY_PUZZLES[currentDayIdx];
    const heartsBar = "💚".repeat(heartsLeft) + "💔".repeat(5 - heartsLeft);
    const summary = `RubiX-O Daily Puzzle (${p.date}) ${puzzleSolved ? "Solved!" : "In Progress"}\n${heartsBar}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    window.RubixoMenu?.showToast?.("Copied puzzle summary!");
    window.RubixoMenu?.playNavSfx?.(560);
  });

  // Hold Q (450ms) to return to Practice menu; quick tap Q marks Top-Left (idx 0)
  window.addEventListener("keydown", (ev) => {
    if (window.RubixoMenu?.getScreen?.() !== "puzzles") return;
    const k = ev.key.toUpperCase();
    if (k === "T" && !ev.repeat) {
      ev.preventDefault();
      loadPuzzle(currentDayIdx, { isRetry: true });
      window.RubixoMenu?.playNavSfx?.(480);
      return;
    }
    if (k === "Q" && !ev.repeat) {
      holdQStartedAt = Date.now();
      holdQExited = false;
      clearTimeout(holdQTimer);
      holdQTimer = setTimeout(() => {
        holdQExited = true;
        closeDateDropdown();
        window.RubixoMenu?.stepBack?.();
      }, 450);
    }
  });

  window.addEventListener("keyup", (ev) => {
    if (window.RubixoMenu?.getScreen?.() !== "puzzles") return;
    if (ev.key.toUpperCase() === "Q") {
      clearTimeout(holdQTimer);
      if (!holdQExited && holdQStartedAt > 0 && Date.now() - holdQStartedAt < 280) {
        handlePuzzleMove(0);
      }
      holdQStartedAt = 0;
    }
  });

  // =========================================================
  // VS BOT Mascot Reactions & Difficulty Chip
  // =========================================================
  function showBotCallout(text, holdMs = 2600) {
    if (!botCallout || !botCalloutText) return;
    botCalloutText.textContent = text;
    botCallout.classList.add("is-visible");
    botCallout.setAttribute("aria-hidden", "false");
    clearTimeout(botCalloutTimer);
    if (holdMs > 0) {
      botCalloutTimer = setTimeout(() => {
        botCallout.classList.remove("is-visible");
        botCallout.setAttribute("aria-hidden", "true");
      }, holdMs);
    }
  }

  chipBotDiff?.addEventListener("click", () => {
    botDiffIdx = (botDiffIdx + 1) % DIFFICULTIES.length;
    const diff = DIFFICULTIES[botDiffIdx];
    chipBotDiff.textContent = `BOT: ${diff}`;
    window.RubixoHud?.setBotDifficulty?.(diff);
    window.RubixoMenu?.playNavSfx?.(540);
    showBotCallout(`Switched to ${diff} mode!`, 2000);
  });

  window.addEventListener("rubixo-bot-event", (ev) => {
    const { type } = ev.detail || {};
    if (!p2BotAvatar) return;

    switch (type) {
      case "greet":
        showBotCallout("Good luck! Let's cube!", 2400);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.idle, 1000);
        break;
      case "thinking":
        setMascotSrc(p2BotAvatar, MASCOT_ASSETS.thinking);
        break;
      case "spin":
        showBotCallout("Spinning for a better angle!", 1800);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.wink, 700);
        break;
      case "block":
        showBotCallout("Nice try, blocked that line!", 2400);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.wink, 900, 1800);
        break;
      case "score":
        showBotCallout("Ooh, lining up my O's!", 2400);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.celebrate, 900, 1800);
        break;
      case "center":
        showBotCallout("Claiming the center!", 2000);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.encouraging, 800, 1600);
        break;
      case "corner":
      case "move":
        showBotCallout("Your move!", 1800);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.idle, 750);
        break;
      case "win":
        showBotCallout("GG! That was a blast!", 3500);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.celebrate, 1100);
        break;
      case "lose":
        showBotCallout("Whoa, you got me! Rematch?", 3500);
        playMascotSpeech(p2BotAvatar, MASCOT_ASSETS.oops, 1100);
        break;
      default:
        setMascotSrc(p2BotAvatar, MASCOT_ASSETS.idle);
        break;
    }
  });

  window.RubixoPuzzles = {
    enter() {
      loadPuzzle(currentDayIdx);
    },
    exit() {
      clearTimeout(holdQTimer);
      clearMascotTimers(pzMascot);
      closeDateDropdown();
    },
    getBotDifficulty() {
      return DIFFICULTIES[botDiffIdx];
    },
  };

  // Support direct ?screen=puzzles boot when menu.js initializes before puzzles.js loads
  if (window.RubixoMenu?.getScreen?.() === "puzzles") {
    loadPuzzle(currentDayIdx);
  }
})();
