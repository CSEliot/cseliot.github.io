(() => {
  "use strict";

  const stage = document.getElementById("stage");
  const menuToast = document.getElementById("menu-toast");
  const propCaption = document.getElementById("prop-caption");
  const miniCube = document.getElementById("mini-cube");

  const panels = {
    main:           document.getElementById("panel-main"),
    play:           document.getElementById("panel-play"),
    "practice-menu": document.getElementById("panel-practice-menu"),
    settings:       document.getElementById("panel-settings"),
    searching:      document.getElementById("panel-searching"),
    leaderboard:    document.getElementById("panel-leaderboard"),
    howtoplay:      document.getElementById("panel-howtoplay"),
    credits:        document.getElementById("panel-credits"),
  };

  // Searching elements
  const searchStatusEl = document.getElementById("search-status");
  const searchSecondsEl = document.getElementById("search-seconds");
  const searchSubEl = document.getElementById("search-sub");
  const btnBackToMenu = document.getElementById("btn-back-to-menu");
  const chipMenu = document.getElementById("chip-menu");

  // Settings state (matches rubixo SettingsRow: SFX, Music, Credits)
  const settings = {
    sfx: 80,
    music: 80,
    lastNonZeroSfx: 80,
  };

  let currentScreen = "main"; // "main" | "play" | "practice-menu" | "puzzles" | "vsbot" | "settings" | "searching" | "match"
  let lastPlayMode = "match"; // "match" | "vsbot"
  let searchSeconds = 0;
  let searchInterval = null;
  let autoMatchTimeout = null;
  let toastTimeout = null;

  // Preserve last selected row per panel so back navigation restores where the user came from
  const lastSelectedByPanel = {};

  // Color themes for the bottom-right Selection Context Prop mini-cube
  const PROP_THEMES = {
    play:        { label: "PLAY",        front: "#e61e2a", right: "#1878f0", top: "#f8fafc", back: "#f97316", left: "#22c55e", bottom: "#facc15" },
    practice:    { label: "PRACTICE",    front: "#06b6d4", right: "#1878f0", top: "#f8fafc", back: "#0d9488", left: "#22c55e", bottom: "#facc15" },
    puzzles:     { label: "PUZZLES",     front: "#06b6d4", right: "#84cc16", top: "#f8fafc", back: "#1878f0", left: "#facc15", bottom: "#0b0c10" },
    vsbot:       { label: "VS BOT",      front: "#e61e2a", right: "#1878f0", top: "#f8fafc", back: "#facc15", left: "#06b6d4", bottom: "#0b0c10" },
    ranked:      { label: "RANKED",      front: "#e61e2a", right: "#facc15", top: "#f8fafc", back: "#b91c1c", left: "#1878f0", bottom: "#0b0c10" },
    howtoplay:   { label: "HOW TO PLAY", front: "#1878f0", right: "#38bdf8", top: "#f8fafc", back: "#0ea5e9", left: "#facc15", bottom: "#22c55e" },
    leaderboard: { label: "LEADERBOARD", front: "#facc15", right: "#f59e0b", top: "#fef08a", back: "#e61e2a", left: "#1878f0", bottom: "#0b0c10" },
    settings:    { label: "SETTINGS",    front: "#64748b", right: "#94a3b8", top: "#e2e8f0", back: "#1878f0", left: "#334155", bottom: "#0b0c10" },
    quit:        { label: "QUIT",        front: "#334155", right: "#1e293b", top: "#94a3b8", back: "#e61e2a", left: "#475569", bottom: "#0b0c10" },
    searching:   { label: "MATCHMAKING", front: "#06b6d4", right: "#facc15", top: "#67e8f9", back: "#e61e2a", left: "#1878f0", bottom: "#0b0c10" },
  };

  function showToast(msg) {
    menuToast.textContent = msg;
    menuToast.classList.add("is-shown");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => menuToast.classList.remove("is-shown"), 2200);
  }

  function playNavSfx(pitch = 440) {
    if (window.RubixoHud && typeof window.RubixoHud.playUiTone === "function") {
      window.RubixoHud.playUiTone(pitch, 0.06, "triangle", 0.05);
    }
  }

  function updateContextProp(themeKey) {
    const t = PROP_THEMES[themeKey] || PROP_THEMES.play;
    propCaption.textContent = t.label;
    const faceMap = {
      "mf-front": t.front,
      "mf-right": t.right,
      "mf-top": t.top,
      "mf-back": t.back,
      "mf-left": t.left,
      "mf-bottom": t.bottom,
    };
    Object.entries(faceMap).forEach(([cls, color]) => {
      const face = miniCube.querySelector(`.${cls}`);
      if (!face) return;
      face.querySelectorAll("span").forEach((sq) => {
        sq.style.background = color;
      });
    });
  }

  function selectRowInPanel(panelEl, rowEl) {
    if (!panelEl || !rowEl) return;
    panelEl.querySelectorAll(".menu-row").forEach((r) => {
      const active = r === rowEl;
      r.classList.toggle("is-selected", active);
      if (active) r.setAttribute("aria-current", "true");
      else r.removeAttribute("aria-current");
    });
    if (panelEl.id) lastSelectedByPanel[panelEl.id] = rowEl;
    const propKey = rowEl.dataset.prop;
    if (propKey) updateContextProp(propKey);
  }

  function getSelectedRow(panelEl) {
    return panelEl ? panelEl.querySelector(".menu-row.is-selected") || panelEl.querySelector(".menu-row") : null;
  }

  function stopSearchTimers() {
    clearInterval(searchInterval);
    clearTimeout(autoMatchTimeout);
    searchInterval = null;
    autoMatchTimeout = null;
  }

  function startSearching() {
    stopSearchTimers();
    searchSeconds = 0;
    searchSecondsEl.textContent = "0s";
    searchStatusEl.textContent = "SEARCHING FOR AN OPPONENT";
    searchStatusEl.classList.remove("is-found");
    searchSubEl.textContent = "Connecting to ranked queue...";
    setScreen("searching", { resetSelection: true });
    updateContextProp("searching");

    searchInterval = setInterval(() => {
      searchSeconds += 1;
      searchSecondsEl.textContent = `${searchSeconds}s`;
      if (searchSeconds === 2) {
        searchStatusEl.textContent = "OPPONENT FOUND!";
        searchStatusEl.classList.add("is-found");
        searchSubEl.textContent = "Launching match...";
        playNavSfx(680);
      }
    }, 1000);

    autoMatchTimeout = setTimeout(() => {
      enterMatch();
    }, 4800);
  }

  function enterMatch() {
    stopSearchTimers();
    lastPlayMode = "match";
    playNavSfx(620);
    setScreen("match");
    if (window.RubixoHud && typeof window.RubixoHud.enterMatch === "function") {
      window.RubixoHud.enterMatch();
    }
  }

  function enterVsBot() {
    stopSearchTimers();
    lastPlayMode = "vsbot";
    playNavSfx(620);
    setScreen("vsbot");
    if (window.RubixoHud && typeof window.RubixoHud.enterVsBot === "function") {
      const diff = window.RubixoPuzzles?.getBotDifficulty?.() || "NORMAL";
      window.RubixoHud.enterVsBot(diff);
    }
  }

  function setScreen(next, opts = {}) {
    if (currentScreen === "searching" && next !== "searching") {
      stopSearchTimers();
    }
    if (currentScreen === "puzzles" && next !== "puzzles") {
      window.RubixoPuzzles?.exit?.();
    }
    currentScreen = next;
    stage.dataset.screen = next;

    Object.entries(panels).forEach(([name, el]) => {
      if (el) el.classList.toggle("is-visible", name === next);
    });

    if (next === "match" || next === "vsbot" || next === "postgame" || next === "practice" || next === "puzzles") {
      if (next === "postgame") {
        const pgBtns = document.querySelectorAll("#pg-actions .pg-btn");
        pgBtns.forEach((b, i) => {
          const sel = i === 0;
          b.classList.toggle("is-selected", sel);
          if (sel) b.setAttribute("aria-current", "true");
          else b.removeAttribute("aria-current");
        });
        if (window.RubixoHud && typeof window.RubixoHud.enterPostGame === "function") {
          window.RubixoHud.enterPostGame();
        }
      } else if (next === "practice") {
        if (window.RubixoHud && typeof window.RubixoHud.enterPractice === "function") {
          window.RubixoHud.enterPractice();
        }
      } else if (next === "puzzles") {
        window.RubixoPuzzles?.enter?.();
      }
      return;
    }

    if (window.RubixoHud && typeof window.RubixoHud.exitToMenu === "function") {
      window.RubixoHud.exitToMenu();
    }

    const activePanel = panels[next];
    if (activePanel) {
      const targetRow = (!opts.resetSelection && lastSelectedByPanel[activePanel.id])
        || activePanel.querySelector(".menu-row");
      if (targetRow) selectRowInPanel(activePanel, targetRow);
    }
  }

  // Settings Volume Rendering
  function renderVolume(kind) {
    const val = settings[kind];
    if (kind === "sfx" && val > 0) settings.lastNonZeroSfx = val;
    const pctEl = document.getElementById(`vol-${kind}-pct`);
    const barsEl = document.getElementById(`vol-${kind}-bars`);
    if (pctEl) pctEl.textContent = `${val}%`;
    if (barsEl) {
      const filled = Math.round(val / 10);
      barsEl.querySelectorAll(".vol-seg").forEach((seg, idx) => {
        seg.classList.toggle("is-filled", idx < filled);
      });
    }
    if (kind === "sfx" && window.RubixoHud && typeof window.RubixoHud.setSfxVolume === "function") {
      window.RubixoHud.setSfxVolume(val / 100);
    }
  }

  function setVolume(kind, nextVal) {
    settings[kind] = Math.max(0, Math.min(100, nextVal));
    renderVolume(kind);
    playNavSfx(settings[kind] > 0 ? 480 : 280);
  }

  function stepVolume(kind, delta) {
    setVolume(kind, settings[kind] + delta);
  }

  // Sync SFX mute state back from Match drawer toggle
  window.addEventListener("rubixo-sfx-sync", (ev) => {
    const { enabled, volume } = ev.detail || {};
    settings.sfx = enabled ? Math.max(10, Math.round((volume || settings.lastNonZeroSfx / 100) * 100)) : 0;
    const pctEl = document.getElementById("vol-sfx-pct");
    const barsEl = document.getElementById("vol-sfx-bars");
    if (pctEl) pctEl.textContent = `${settings.sfx}%`;
    if (barsEl) {
      const filled = Math.round(settings.sfx / 10);
      barsEl.querySelectorAll(".vol-seg").forEach((seg, idx) => {
        seg.classList.toggle("is-filled", idx < filled);
      });
    }
  });

  // Wire all menu rows (hover selects, click triggers action)
  Object.entries(panels).forEach(([, panelEl]) => {
    if (!panelEl) return;
    panelEl.querySelectorAll(".menu-row").forEach((row) => {
      row.addEventListener("pointerenter", () => {
        if (!row.classList.contains("is-selected")) {
          selectRowInPanel(panelEl, row);
          playNavSfx(420);
        }
      });

      row.addEventListener("click", (ev) => {
        if (ev.target.closest(".vol-step-btn") || ev.target.closest(".vol-seg")) return;
        selectRowInPanel(panelEl, row);
        activateRow(row);
      });
    });
  });

  function activateRow(row) {
    const action = row.dataset.action;
    if (!action) return;

    switch (action) {
      case "open-play":
        playNavSfx(560);
        setScreen("play", { resetSelection: true });
        break;
      case "open-settings":
        playNavSfx(560);
        setScreen("settings", { resetSelection: true });
        break;
      case "back-main":
        playNavSfx(320);
        setScreen("main");
        break;
      case "start-ranked":
        playNavSfx(600);
        startSearching();
        break;
      case "enter-match":
        enterMatch();
        break;
      case "cancel-search":
        playNavSfx(300);
        setScreen("play");
        break;
      case "open-leaderboard":
        playNavSfx(560);
        setScreen("leaderboard", { resetSelection: true });
        break;
      case "open-practice":
        playNavSfx(560);
        setScreen("practice-menu", { resetSelection: true });
        break;
      case "open-puzzles":
        playNavSfx(600);
        setScreen("puzzles");
        break;
      case "open-vsbot":
        enterVsBot();
        break;
      case "open-howtoplay":
        playNavSfx(560);
        renderHtpPage(0);
        setScreen("howtoplay", { resetSelection: true });
        break;
      case "open-credits":
        playNavSfx(560);
        setScreen("credits", { resetSelection: true });
        break;
      case "back-play":
        playNavSfx(320);
        setScreen("play");
        break;
      case "back-settings":
        playNavSfx(320);
        setScreen("settings");
        break;
      case "quit":
        playNavSfx(240);
        showToast("Quit (close browser tab to exit demo)");
        break;
      default:
        break;
    }
  }

  // Group headers click to go back
  document.getElementById("hdr-play-back")?.addEventListener("click", () => {
    playNavSfx(320);
    setScreen("main");
  });
  document.getElementById("hdr-practice-back")?.addEventListener("click", () => {
    playNavSfx(320);
    setScreen("play");
  });
  document.getElementById("hdr-settings-back")?.addEventListener("click", () => {
    playNavSfx(320);
    setScreen("main");
  });

  // Volume step buttons & direct clickable volume segments
  document.querySelectorAll(".vol-step-btn").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      stepVolume(btn.dataset.vol, Number(btn.dataset.delta));
    });
  });

  document.querySelectorAll(".vol-seg").forEach((seg) => {
    seg.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const kind = seg.dataset.vol;
      const targetVal = Number(seg.dataset.val);
      const parentRow = seg.closest(".menu-row");
      if (parentRow) selectRowInPanel(panels.settings, parentRow);
      // Clicking the 10% bar when already at 10% mutes to 0%
      setVolume(kind, targetVal === 10 && settings[kind] === 10 ? 0 : targetVal);
    });
  });

  // Back to Main Menu from live Match HUD
  btnBackToMenu?.addEventListener("click", () => {
    playNavSfx(320);
    setScreen("main");
  });
  chipMenu?.addEventListener("click", () => {
    playNavSfx(320);
    setScreen("main");
  });

  function stepBack() {
    if (currentScreen === "play" || currentScreen === "settings" || currentScreen === "leaderboard" || currentScreen === "postgame") {
      playNavSfx(320);
      setScreen("main");
    } else if (currentScreen === "searching" || currentScreen === "howtoplay" || currentScreen === "practice" || currentScreen === "practice-menu") {
      playNavSfx(300);
      setScreen("play");
    } else if (currentScreen === "puzzles" || currentScreen === "vsbot") {
      playNavSfx(300);
      setScreen("practice-menu");
    } else if (currentScreen === "credits") {
      playNavSfx(300);
      setScreen("settings");
    }
  }

  // How To Play 4-Page Guide (Page 4 matches concept art verbatim)
  const HTP_PAGES = [
    {
      title: "The Goal",
      bullets: [
        "Play Tic-Tac-Toe across all 6 faces of a 3D Rubik's Cube.",
        "Take turns placing your X or O marker on the front face.",
        "Twist rows and columns to disrupt your opponent's lines.",
        "Plan ahead for where every sticker lands once solved.",
      ],
    },
    {
      title: "Shuffle Phase",
      bullets: [
        "Each match begins with 26 alternating turns.",
        "On your turn: place one marker or spin a cube layer.",
        "You have 15 seconds per turn before the turn passes.",
        "Marks stick to cubelets and travel with every spin.",
      ],
    },
    {
      title: "Reveal Phase",
      bullets: [
        "When all 26 turns finish, the Reveal Phase begins.",
        "The cube automatically unscrambles back to solved colors.",
        "Every X and O marker rides back to its true face.",
        "Hidden 3-in-a-row lines lock in for final scoring.",
      ],
    },
    {
      title: "Scoring",
      bullets: [
        "Scored on the solved cube.",
        "Per face: 8 lines - 3 rows, 3 columns, 2 diagonals.",
        "Each completed line is 1 point.",
        "Lines never cross faces. Most points wins.",
      ],
    },
  ];
  let htpIndex = 3;

  const htpTabEl = document.getElementById("htp-tab");
  const htpBulletsEl = document.getElementById("htp-bullets");
  const htpDotsEl = document.getElementById("htp-dots");
  const htpPrevBtn = document.getElementById("htp-prev");
  const htpNextBtn = document.getElementById("htp-next");
  const htpCounterEl = document.getElementById("htp-counter");

  function renderHtpPage(idx) {
    htpIndex = Math.max(0, Math.min(HTP_PAGES.length - 1, idx));
    const page = HTP_PAGES[htpIndex];
    if (htpTabEl) htpTabEl.textContent = page.title;
    if (htpBulletsEl) {
      htpBulletsEl.innerHTML = page.bullets.map((b) => `<li>${b}</li>`).join("");
    }
    if (htpCounterEl) htpCounterEl.textContent = `${htpIndex + 1} / ${HTP_PAGES.length}`;
    if (htpPrevBtn) htpPrevBtn.disabled = htpIndex === 0;
    if (htpNextBtn) htpNextBtn.disabled = htpIndex === HTP_PAGES.length - 1;
    if (htpDotsEl) {
      htpDotsEl.innerHTML = HTP_PAGES.map((p, i) => `
        <button type="button" class="htp-dot${i === htpIndex ? " is-active" : ""}" role="tab" aria-selected="${i === htpIndex}" aria-label="Page ${i + 1}: ${p.title}" data-htp-dot="${i}"></button>
      `).join("");
      htpDotsEl.querySelectorAll(".htp-dot").forEach((d) => {
        d.addEventListener("click", () => {
          renderHtpPage(Number(d.dataset.htpDot));
          playNavSfx(460);
        });
      });
    }
  }

  htpPrevBtn?.addEventListener("click", () => {
    if (htpIndex > 0) { renderHtpPage(htpIndex - 1); playNavSfx(420); }
  });
  htpNextBtn?.addEventListener("click", () => {
    if (htpIndex < HTP_PAGES.length - 1) { renderHtpPage(htpIndex + 1); playNavSfx(480); }
  });

  // Practice HUD control buttons
  document.getElementById("btn-pr-menu")?.addEventListener("click", () => {
    playNavSfx(300);
    setScreen("play");
  });
  document.getElementById("btn-pr-shuffle")?.addEventListener("click", () => {
    playNavSfx(520);
    if (window.RubixoHud && typeof window.RubixoHud.shufflePracticeCube === "function") {
      window.RubixoHud.shufflePracticeCube();
    }
  });

  // Populate Leaderboard v2 (Menu) and Post-Game v3 (Match Over) Top-10 tables
  const MENU_LB_DATA = [
    { rank: 1,  name: "Bazadough", pct: "75%" },
    { rank: 2,  name: "CSEliot",   pct: "20%", self: true },
    { rank: 3,  name: "Kaelen",    pct: "15%" },
    { rank: 4,  name: "Vexor",     pct: "12%" },
    { rank: 5,  name: "NoraX",     pct: "10%" },
    { rank: 6,  name: "Tactix",    pct: "8%" },
    { rank: 7,  name: "Zenith",    pct: "6%" },
    { rank: 8,  name: "PyroCube",  pct: "5%" },
    { rank: 9,  name: "Mako",      pct: "4%" },
    { rank: 10, name: "Pixel",     pct: "3%" },
  ];

  const PG_LB_DATA = [
    { rank: 1,  name: "Bazadough", pct: "75%" },
    { rank: 2,  name: "Kaelen",    pct: "68%" },
    { rank: 3,  name: "Vexor",     pct: "62%" },
    { rank: 4,  name: "NoraX",     pct: "55%" },
    { rank: 5,  name: "Tactix",    pct: "49%" },
    { rank: 6,  name: "Zenith",    pct: "44%" },
    { rank: 7,  name: "PyroCube",  pct: "39%" },
    { rank: 8,  name: "Mako",      pct: "34%" },
    { rank: 9,  name: "Pixel",     pct: "29%" },
    { rank: 10, name: "Aero",      pct: "25%" },
  ];

  const menuLbContainer = document.getElementById("menu-lb-rows");
  if (menuLbContainer) {
    menuLbContainer.innerHTML = MENU_LB_DATA.map((r) => `
      <div class="lb-row${r.self ? " is-self" : ""}" role="row">
        <span class="lb-rank" role="cell">${r.rank}</span>
        <span class="lb-name" role="cell">${r.self ? '<img class="lb-avatar" src="assets/avatar-p1.png" alt="" draggable="false" />' : ""}${r.name}</span>
        <span class="lb-pct" role="cell">${r.pct}</span>
      </div>
    `).join("");
  }

  const pgLbContainer = document.getElementById("pg-lb-rows");
  if (pgLbContainer) {
    pgLbContainer.innerHTML = PG_LB_DATA.map((r) => `
      <div class="pg-lb-row${r.rank <= 3 ? ` is-rank-${r.rank}` : ""}" role="row">
        <span class="pg-rank" role="cell">#${r.rank}</span>
        <span class="pg-player" role="cell">${r.name}</span>
        <span class="pg-pct" role="cell">${r.pct}</span>
      </div>
    `).join("");
  }

  // Post-Game interactive buttons (REPLAY, MAIN MENU, SNAP BACK)
  const pgActionsEl = document.getElementById("pg-actions");
  function selectPgBtn(btn) {
    if (!pgActionsEl || !btn) return;
    pgActionsEl.querySelectorAll(".pg-btn").forEach((b) => {
      const sel = b === btn;
      b.classList.toggle("is-selected", sel);
      if (sel) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  }

  function activatePgBtn(btn) {
    const act = btn?.dataset.pgAction;
    if (act === "replay") {
      if (lastPlayMode === "vsbot") enterVsBot();
      else enterMatch();
    } else if (act === "main-menu") {
      playNavSfx(320);
      setScreen("main");
    } else if (act === "snap-back") {
      playNavSfx(520);
      if (window.RubixoHud && typeof window.RubixoHud.snapCube === "function") {
        window.RubixoHud.snapCube();
      }
    }
  }

  pgActionsEl?.querySelectorAll(".pg-btn").forEach((btn) => {
    btn.addEventListener("pointerenter", () => {
      if (!btn.classList.contains("is-selected")) {
        selectPgBtn(btn);
        playNavSfx(420);
      }
    });
    btn.addEventListener("click", () => {
      selectPgBtn(btn);
      activatePgBtn(btn);
    });
  });

  window.addEventListener("rubixo-open-postgame", (ev) => {
    const detail = ev.detail || {};
    const headlineEl = document.getElementById("pg-headline");
    if (headlineEl && detail.winner) {
      headlineEl.textContent = detail.winner === "P1" ? "YOU WIN" : "YOU LOSE";
    }
    setScreen("postgame");
  });

  // Keyboard navigation when in menu, practice, puzzles, or post-game screens
  window.addEventListener("keydown", (ev) => {
    if (currentScreen === "match" || currentScreen === "vsbot") return;

    if (currentScreen === "puzzles") {
      if (ev.key === "Escape") {
        ev.preventDefault();
        stepBack();
      }
      return;
    }

    if (currentScreen === "practice") {
      if (ev.key === "Escape" || ev.key === "q" || ev.key === "Q") {
        ev.preventDefault();
        stepBack();
      } else if (ev.key === "t" || ev.key === "T") {
        ev.preventDefault();
        playNavSfx(520);
        if (window.RubixoHud && typeof window.RubixoHud.shufflePracticeCube === "function") {
          window.RubixoHud.shufflePracticeCube();
        }
      }
      return;
    }

    if (currentScreen === "howtoplay") {
      if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
        if (htpIndex > 0) { ev.preventDefault(); renderHtpPage(htpIndex - 1); playNavSfx(420); }
        return;
      }
      if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
        if (htpIndex < HTP_PAGES.length - 1) { ev.preventDefault(); renderHtpPage(htpIndex + 1); playNavSfx(480); }
        return;
      }
    }

    if (currentScreen === "postgame") {
      if (ev.key === "Escape" || ev.key === "Backspace" || ev.key === "q" || ev.key === "Q") {
        ev.preventDefault();
        stepBack();
        return;
      }
      const pgBtns = Array.from(document.querySelectorAll("#pg-actions .pg-btn"));
      if (pgBtns.length === 0) return;
      const cur = document.querySelector("#pg-actions .pg-btn.is-selected") || pgBtns[0];
      const idx = Math.max(0, pgBtns.indexOf(cur));
      if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
        ev.preventDefault();
        selectPgBtn(pgBtns[(idx + 1) % pgBtns.length]);
        playNavSfx(420);
      } else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
        ev.preventDefault();
        selectPgBtn(pgBtns[(idx - 1 + pgBtns.length) % pgBtns.length]);
        playNavSfx(420);
      } else if (ev.key === "Enter" || ev.key === " ") {
        const focused = document.activeElement;
        if (focused && (focused.tagName === "A" || (focused.tagName === "BUTTON" && !focused.classList.contains("pg-btn")))) {
          return;
        }
        ev.preventDefault();
        activatePgBtn(cur);
      }
      return;
    }

    const activePanel = panels[currentScreen];
    if (!activePanel) return;

    if (ev.key === "Escape" || ev.key === "Backspace") {
      ev.preventDefault();
      stepBack();
      return;
    }

    const rows = Array.from(activePanel.querySelectorAll(".menu-row"));
    if (rows.length === 0) return;
    const current = getSelectedRow(activePanel);
    const idx = Math.max(0, rows.indexOf(current));

    if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
      ev.preventDefault();
      const next = rows[(idx + 1) % rows.length];
      selectRowInPanel(activePanel, next);
      playNavSfx(420);
    } else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
      ev.preventDefault();
      const prev = rows[(idx - 1 + rows.length) % rows.length];
      selectRowInPanel(activePanel, prev);
      playNavSfx(420);
    } else if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
      if (currentScreen === "settings") {
        const kind = current?.dataset.volRow;
        if (kind) { ev.preventDefault(); stepVolume(kind, -10); }
      } else if (currentScreen === "play" || currentScreen === "practice-menu") {
        ev.preventDefault();
        stepBack();
      }
    } else if (currentScreen === "settings" && (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D")) {
      const kind = current?.dataset.volRow;
      if (kind) { ev.preventDefault(); stepVolume(kind, 10); }
    } else if (ev.key === "Enter" || ev.key === " ") {
      // Do not hijack native activation on Tab-focused non-row buttons/links (back headers, +/-, segments, ASSETS)
      const focused = document.activeElement;
      if (focused && (focused.tagName === "A" || (focused.tagName === "BUTTON" && !focused.classList.contains("menu-row")))) {
        return;
      }
      ev.preventDefault();
      if (current) activateRow(current);
    }
  });

  // Init Settings bars & boot onto Main Menu (or ?screen=... for direct testing)
  renderVolume("sfx");
  renderVolume("music");

  const params = new URLSearchParams(window.location.search);
  const initial = params.get("screen");
  const initialPage = Number(params.get("page"));
  renderHtpPage(Number.isFinite(initialPage) && initialPage >= 1 ? initialPage - 1 : 3);

  const VALID_SCREENS = ["play", "practice-menu", "puzzles", "vsbot", "settings", "searching", "match", "leaderboard", "postgame", "practice", "howtoplay", "credits"];
  if (VALID_SCREENS.includes(initial)) {
    if (initial === "searching") startSearching();
    else if (initial === "match") enterMatch();
    else if (initial === "vsbot") enterVsBot();
    else setScreen(initial, { resetSelection: true });
  } else {
    setScreen("main", { resetSelection: true });
  }

  window.RubixoMenu = {
    setScreen,
    stepBack,
    showToast,
    playNavSfx,
    getScreen: () => currentScreen,
  };
})();
