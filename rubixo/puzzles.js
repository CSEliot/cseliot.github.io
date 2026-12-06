(() => {
  "use strict";

  const STORAGE_KEY = "rubixo_puzzles_v0_completed";
  const FACES = ["O", "G", "W", "B", "R", "Y"];
  const TIERS = ["easy", "medium", "hard"];
  const TIER_LABELS = { easy: "Easy", medium: "Medium", hard: "Hard" };

  const WIN_PATTERNS = [
    [1, 2, 3], [4, 5, 6], [7, 8, 9],
    [1, 4, 7], [2, 5, 8], [3, 6, 9],
    [1, 5, 9], [3, 5, 7],
  ];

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

  // Exact 9 authored puzzles from Server/data/puzzles/catalog.json (schemaVersion 1)
  const PUZZLE_CATALOG = [
    {
      id: "easy-finish-a-diagonal",
      contentVersion: 1,
      title: "Finish a diagonal",
      difficulty: "easy",
      learningObjective: "Find either of two diagonal scoring placements.",
      playerMark: "X",
      start: {
        markers: { O1: "X", O2: "O", O3: "X", O4: "O", O5: "X", O6: "O" },
        playableFaces: ["O"],
        remainingTurns: 1,
      },
      solution: {
        accepted: {
          O7: { feedback: "O7 completes the O3-O5-O7 diagonal for one point." },
          O9: { feedback: "O9 completes the O1-O5-O9 diagonal for one point." },
        },
        incorrectFeedback: {
          O8: "O8 adds a mark in the bottom row but leaves both diagonal scoring spots open.",
        },
      },
      defaultIncorrectFeedback: "Look for two X marks that already share a diagonal.",
      completionExplanation: "Both diagonals share O5. Either open corner completes a line for X and finishes 1-0.",
    },
    {
      id: "easy-two-diagonals",
      contentVersion: 1,
      title: "Score both diagonals",
      difficulty: "easy",
      learningObjective: "See how one placement can finish two lines on a single face.",
      playerMark: "X",
      start: {
        markers: { Y1: "X", Y2: "O", Y3: "X", Y4: "O", Y6: "O", Y7: "X", Y8: "O", Y9: "X" },
        playableFaces: ["Y"],
        remainingTurns: 1,
      },
      solution: {
        accepted: {
          Y5: { feedback: "Y5 completes Y1-Y5-Y9 and Y3-Y5-Y7 for two points." },
        },
      },
      defaultIncorrectFeedback: "Trace both pairs of opposite yellow corners to their shared sticker.",
      completionExplanation: "Each completed diagonal counts separately. The shared center turns four corner marks into two points, finishing 2-0.",
    },
    {
      id: "easy-score-and-block",
      contentVersion: 1,
      title: "Score and block",
      difficulty: "easy",
      learningObjective: "Choose the scoring placement that also blocks the opponent's last chance to score.",
      playerMark: "O",
      start: {
        markers: { R1: "X", R2: "X", R4: "O", R5: "O", R7: "O", R8: "X", R9: "X" },
        playableFaces: ["R"],
        remainingTurns: 2,
      },
      solution: {
        accepted: {
          R3: {
            feedback: "R3 completes O's diagonal and blocks X's top row.",
            opponentMove: "R6",
          },
        },
        incorrectFeedback: {
          R6: "R6 completes your middle row for one point. X could tie by taking R3.",
        },
      },
      defaultIncorrectFeedback: "Look for the scoring sticker that also sits in X's unfinished top row.",
      completionExplanation: "R3 scores O's R3-R5-R7 diagonal. X's reply at R6 scores zero, so O wins 1-0.",
    },
    {
      id: "medium-score-two-lines",
      contentVersion: 1,
      title: "Score two lines",
      difficulty: "medium",
      learningObjective: "Find a single placement that scores two lines before the opponent replies.",
      playerMark: "X",
      start: {
        markers: { G1: "X", G2: "X", G5: "X", G7: "X", G4: "O", G6: "O", B5: "O", B9: "O" },
        playableFaces: ["O", "G", "W", "B", "R", "Y"],
        remainingTurns: 2,
      },
      solution: {
        accepted: {
          G3: {
            feedback: "G3 completes the G1-G2-G3 row and G3-G5-G7 diagonal for two points.",
            opponentMove: "B1",
          },
        },
        incorrectFeedback: {
          G8: "G8 completes one column. With O's scoring reply at B1, that would leave the score tied.",
          B1: "B1 blocks O's blue diagonal. Playing there gives up the chance to score two green lines this turn.",
        },
      },
      defaultIncorrectFeedback: "Look for an empty green sticker shared by two lines you can finish.",
      completionExplanation: "G3 scores twice. O's B1 reply completes B1-B5-B9 for one point, so X finishes 2-1.",
    },
    {
      id: "medium-deny-a-double",
      contentVersion: 1,
      title: "Deny a two-point reply",
      difficulty: "medium",
      learningObjective: "Give up a one-point opportunity to block a two-point reply on another face.",
      playerMark: "X",
      start: {
        markers: { G1: "O", G2: "O", G5: "O", G7: "O", B1: "X", B2: "X", W1: "X", R1: "X" },
        playableFaces: ["O", "G", "W", "B", "R", "Y"],
        remainingTurns: 2,
      },
      solution: {
        accepted: {
          G3: {
            feedback: "G3 blocks both O's top row and diagonal on green.",
            opponentMove: "B3",
          },
        },
        incorrectFeedback: {
          B3: "B3 scores one. O could answer at G3 to score twice and win 2-1.",
        },
      },
      defaultIncorrectFeedback: "Find an empty green sticker shared by two lines O could finish.",
      completionExplanation: "X takes G3 to block both green lines. O's scripted reply at B3 blocks X's blue row. With that reply, neither side scores and the puzzle ends 0-0.",
    },
    {
      id: "medium-balance-two-faces",
      contentVersion: 1,
      title: "Score while covering a threat",
      difficulty: "medium",
      learningObjective: "Compare three one-point moves and choose the one that also denies a two-point reply.",
      playerMark: "X",
      start: {
        markers: { W1: "O", W3: "O", W9: "O", W7: "O", W4: "X", W6: "X", G1: "O", G2: "O", B1: "X", B2: "X", Y1: "X", Y2: "X" },
        playableFaces: ["O", "G", "W", "B", "R", "Y"],
        remainingTurns: 2,
      },
      solution: {
        accepted: {
          W5: {
            feedback: "W5 scores the white middle row and blocks both O diagonals.",
            opponentMove: "G3",
          },
        },
        incorrectFeedback: {
          B3: "B3 scores one and leaves W5 open for O to score two.",
          Y3: "Y3 scores one. The white center scores just as much and also blocks both diagonals.",
          G3: "G3 blocks one green point and leaves both O diagonals open at W5.",
        },
      },
      defaultIncorrectFeedback: "Compare where you can score with where O can score twice.",
      completionExplanation: "W5 scores one and denies the two-point reply. O takes the green row at G3, finishing 1-1. Either of the other one-point openings exposes a 1-2 loss.",
    },
    {
      id: "hard-fork-two-diagonals",
      contentVersion: 1,
      title: "Set up a fork",
      difficulty: "hard",
      learningObjective: "Create two scoring threats with one placement, then finish the line O leaves open.",
      playerMark: "X",
      start: {
        markers: { W1: "X", W3: "X", W2: "O", B2: "O" },
        playableFaces: ["O", "G", "W", "B", "R", "Y"],
        remainingTurns: 3,
      },
      solution: {
        accepted: {
          W5: {
            feedback: "W5 sets up both white diagonals. X can score at W7 or W9, and O has only one reply.",
            opponentMove: "W9",
            next: {
              accepted: {
                W7: { feedback: "W7 completes W3-W5-W7 for one point." },
              },
              incorrectFeedback: {
                W4: "W4 sets up the left column for a later turn. With one placement left, finish the open diagonal now.",
              },
              defaultIncorrectFeedback: "O blocked the diagonal ending at W9. Find the open end of the other diagonal.",
            },
          },
          W7: {
            feedback: "W7 sets up the left column at W4 and the W3-W5-W7 diagonal at W5.",
            opponentMove: "W5",
            next: {
              accepted: {
                W4: { feedback: "O blocked the diagonal at W5. W4 completes W1-W4-W7 for one point." },
              },
              defaultIncorrectFeedback: "O took the center. Look for the gap in the left column.",
            },
          },
          W9: {
            feedback: "W9 sets up the W1-W5-W9 diagonal at W5 and the right column at W6.",
            opponentMove: "W6",
            next: {
              accepted: {
                W5: { feedback: "O blocked the right column at W6. W5 completes W1-W5-W9 for one point." },
              },
              defaultIncorrectFeedback: "O took the gap in the right column. Look for the gap in the diagonal.",
            },
          },
        },
        incorrectFeedback: {
          W4: "W4 sets up one threat in the left column. O could stop it by taking W7.",
          W6: "W6 sets up one threat in the right column. O could stop it by taking W9.",
        },
      },
      defaultIncorrectFeedback: "Look for a white placement that creates two lines with different empty scoring stickers.",
      completionExplanation: "W5 sets up two diagonals. W7 and W9 each set up a diagonal and a column. O can block one threat, and finishing the other wins 1-0.",
    },
    {
      id: "hard-follow-the-reply",
      contentVersion: 1,
      title: "Follow the opponent's block",
      difficulty: "hard",
      learningObjective: "Score on either of two faces, then follow up on the face the opponent leaves open.",
      playerMark: "X",
      start: {
        markers: { B1: "X", B2: "X", B6: "X", G1: "X", G2: "X", G6: "X", B4: "O", G4: "O", O2: "O", W2: "O", R2: "O", Y2: "O" },
        playableFaces: ["O", "G", "W", "B", "R", "Y"],
        remainingTurns: 3,
      },
      solution: {
        accepted: {
          B3: {
            feedback: "B3 scores the blue top row and sets up the right column at B9.",
            opponentMove: "G3",
            next: {
              accepted: {
                B9: { feedback: "O blocked the green row. B9 finishes the blue right column for a second point." },
              },
              incorrectFeedback: {
                G9: "G9 runs into O's block at G3. The blue right column is still open.",
              },
              defaultIncorrectFeedback: "Follow the open end of the blue right column.",
            },
          },
          G3: {
            feedback: "G3 scores the green top row and sets up the right column at G9.",
            opponentMove: "B3",
            next: {
              accepted: {
                G9: { feedback: "O blocked the blue row. G9 finishes the green right column for a second point." },
              },
              incorrectFeedback: {
                B9: "B9 runs into O's block at B3. The green right column is still open.",
              },
              defaultIncorrectFeedback: "Follow the open end of the green right column.",
            },
          },
        },
        incorrectFeedback: {
          B9: "B9 prepares a column. O could take B3 to block the blue top row and right column, leaving you at most one point.",
          G9: "G9 prepares a column. O could take G3 to block the green top row and right column, leaving you at most one point.",
        },
      },
      defaultIncorrectFeedback: "Start by completing a top row that also sets up a column.",
      completionExplanation: "Blue and green offer the same plan. Taking a top row prepares a column on that face. O blocks the other top row, and you finish the open column to win 2-0.",
    },
    {
      id: "hard-build-a-three-point-lead",
      contentVersion: 1,
      title: "Build a three-point lead",
      difficulty: "hard",
      learningObjective: "Order three placements to score four points and finish three points ahead.",
      playerMark: "X",
      start: {
        markers: { G1: "X", G2: "X", G5: "X", G7: "X", B1: "X", B2: "X", Y1: "X", Y2: "X", Y6: "X", G4: "O", G6: "O", G8: "O", G9: "O", W1: "O", W2: "O", B4: "O", Y5: "O", R2: "O" },
        playableFaces: ["O", "G", "W", "B", "R", "Y"],
        remainingTurns: 5,
      },
      solution: {
        accepted: {
          G3: {
            feedback: "G3 scores the green row and diagonal. It also takes away O's scoring move in the right column.",
            opponentMove: "B3",
            next: {
              accepted: {
                Y3: {
                  feedback: "Y3 scores the yellow top row and sets up the right column.",
                  opponentMove: "W3",
                  next: {
                    accepted: {
                      Y9: { feedback: "Y9 completes Y3-Y6-Y9 for your fourth point." },
                    },
                    defaultIncorrectFeedback: "Use your final placement to complete the yellow right column.",
                  },
                },
              },
              incorrectFeedback: {
                W3: "W3 blocks the white row and leaves Y3 open for O to shut down both yellow points.",
                Y9: "Y9 sets up a double at Y3. O could take Y3 first and stop both yellow lines.",
              },
              defaultIncorrectFeedback: "Find a move that scores now and creates a line for your last placement.",
            },
          },
        },
        incorrectFeedback: {
          Y3: "Y3 scores a point. O could answer at G3 to score one and deny both green points.",
          B3: "B3 scores a point. O could take G3 to win a point and close both green lines.",
        },
      },
      defaultIncorrectFeedback: "Secure the two-point move before O can take that sticker.",
      completionExplanation: "G3 gives X two points. O blocks blue at B3, then scores the white row after X takes Y3. Y9 finishes the yellow column, giving X a 4-1 win.",
    },
  ];

  // Elements
  const pzMascot = document.getElementById("pz-mascot");
  const pzBubbleIcon = document.getElementById("pz-bubble-icon");
  const pzBubbleTitle = document.getElementById("pz-bubble-title");
  const pzBubbleBody = document.getElementById("pz-bubble-body");
  const pzHeartsEl = document.getElementById("pz-hearts");
  const pzFaceBar = document.getElementById("pz-face-bar");
  const pzDiffTabs = {
    easy: document.getElementById("btn-pz-diff-easy"),
    medium: document.getElementById("btn-pz-diff-medium"),
    hard: document.getElementById("btn-pz-diff-hard"),
  };
  const pzDiffProgs = {
    easy: document.getElementById("pz-prog-easy"),
    medium: document.getElementById("pz-prog-medium"),
    hard: document.getElementById("pz-prog-hard"),
  };
  const pzSelectLabel = document.getElementById("pz-select-label");
  const pzSelectBtn = document.getElementById("btn-pz-select");
  const pzDropdown = document.getElementById("pz-puzzle-dropdown");
  const pzPrevBtn = document.getElementById("btn-pz-prev");
  const pzNextBtn = document.getElementById("btn-pz-next");
  const pzPlayerMarkEl = document.getElementById("pz-player-mark");
  const pzTurnsLeftEl = document.getElementById("pz-turns-left");
  const pzScoreEl = document.getElementById("pz-score");
  const pzProgressStat = document.getElementById("pz-progress-stat");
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
  let botDiffIdx = 1;
  let botCalloutTimer = null;

  // Progression state (persisted by puzzle ID per PUZZLES_V0)
  function loadCompletedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveCompletedIds(set) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {
      // storage unavailable
    }
  }

  const completedIds = loadCompletedIds();

  function puzzlesForTier(tier) {
    return PUZZLE_CATALOG.filter((p) => p.difficulty === tier);
  }

  function tierCompletedCount(tier) {
    return puzzlesForTier(tier).filter((p) => completedIds.has(p.id)).length;
  }

  function isTierComplete(tier) {
    const list = puzzlesForTier(tier);
    return list.length > 0 && list.every((p) => completedIds.has(p.id));
  }

  function isTierUnlocked(tier) {
    if (tier === "easy") return true;
    if (tier === "medium") return isTierComplete("easy");
    if (tier === "hard") return isTierComplete("medium");
    return false;
  }

  // Active Puzzle state
  let currentTier = "easy";
  let currentTierIndex = 0;
  let activeMarkers = {};
  let activeStep = null;
  let remainingTurns = 1;
  let heartsLeft = 5;
  let wrongPreviewId = null;
  let replyHighlightId = null;
  let awaitingReply = false;
  let replyTimer = null;
  let puzzleSolved = false;
  let puzzleFailed = false;
  let hintActive = false;
  let nextActionMode = "retry"; // "retry" | "next-puzzle" | "next-tier"

  // Hold Q tracking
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

  function playMascotSpeech(imgEl, settledSrc, speakMs = 950, returnToIdleAfterMs = 0) {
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

  function evaluateScores(markers) {
    const scores = { X: 0, O: 0 };
    const winIdsByMark = { X: [], O: [] };
    for (const face of FACES) {
      for (const pat of WIN_PATTERNS) {
        const ids = pat.map((n) => `${face}${n}`);
        const vals = ids.map((id) => markers[id] || "");
        if (vals[0] && vals[0] === vals[1] && vals[1] === vals[2]) {
          scores[vals[0]] += 1;
          winIdsByMark[vals[0]].push(...ids);
        }
      }
    }
    return {
      scores,
      winIdsByMark: {
        X: Array.from(new Set(winIdsByMark.X)),
        O: Array.from(new Set(winIdsByMark.O)),
      },
    };
  }

  function currentPuzzle() {
    const list = puzzlesForTier(currentTier);
    return list[Math.max(0, Math.min(list.length - 1, currentTierIndex))] || PUZZLE_CATALOG[0];
  }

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

  function updateDifficultyTabs() {
    for (const tier of TIERS) {
      const btn = pzDiffTabs[tier];
      const prog = pzDiffProgs[tier];
      if (!btn || !prog) continue;
      const unlocked = isTierUnlocked(tier);
      const count = tierCompletedCount(tier);
      const total = puzzlesForTier(tier).length;
      const active = tier === currentTier;

      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-locked", !unlocked);
      btn.classList.toggle("is-complete", unlocked && count === total);
      btn.setAttribute("aria-selected", String(active));
      btn.title = unlocked
        ? `${TIER_LABELS[tier]} (${count}/${total})`
        : `Complete all ${TIER_LABELS[tier === "medium" ? "easy" : "medium"]} puzzles to unlock`;
      prog.textContent = unlocked ? `${count}/${total}` : "LOCKED";
    }
  }

  function updateFaceBar(activeFaceOverride = null) {
    if (!pzFaceBar) return;
    const p = currentPuzzle();
    const activeFace = activeFaceOverride || window.RubixoHud?.getPuzzleActiveFace?.() || p.start.playableFaces[0];
    pzFaceBar.querySelectorAll(".pz-face-btn").forEach((btn) => {
      const face = btn.dataset.face;
      const playable = p.start.playableFaces.includes(face);
      const hasMarks = Object.keys(activeMarkers).some((id) => id.startsWith(face) && activeMarkers[id]);
      btn.classList.toggle("is-active", face === activeFace);
      btn.classList.toggle("is-locked", !playable);
      btn.classList.toggle("has-marks", hasMarks);
    });
  }

  function updateMetaStrip() {
    const p = currentPuzzle();
    if (pzPlayerMarkEl) {
      pzPlayerMarkEl.textContent = `PLAY AS ${p.playerMark}`;
      pzPlayerMarkEl.className = `pz-mark-pill ${p.playerMark === "X" ? "is-x" : "is-o"}`;
    }
    if (pzTurnsLeftEl) {
      pzTurnsLeftEl.textContent = `TURNS: ${remainingTurns}`;
    }
    if (pzScoreEl) {
      const { scores } = evaluateScores(activeMarkers);
      pzScoreEl.textContent = `X ${scores.X} - ${scores.O} O`;
    }
    if (pzProgressStat) {
      const count = tierCompletedCount(currentTier);
      const total = puzzlesForTier(currentTier).length;
      const allDone = completedIds.size;
      pzProgressStat.textContent = `${TIER_LABELS[currentTier]}: ${count} / ${total} Completed (${allDone}/9 Total)`;
    }
  }

  function renderPuzzleDropdown() {
    if (!pzDropdown) return;
    const list = puzzlesForTier(currentTier);
    pzDropdown.innerHTML = list.map((p, idx) => {
      const isActive = idx === currentTierIndex;
      const done = completedIds.has(p.id);
      return `<button type="button" class="pz-date-opt${isActive ? " is-active" : ""}" role="option" aria-selected="${isActive}" data-pz-idx="${idx}">
        <span>${idx + 1}. ${p.title}</span>
        <span class="pz-date-opt-tag">${done ? "SOLVED" : `${p.playerMark}`}</span>
      </button>`;
    }).join("");

    pzDropdown.querySelectorAll(".pz-date-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.pzIdx);
        closeDropdown();
        loadPuzzle(currentTier, idx);
        window.RubixoMenu?.playNavSfx?.(520);
      });
    });
  }

  function closeDropdown() {
    pzDropdown?.classList.remove("is-open");
    pzSelectBtn?.setAttribute("aria-expanded", "false");
  }

  function updateSoundButtonUi() {
    const on = window.RubixoHud?.getSfxEnabled?.() ?? true;
    if (pzSoundBtn) {
      pzSoundBtn.classList.toggle("is-muted", !on);
      pzSoundBtn.setAttribute("aria-pressed", String(on));
    }
  }

  function syncCubeVisuals(overrideMarkers = null) {
    const p = currentPuzzle();
    const markersToDraw = overrideMarkers || activeMarkers;
    const { winIdsByMark } = evaluateScores(markersToDraw);
    const hintIds = hintActive && !puzzleSolved && !puzzleFailed && activeStep
      ? [Object.keys(activeStep.accepted)[0]].filter(Boolean)
      : [];

    window.RubixoHud?.setPuzzleState?.(markersToDraw, {
      wrongId: wrongPreviewId,
      winIds: puzzleSolved ? winIdsByMark[p.playerMark] : [],
      replyId: replyHighlightId,
      hintIds,
    });
    updateFaceBar();
    updateMetaStrip();
  }

  function loadPuzzle(tier, idxInTier, opts = {}) {
    clearTimeout(replyTimer);
    awaitingReply = false;
    currentTier = TIERS.includes(tier) && isTierUnlocked(tier) ? tier : "easy";
    const list = puzzlesForTier(currentTier);
    currentTierIndex = Math.max(0, Math.min(list.length - 1, idxInTier));
    const p = currentPuzzle();

    activeMarkers = { ...p.start.markers };
    activeStep = p.solution;
    remainingTurns = p.start.remainingTurns;
    heartsLeft = 5;
    wrongPreviewId = null;
    replyHighlightId = null;
    puzzleSolved = false;
    puzzleFailed = false;
    hintActive = false;
    nextActionMode = "retry";

    if (pzSelectLabel) pzSelectLabel.textContent = `${currentTierIndex + 1}/${list.length} ${p.title}`;
    if (pzRetryLabel) pzRetryLabel.textContent = "RETRY";
    if (pzPrevBtn) pzPrevBtn.disabled = currentTierIndex <= 0;
    if (pzNextBtn) pzNextBtn.disabled = currentTierIndex >= list.length - 1;

    renderHearts();
    updateDifficultyTabs();
    renderPuzzleDropdown();
    updateMetaStrip();
    updateSoundButtonUi();

    const firstAccepted = Object.keys(p.solution.accepted)[0];
    const startFace = p.start.playableFaces.length === 1
      ? p.start.playableFaces[0]
      : (firstAccepted ? firstAccepted[0] : p.start.playableFaces[0]);

    if (opts.isRetry) {
      setBubble("info", p.playerMark, `Fresh start (${p.title})`, `${p.learningObjective} You play as ${p.playerMark}.`);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.encouraging, 800, 2200);
    } else {
      const doneTag = completedIds.has(p.id) ? " (Solved)" : "";
      setBubble("info", p.playerMark, `${p.title}${doneTag}`, `${p.learningObjective} Play as ${p.playerMark}.`);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.idle, 800);
    }

    window.RubixoHud?.enterPuzzles?.(
      {
        markers: activeMarkers,
        playableFaces: p.start.playableFaces,
        activeFace: startFace,
        decorations: { wrongId: null, winIds: [], replyId: null, hintIds: [] },
      },
      handlePuzzleMove
    );
    updateFaceBar(startFace);
  }

  function completePuzzle(p) {
    puzzleSolved = true;
    const wasMediumUnlocked = isTierUnlocked("medium");
    const wasHardUnlocked = isTierUnlocked("hard");

    completedIds.add(p.id);
    saveCompletedIds(completedIds);
    updateDifficultyTabs();
    renderPuzzleDropdown();
    syncCubeVisuals();

    const nowMediumUnlocked = !wasMediumUnlocked && isTierUnlocked("medium");
    const nowHardUnlocked = !wasHardUnlocked && isTierUnlocked("hard");

    let headline = "Puzzle Complete!";
    if (nowMediumUnlocked) {
      headline = "Medium Tier Unlocked!";
      nextActionMode = "next-tier";
      if (pzRetryLabel) pzRetryLabel.textContent = "PLAY MEDIUM";
    } else if (nowHardUnlocked) {
      headline = "Hard Tier Unlocked!";
      nextActionMode = "next-tier";
      if (pzRetryLabel) pzRetryLabel.textContent = "PLAY HARD";
    } else {
      const list = puzzlesForTier(currentTier);
      if (currentTierIndex < list.length - 1) {
        nextActionMode = "next-puzzle";
        if (pzRetryLabel) pzRetryLabel.textContent = "NEXT PUZZLE";
      } else if (completedIds.size === PUZZLE_CATALOG.length) {
        headline = "All 9 Puzzles Solved!";
        nextActionMode = "retry";
        if (pzRetryLabel) pzRetryLabel.textContent = "REPLAY";
      } else {
        nextActionMode = "next-puzzle";
        if (pzRetryLabel) pzRetryLabel.textContent = "NEXT PUZZLE";
      }
    }

    setBubble("win", "&#10003;", headline, p.completionExplanation);
    playMascotSpeech(pzMascot, MASCOT_ASSETS.celebrate, 950);
    window.RubixoHud?.playUiTone?.(660, 0.14, "triangle", 0.09, 980);
  }

  function handlePuzzleMove(stickerId) {
    if (puzzleSolved || puzzleFailed || awaitingReply || !activeStep) return;
    const p = currentPuzzle();
    const face = stickerId[0];

    // Illegal placement: locked face or occupied sticker -> hearts stay intact per PUZZLES_V0
    if (!p.start.playableFaces.includes(face)) {
      setBubble("info", p.playerMark, `${face} face is locked`, `This ${p.difficulty} puzzle uses face ${p.start.playableFaces.join(", ")} only.`);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.encouraging, 650, 1800);
      return;
    }
    if (activeMarkers[stickerId]) {
      setBubble("info", p.playerMark, `${stickerId} is occupied`, `Pick an empty sticker on ${p.start.playableFaces.length === 1 ? `face ${face}` : "the cube"}.`);
      return;
    }

    const acceptedEntry = activeStep.accepted?.[stickerId];
    if (acceptedEntry) {
      activeMarkers[stickerId] = p.playerMark;
      remainingTurns = Math.max(0, remainingTurns - 1);
      wrongPreviewId = null;
      replyHighlightId = null;
      hintActive = false;
      syncCubeVisuals();
      window.RubixoHud?.playUiTone?.(540, 0.11, "triangle", 0.08, 760);

      if (acceptedEntry.opponentMove) {
        awaitingReply = true;
        const oppMark = p.playerMark === "X" ? "O" : "X";
        setBubble("win", "&#10003;", `${stickerId} is right!`, acceptedEntry.feedback);
        playMascotSpeech(pzMascot, MASCOT_ASSETS.encouraging, 600);

        replyTimer = setTimeout(() => {
          awaitingReply = false;
          const replyId = acceptedEntry.opponentMove;
          activeMarkers[replyId] = oppMark;
          remainingTurns = Math.max(0, remainingTurns - 1);
          replyHighlightId = replyId;

          const curFace = window.RubixoHud?.getPuzzleActiveFace?.();
          if (replyId[0] !== curFace) {
            window.RubixoHud?.focusPuzzleFace?.(replyId[0]);
          }
          syncCubeVisuals();
          window.RubixoHud?.playUiTone?.(360, 0.11, "triangle", 0.07, 480);

          if (acceptedEntry.next) {
            activeStep = acceptedEntry.next;
            setBubble("info", p.playerMark, `Opponent played ${replyId}`, `${acceptedEntry.feedback} Your turn!`);
            playMascotSpeech(pzMascot, MASCOT_ASSETS.idle, 750);
          } else {
            completePuzzle(p);
          }
        }, 680);
        return;
      }

      if (acceptedEntry.next) {
        activeStep = acceptedEntry.next;
        setBubble("info", p.playerMark, `${stickerId} accepted`, acceptedEntry.feedback);
        syncCubeVisuals();
      } else {
        completePuzzle(p);
      }
      return;
    }

    // Incorrect legal placement: cost 1 heart, keep activeMarkers/step/remainingTurns intact
    heartsLeft = Math.max(0, heartsLeft - 1);
    wrongPreviewId = stickerId;
    renderHearts(heartsLeft);
    syncCubeVisuals({ ...activeMarkers, [stickerId]: p.playerMark });
    window.RubixoHud?.playUiTone?.(240, 0.16, "sawtooth", 0.06, 170);

    const msg =
      activeStep.incorrectFeedback?.[stickerId] ||
      activeStep.defaultIncorrectFeedback ||
      p.defaultIncorrectFeedback;

    if (heartsLeft === 0) {
      puzzleFailed = true;
      setBubble("wrong", "&#10005;", `${stickerId} is incorrect`, `${msg} Out of hearts - hit Retry anytime!`);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.sad, 1050);
    } else if (heartsLeft === 1) {
      setBubble("wrong", "&#10005;", `${stickerId} is incorrect (1 heart left)`, msg);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.worried, 1000);
    } else {
      setBubble("wrong", "&#10005;", `${stickerId} is incorrect`, msg);
      playMascotSpeech(pzMascot, MASCOT_ASSETS.oops, 950, 2600);
    }
  }

  // Wire Face Bar
  pzFaceBar?.querySelectorAll(".pz-face-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const face = btn.dataset.face;
      window.RubixoHud?.focusPuzzleFace?.(face);
      updateFaceBar(face);
      window.RubixoMenu?.playNavSfx?.(480);
    });
  });

  window.addEventListener("rubixo-puzzle-face", (ev) => {
    updateFaceBar(ev.detail?.face);
  });

  // Wire Difficulty Tabs (Easy -> Medium -> Hard unlock chain)
  for (const tier of TIERS) {
    pzDiffTabs[tier]?.addEventListener("click", () => {
      closeDropdown();
      if (!isTierUnlocked(tier)) {
        const prereq = tier === "medium" ? "Easy" : "Medium";
        const done = tierCompletedCount(tier === "medium" ? "easy" : "medium");
        const total = puzzlesForTier(tier === "medium" ? "easy" : "medium").length;
        setBubble(
          "hint",
          "!",
          `${TIER_LABELS[tier]} is locked`,
          `Complete all ${total} ${prereq} puzzles first (${done}/${total} solved).`
        );
        playMascotSpeech(pzMascot, MASCOT_ASSETS.encouraging, 850, 2200);
        window.RubixoMenu?.playNavSfx?.(280);
        return;
      }
      const list = puzzlesForTier(tier);
      const firstUnsolved = list.findIndex((p) => !completedIds.has(p.id));
      loadPuzzle(tier, firstUnsolved !== -1 ? firstUnsolved : 0);
      window.RubixoMenu?.playNavSfx?.(560);
    });
  }

  // Wire Puzzle Switcher & Controls
  pzBackBtn?.addEventListener("click", () => {
    closeDropdown();
    window.RubixoMenu?.stepBack?.();
  });

  pzMenuKeyBtn?.addEventListener("click", () => {
    closeDropdown();
    window.RubixoMenu?.stepBack?.();
  });

  pzSoundBtn?.addEventListener("click", () => {
    window.RubixoHud?.toggleSfx?.();
    updateSoundButtonUi();
    window.RubixoMenu?.playNavSfx?.(520);
  });

  window.addEventListener("rubixo-sfx-sync", updateSoundButtonUi);

  pzPrevBtn?.addEventListener("click", () => {
    if (currentTierIndex > 0) {
      closeDropdown();
      loadPuzzle(currentTier, currentTierIndex - 1);
      window.RubixoMenu?.playNavSfx?.(440);
    }
  });

  pzNextBtn?.addEventListener("click", () => {
    const list = puzzlesForTier(currentTier);
    if (currentTierIndex < list.length - 1) {
      closeDropdown();
      loadPuzzle(currentTier, currentTierIndex + 1);
      window.RubixoMenu?.playNavSfx?.(520);
    }
  });

  pzSelectBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const nextOpen = !pzDropdown?.classList.contains("is-open");
    pzDropdown?.classList.toggle("is-open", nextOpen);
    pzSelectBtn.setAttribute("aria-expanded", String(nextOpen));
  });

  document.addEventListener("click", (ev) => {
    if (!ev.target.closest(".pz-select-wrap")) closeDropdown();
  });

  pzRetryBtn?.addEventListener("click", () => {
    closeDropdown();
    if (nextActionMode === "next-tier") {
      const nextTier = currentTier === "easy" ? "medium" : "hard";
      loadPuzzle(nextTier, 0);
      window.RubixoMenu?.playNavSfx?.(600);
      return;
    }
    if (nextActionMode === "next-puzzle") {
      const list = puzzlesForTier(currentTier);
      const nextIdx = (currentTierIndex + 1) % list.length;
      loadPuzzle(currentTier, nextIdx);
      window.RubixoMenu?.playNavSfx?.(580);
      return;
    }
    loadPuzzle(currentTier, currentTierIndex, { isRetry: true });
    window.RubixoMenu?.playNavSfx?.(480);
  });

  pzRetryKeyBtn?.addEventListener("click", () => {
    closeDropdown();
    loadPuzzle(currentTier, currentTierIndex, { isRetry: true });
    window.RubixoMenu?.playNavSfx?.(480);
  });

  pzHintBtn?.addEventListener("click", () => {
    if (puzzleSolved || puzzleFailed || awaitingReply || !activeStep) return;
    const targetId = Object.keys(activeStep.accepted || {})[0];
    if (!targetId) return;
    hintActive = true;
    const face = targetId[0];
    if (face !== window.RubixoHud?.getPuzzleActiveFace?.()) {
      window.RubixoHud?.focusPuzzleFace?.(face);
    }
    syncCubeVisuals();
    const p = currentPuzzle();
    setBubble("hint", "!", "RubiXO's Hint", activeStep.defaultIncorrectFeedback || p.defaultIncorrectFeedback);
    playMascotSpeech(pzMascot, MASCOT_ASSETS.hint, 900);
    window.RubixoMenu?.playNavSfx?.(620);
  });

  pzShareBtn?.addEventListener("click", () => {
    const p = currentPuzzle();
    const heartsBar = "💚".repeat(heartsLeft) + "💔".repeat(5 - heartsLeft);
    const summary = `RubiX-O Puzzle [${TIER_LABELS[currentTier]}]: ${p.title} ${puzzleSolved ? "Solved!" : "In Progress"}\n${heartsBar}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    window.RubixoMenu?.showToast?.("Copied puzzle summary!");
    window.RubixoMenu?.playNavSfx?.(560);
  });

  // Hold Q (450ms) to return to Practice menu; quick tap Q targets <activeFace>1
  window.addEventListener("keydown", (ev) => {
    if (window.RubixoMenu?.getScreen?.() !== "puzzles") return;
    const k = ev.key.toUpperCase();
    if (k === "T" && !ev.repeat) {
      ev.preventDefault();
      loadPuzzle(currentTier, currentTierIndex, { isRetry: true });
      window.RubixoMenu?.playNavSfx?.(480);
      return;
    }
    if (k === "Q" && !ev.repeat) {
      holdQStartedAt = Date.now();
      holdQExited = false;
      clearTimeout(holdQTimer);
      holdQTimer = setTimeout(() => {
        holdQExited = true;
        closeDropdown();
        window.RubixoMenu?.stepBack?.();
      }, 450);
    }
  });

  window.addEventListener("keyup", (ev) => {
    if (window.RubixoMenu?.getScreen?.() !== "puzzles") return;
    if (ev.key.toUpperCase() === "Q") {
      clearTimeout(holdQTimer);
      if (!holdQExited && holdQStartedAt > 0 && Date.now() - holdQStartedAt < 280) {
        const face = window.RubixoHud?.getPuzzleActiveFace?.() || "G";
        handlePuzzleMove(`${face}1`);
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
      loadPuzzle(currentTier, currentTierIndex);
    },
    exit() {
      clearTimeout(holdQTimer);
      clearTimeout(replyTimer);
      awaitingReply = false;
      clearMascotTimers(pzMascot);
      closeDropdown();
    },
    getBotDifficulty() {
      return DIFFICULTIES[botDiffIdx];
    },
  };

  if (window.RubixoMenu?.getScreen?.() === "puzzles") {
    loadPuzzle(currentTier, currentTierIndex);
  }
})();
