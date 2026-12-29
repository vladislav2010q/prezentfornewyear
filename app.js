(function () {
  "use strict";

  const data = window.WRAPPED_DATA;
  const app = document.getElementById("app");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const total = data.screens.length;

  let position = "intro";
  let screenIndex = 0;
  let coverDetail = null;
  let transitionLocked = false;
  let touchStartX = 0;
  let touchStartY = 0;

  let introProgress = 0;
  let introHolding = false;
  let introDone = false;
  let introRaf = null;
  let introLastTs = 0;

  let gameStep = 0;
  let gameAnswered = null;
  let gameScore = 0;
  let gameFinished = false;

  const iconPaths = {
    chat: "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.4 3.4A.6.6 0 0 1 4.6 19V16H4a.01.01 0 0 1-.01-.01V6.5Z",
    clock: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 4v5l3.6 2.2",
    video: "M4 7.5A2.5 2.5 0 0 1 6.5 5h7A2.5 2.5 0 0 1 16 7.5v9A2.5 2.5 0 0 1 13.5 19h-7A2.5 2.5 0 0 1 4 16.5v-9Zm12 3.2 4-2.4v8.4l-4-2.4"
  };

  function icon(name) {
    return `<svg class="row-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name]}"/></svg>`;
  }

  function count(value, suffix) {
    const s = suffix || "";
    return `<span class="count" data-count="${value}" data-suffix="${s}">${value}${s}</span>`;
  }

  function animateCounts(root) {
    if (reduceMotion.matches) return;
    root.querySelectorAll(".count[data-count]").forEach((el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      if (!target) return;
      const start = performance.now();
      const duration = 650;
      function frame(now) {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1 && document.contains(el)) requestAnimationFrame(frame);
        else el.textContent = target + suffix;
      }
      el.textContent = "0" + suffix;
      requestAnimationFrame(frame);
    });
  }

  function barsMarkup(values, className) {
    return `
      <div class="${className}" aria-hidden="true">
        ${values.map((h, i) => `<span class="chart-bar" style="--h:${h}%;--i:${i}"></span>`).join("")}
      </div>
    `;
  }

  function towersMarkup(chart) {
    return `
      <div class="tower-chart" aria-hidden="true">
        ${chart.data.map((h, i) => `<span class="tower" style="--h:${h}%;--i:${i}"></span>`).join("")}
      </div>
      <div class="tower-labels" aria-hidden="true">
        ${chart.labels.map((label) => `<span>${label}</span>`).join("")}
      </div>
    `;
  }

  /* ---------- Заставка ---------- */

  function cardMarkup(card) {
    const isDetail = coverDetail === card.id;
    const isAway = coverDetail && !isDetail;
    const state = isDetail ? "is-detail" : isAway ? "is-away" : "";
    return `
      <button class="deck-card ${card.theme}-card ${state}" type="button" data-card="${card.id}"
        aria-pressed="${isDetail}" aria-label="${card.detail.title}">
        <span class="card-badge">${card.icon}</span>
        <span class="card-name">${card.label} <span class="card-heart">♥</span></span>
        <span class="card-rows">
          ${card.rows.map((row) => {
            const parts = row.text.split(" ");
            return `<span class="card-row">${icon(row.icon)}<span class="row-text"><b>${parts[0]}</b><small>${parts.slice(1).join(" ")}</small></span></span>`;
          }).join("")}
        </span>
      </button>
    `;
  }

  function detailMarkup(card) {
    return `
      <aside class="detail-panel ${card.theme}-detail ${coverDetail ? "is-open" : ""}" aria-label="${card.detail.title}">
        <button class="detail-close" type="button" aria-label="Закрыть">×</button>
        <p class="detail-title">${card.detail.title}</p>
        <ul class="detail-lines">
          ${card.detail.lines.map((line) => `<li>${line}</li>`).join("")}
        </ul>
        <div class="detail-stat">
          <span class="detail-stat-value">${card.detail.statValue}</span>
          <span class="detail-stat-label">${card.detail.statLabel}</span>
        </div>
        <p class="detail-chart-label">Сообщения по дням</p>
        ${barsMarkup(card.detail.bars, "detail-bars")}
        <p class="detail-chart-label">${card.detail.towersLabel}</p>
        ${towersMarkup({ data: card.detail.towers, labels: ["00", "04", "08", "12", "16", "20", "24"] })}
        <p class="detail-note">${data.demoLabel}</p>
      </aside>
    `;
  }

  /* ---------- Стартовый экран ---------- */

  const HEART_PATH = "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

  function introMarkup() {
    const intro = data.intro;
    return `
      <section class="screen intro-screen enter-right" aria-label="${intro.title} ${intro.year}">
        <div class="cover-decor" aria-hidden="true">
          <span class="glow glow-a"></span>
          <span class="glow glow-b"></span>
          <span class="glow glow-c"></span>
          <span class="shape star star-a">✦</span>
          <span class="shape star star-b">✦</span>
          <span class="shape star star-c">✦</span>
          <span class="shape ring ring-a"></span>
        </div>

        <div class="intro-inner">
          <p class="top-mark" aria-hidden="true"></p>

          <header class="intro-header">
            <h1 class="intro-title">${intro.title} <span class="title-year">${intro.year}</span></h1>
            <p class="intro-names">
              <span class="name-her">${intro.names[0]}</span><span class="intro-names-heart" aria-hidden="true">♥</span><span class="name-me">${intro.names[1]}</span>
            </p>
          </header>

          <div class="intro-heart-wrap">
            <span class="heart-ring" aria-hidden="true"></span>
            <span class="burst-heart bh1" aria-hidden="true">♥</span>
            <span class="burst-heart bh2" aria-hidden="true">♥</span>
            <span class="burst-heart bh3" aria-hidden="true">♥</span>
            <span class="burst-heart bh4" aria-hidden="true">♥</span>
            <span class="burst-heart bh5" aria-hidden="true">♥</span>
            <span class="burst-heart bh6" aria-hidden="true">♥</span>
            <button class="intro-heart" id="intro-heart" type="button" aria-label="Зажать сердце, чтобы открыть итоги">
              <svg class="heart-svg" viewBox="0 0 24 24" aria-hidden="true">
                <defs>
                  <linearGradient id="heartFillGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#ff8296"></stop>
                    <stop offset="100%" stop-color="#e0284f"></stop>
                  </linearGradient>
                  <clipPath id="heartClip">
                    <rect id="heart-clip-rect" x="0" y="24" width="24" height="0"></rect>
                  </clipPath>
                </defs>
                <path class="heart-base" d="${HEART_PATH}"></path>
                <g clip-path="url(#heartClip)"><path d="${HEART_PATH}" fill="url(#heartFillGrad)"></path></g>
              </svg>
            </button>
          </div>

          <p class="intro-hint" id="intro-hint">${intro.hint}</p>
          <p class="intro-demo">${data.demoLabel}</p>
        </div>
      </section>
    `;
  }

  function finishIntro() {
    introDone = true;
    introHolding = false;
    const screen = document.querySelector(".intro-screen");
    const btn = document.getElementById("intro-heart");
    if (btn) btn.classList.add("is-complete");
    if (screen) {
      screen.classList.remove("enter-right");
      void screen.offsetWidth;
      screen.classList.add("is-opening");
    }
    window.setTimeout(() => {
      position = "story";
      screenIndex = 0;
      renderStory("next");
    }, reduceMotion.matches ? 250 : 700);
  }

  function bindIntroHold(btn) {
    const rect = btn.querySelector("#heart-clip-rect");
    const hint = document.getElementById("intro-hint");

    function setProgress(p) {
      introProgress = Math.max(0, Math.min(1, p));
      const h = introProgress * 24;
      rect.setAttribute("y", String(24 - h));
      rect.setAttribute("height", String(h));
      btn.style.setProperty("--p", introProgress.toFixed(3));
      if (hint) {
        hint.textContent = introDone
          ? "Открываю…"
          : introProgress > 0.62 && introProgress < 1
            ? "Ещё чуть-чуть…"
            : data.intro.hint;
      }
      if (introProgress >= 1 && !introDone) finishIntro();
    }

    function loop(ts) {
      if (!document.contains(btn)) { introRaf = null; return; }
      const dt = introLastTs ? ts - introLastTs : 16;
      introLastTs = ts;
      const fillMs = reduceMotion.matches ? 650 : 1400;
      setProgress(introProgress + (introHolding ? dt / fillMs : -dt / 900));
      introRaf = introDone ? null : requestAnimationFrame(loop);
    }

    function startLoop() {
      if (!introRaf && !introDone) {
        introLastTs = 0;
        introRaf = requestAnimationFrame(loop);
      }
    }

    function press(event) {
      if (introDone) return;
      if (event) event.preventDefault();
      introHolding = true;
      btn.classList.add("is-holding");
      startLoop();
    }

    function release() {
      if (introDone) return;
      introHolding = false;
      btn.classList.remove("is-holding");
      startLoop();
    }

    btn.addEventListener("pointerdown", (event) => {
      if (btn.setPointerCapture && event.pointerId !== undefined) {
        try { btn.setPointerCapture(event.pointerId); } catch (e) { /* noop */ }
      }
      press(event);
    });
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("lostpointercapture", release);
    btn.addEventListener("contextmenu", (event) => event.preventDefault());
    btn.addEventListener("keydown", (event) => {
      if ((event.key === " " || event.key === "Enter") && !event.repeat) press(event);
    });
    btn.addEventListener("keyup", (event) => {
      if (event.key === " " || event.key === "Enter") release();
    });
    btn.addEventListener("blur", release);
  }

  function coverMarkup() {
    const detailCard = data.cover.cards.find((card) => card.id === coverDetail);
    return `
      <section class="screen cover ${coverDetail ? "has-detail" : ""}" aria-label="${data.cover.title}">
        <div class="cover-decor" aria-hidden="true">
          <span class="glow glow-a"></span>
          <span class="glow glow-b"></span>
          <span class="glow glow-c"></span>
          <span class="shape heart heart-a">♥</span>
          <span class="shape heart heart-b">♥</span>
          <span class="shape star star-a">✦</span>
          <span class="shape star star-b">✦</span>
          <span class="shape star star-c">✦</span>
          <span class="shape ring ring-a"></span>
          <span class="shape plane">➤</span>
        </div>

        <div class="top-mark" aria-hidden="true"></div>

        <header class="cover-header">
          <h1 class="cover-title">Итоги <span class="title-year">2026</span></h1>
          <p class="cover-underline" aria-hidden="true"></p>
          <p class="cover-subtitle">${data.cover.subtitle} ♥</p>
        </header>

        <div class="cover-stage">
          <div class="deck" aria-label="Карточки итогов">
            ${data.cover.cards.map(cardMarkup).join("")}
          </div>
          ${detailCard ? detailMarkup(detailCard) : ""}
        </div>

        <div class="cover-actions">
          <button class="primary-button" id="start-button" type="button">${data.cover.startButton}</button>
          <p class="demo-label">${data.demoLabel}</p>
        </div>
      </section>
    `;
  }

  /* ---------- Визуализации экранов ---------- */

  function statChip(label, inner, tone) {
    return `<div class="stat-chip ${tone || ""}"><span class="stat-chip-label">${label}</span><span class="stat-chip-value">${inner}</span></div>`;
  }

  function scaleMarkup(screen) {
    return `
      <div class="viz-wrap scale-scene">
        <svg class="scale-streams" viewBox="0 0 320 210" aria-hidden="true">
          <path class="flow-line flow-her" d="M -10 46 C 80 12, 170 118, 330 66" />
          <path class="flow-line flow-me" d="M -10 166 C 90 196, 180 58, 330 142" />
          <circle class="flow-dot dot-her" cx="70" cy="38" r="7" />
          <circle class="flow-dot dot-me" cx="250" cy="150" r="8" />
          <circle class="flow-dot dot-her" cx="215" cy="86" r="5" />
          <circle class="flow-dot dot-me" cx="110" cy="152" r="5" />
        </svg>
        <div class="scale-center">
          <span class="scale-total">${count(screen.total)}</span>
          <span class="scale-caption">сообщений вместе</span>
        </div>
        <div class="scale-side side-her">
          <span class="scale-side-label">Она</span>
          <span class="scale-side-value">${count(screen.her.count)} · ${count(screen.her.percent, "%")}</span>
        </div>
        <div class="scale-side side-me">
          <span class="scale-side-label">Я</span>
          <span class="scale-side-value">${count(screen.me.count)} · ${count(screen.me.percent, "%")}</span>
        </div>
      </div>
    `;
  }

  function voiceMarkup(screen) {
    const half = Math.ceil(screen.wave.length / 2);
    return `
      <div class="viz-wrap">
        <div class="voice-total">
          <span class="voice-total-value">${count(screen.totalMin, " мин")}</span>
          <span class="voice-total-caption">голосовых вместе · ${screen.count} сообщений</span>
        </div>
        <div class="voice-wave" aria-hidden="true">
          ${screen.wave.map((h, i) => `<span class="voice-bar ${i < half ? "bar-her" : "bar-me"}" style="--h:${h}px;--d:-${i * 0.22}s"></span>`).join("")}
        </div>
        <div class="stat-row">
          ${statChip("Её голосовые", count(screen.herMin, " мин"), "tone-her")}
          ${statChip("Мои голосовые", count(screen.meMin, " мин"), "tone-me")}
          ${statChip("Самое длинное", count(screen.longestMin, " мин"), "tone-both")}
        </div>
      </div>
    `;
  }

  function orbsMarkup(screen, withLine) {
    const line = withLine
      ? `<svg class="orbs-line" viewBox="0 0 320 240" preserveAspectRatio="none" aria-hidden="true"><polyline points="${screen.orbs.map((o) => `${o.x * 3.2},${o.y * 2.4}`).join(" ")}" /></svg>`
      : "";
    return `
      <div class="orbs-scene">
        ${line}
        ${screen.orbs.map((o) => `<span class="mini-orb" style="left:${o.x}%;top:${o.y}%;width:${o.size}px;height:${o.size}px"></span>`).join("")}
      </div>
    `;
  }

  function circlesMarkup(screen) {
    return `
      <div class="viz-wrap">
        <div class="circles-center">
          <span class="circles-total">${count(screen.total)}</span>
          <span class="circles-caption">кружочков вместе</span>
        </div>
        ${orbsMarkup(screen, false)}
        <div class="stat-row">
          ${statChip("Её кружочки", count(screen.her), "tone-her")}
          ${statChip("Мои кружочки", count(screen.me), "tone-me")}
          ${statChip("Общая длительность", count(screen.durationMin, " мин"), "tone-both")}
          ${statChip("Самый активный день", `${screen.activeDay} <small>${screen.activeDayNote}</small>`, "tone-both")}
        </div>
      </div>
    `;
  }

  function recordMarkup(screen) {
    return `
      <div class="viz-wrap">
        ${orbsMarkup(screen, true)}
        <div class="record-stats">
          <div class="record-main">
            <span class="record-value">${count(screen.max)}</span>
            <span class="record-label">кружочков подряд</span>
          </div>
          <div class="stat-row">
            ${statChip("Дата рекорда", `${screen.date} <small>${screen.dateNote}</small>`, "tone-both")}
            ${statChip("Длительность разговора", count(screen.durationMin, " мин"), "tone-both")}
          </div>
        </div>
      </div>
    `;
  }

  function smoothPath(points) {
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      d += ` Q ${points[i].x} ${points[i].y} ${midX} ${midY}`;
    }
    const last = points[points.length - 1];
    d += ` L ${last.x} ${last.y}`;
    return d;
  }

  function activeDayMarkup(screen) {
    const W = 320;
    const H = 180;
    const base = 158;
    const pts = screen.points.map((v, i) => ({
      x: 14 + i * ((W - 28) / (screen.points.length - 1)),
      y: base - (v / 100) * 128
    }));
    const peakIndex = screen.points.indexOf(Math.max(...screen.points));
    const peak = pts[peakIndex];
    return `
      <div class="viz-wrap">
        <div class="curve-wrap">
          <svg class="curve-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
            <path class="curve-area" d="${smoothPath(pts)} L ${pts[pts.length - 1].x} ${base} L ${pts[0].x} ${base} Z" />
            <path class="curve-line" pathLength="100" d="${smoothPath(pts)}" />
            <circle class="curve-peak" cx="${peak.x}" cy="${peak.y}" r="6" />
          </svg>
          <div class="curve-labels" aria-hidden="true">
            ${screen.labels.map((label) => `<span>${label}</span>`).join("")}
          </div>
        </div>
        <div class="stat-row">
          ${statChip("Дата", `${screen.date} <small>${screen.dateNote}</small>`, "tone-both")}
          ${statChip("Сообщений за день", count(screen.messages), "tone-both")}
          ${statChip("Самый активный час", `${screen.peakHour} <small>${screen.peakNote}</small>`, "tone-both")}
        </div>
      </div>
    `;
  }

  function weekdayMarkup(screen) {
    return `
      <div class="viz-wrap">
        <div class="week-chart" aria-label="Активность по дням недели">
          ${screen.days.map((day, i) => `
            <div class="week-col ${i === screen.peakIndex ? "is-peak" : ""}">
              ${i === screen.peakIndex ? `<span class="week-value">${count(day.value)}</span>` : ""}
              <span class="week-bar" style="--h:${day.height}%;--i:${i}"></span>
              <span class="week-label">${day.label}</span>
            </div>
          `).join("")}
        </div>
        <p class="week-note">Самый активный · ${screen.days[screen.peakIndex].label} · ${count(screen.days[screen.peakIndex].value)}</p>
      </div>
    `;
  }

  function arcCircle(arc, color, width, opacity) {
    const R = 84;
    const C = 2 * Math.PI * R;
    const len = (arc.sweep / 360) * C;
    const off = -(arc.from / 360) * C;
    return `<circle cx="110" cy="110" r="${R}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${off}" transform="rotate(-90 110 110)"><animate attributeName="stroke-dashoffset" values="${off + C * 0.25};${off}" dur="900ms" fill="freeze" /></circle>`;
  }

  function timeMarkup(screen) {
    let ticks = "";
    for (let i = 0; i < 12; i++) {
      const angle = (i * 30 * Math.PI) / 180;
      const x1 = 110 + Math.sin(angle) * 66;
      const y1 = 110 - Math.cos(angle) * 66;
      const x2 = 110 + Math.sin(angle) * 72;
      const y2 = 110 - Math.cos(angle) * 72;
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" />`;
    }
    return `
      <div class="viz-wrap time-scene">
        <div class="stars-scene" aria-hidden="true"><span>✦</span><span>✦</span><span>✦</span></div>
        <div class="time-dial-wrap">
          <svg class="time-dial" viewBox="0 0 220 220" aria-hidden="true">
            <circle class="dial-face" cx="110" cy="110" r="98" />
            <g class="dial-ticks">${ticks}</g>
            ${arcCircle(screen.arcs.her, "#36B9AE", 10, 0.75)}
            ${arcCircle(screen.arcs.me, "#A88BEF", 10, 0.8)}
            ${arcCircle(screen.arcs.both, "#FFFFFF", 13, 0.95)}
          </svg>
          <div class="time-center">
            <span class="time-center-value">${screen.overlapHour}</span>
            <span class="time-center-label">мы оба онлайн</span>
          </div>
        </div>
        <div class="dial-legend" aria-hidden="true">
          <span><i class="legend-her"></i>Она</span>
          <span><i class="legend-me"></i>Я</span>
          <span><i class="legend-both"></i>Вместе</span>
        </div>
        <div class="stat-row">
          ${statChip("После полуночи", count(screen.nightCount), "tone-both")}
          ${statChip("Ночной пик", `${screen.nightPeak} <small>${screen.nightNote}</small>`, "tone-both")}
        </div>
      </div>
    `;
  }

  function wordsMarkup(screen) {
    const word = (w, cls) => `<span class="cloud-word ${cls}" style="left:${w.x}%;top:${w.y}%;font-size:${w.size}px">${w.text}</span>`;
    return `
      <div class="viz-wrap">
        <div class="word-cloud" aria-label="Частые слова">
          ${screen.her.map((w) => word(w, "word-her")).join("")}
          ${screen.me.map((w) => word(w, "word-me")).join("")}
          ${screen.common.map((w) => word(w, "word-common")).join("")}
        </div>
        <div class="stat-row">
          ${statChip("Самая частая общая фраза", `${screen.commonPhrase.text} · ${count(screen.commonPhrase.count)}`, "tone-both")}
        </div>
        <div class="cloud-legend" aria-hidden="true">
          <span class="word-her">Она</span><span class="word-common">Мы оба</span><span class="word-me">Я</span>
        </div>
      </div>
    `;
  }

  function emojiPanel(label, list, freq, tone) {
    return `
      <div class="emoji-panel ${tone}">
        <p class="emoji-panel-label">${label}</p>
        <div class="emoji-list">
          ${list.map((em) => `
            <button class="emoji-btn" type="button" aria-pressed="false" aria-label="Эмодзи ${em}, частота ${freq}">
              <span class="emoji-face">${em}</span><span class="emoji-freq">${freq}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  function emojiMarkup(screen) {
    return `
      <div class="viz-wrap">
        <div class="emoji-common">
          <span class="emoji-common-face">${screen.common.emoji}</span>
          <span class="emoji-common-text">наш любимый · ${count(screen.common.count)}</span>
        </div>
        <div class="emoji-panels">
          ${emojiPanel("Она", screen.herTop, screen.freq, "panel-her")}
          ${emojiPanel("Я", screen.meTop, screen.freq, "panel-me")}
        </div>
        <div class="stat-row">
          ${statChip("Частая комбинация", `${screen.combo.text} · ${count(screen.combo.count)}`, "tone-both")}
        </div>
      </div>
    `;
  }

  function phrasesBothMarkup(screen) {
    return `
      <div class="viz-wrap phrases-both">
        ${screen.phrases.map((phrase, i) => `
          <div class="merge-row" style="--r:${i === 1 ? "-2deg" : i === 2 ? "1.5deg" : "-0.5deg"}">
            <span class="merge-side side-her">${count(phrase.her)}</span>
            <span class="merge-center">${phrase.text}</span>
            <span class="merge-side side-me">${count(phrase.me)}</span>
          </div>
        `).join("")}
        <p class="phrases-note">Слева её число, справа моё · демо</p>
      </div>
    `;
  }

  function roleCard(person, role, label) {
    return `
      <article class="role-card ${person}">
        <span class="role-icon">${role.icon}</span>
        <span class="role-person">${label}</span>
        <h3 class="role-title">${role.title}</h3>
        <p class="role-text">${role.text}</p>
        <p class="role-metric">${count(role.metric, role.metricSuffix)}</p>
      </article>
    `;
  }

  function rolesMarkup(screen) {
    return `
      <div class="viz-wrap">
        <div class="roles-grid">
          ${roleCard("her", screen.roles.her, "Она")}
          ${roleCard("me", screen.roles.me, "Я")}
        </div>
        <p class="roles-note">Звания шутливые и появятся по итогам настоящего анализа</p>
      </div>
    `;
  }

  function battleMarkup(screen) {
    return `
      <div class="viz-wrap battle-list">
        ${screen.rows.map((row) => {
          const winner = row.her > row.me ? "Она" : row.me > row.her ? "Я" : "Ничья";
          const share = Math.round((row.her / (row.her + row.me)) * 100);
          return `
            <div class="battle-row">
              <span class="battle-bar-wrap"><span class="battle-bar bar-her" style="width:${share}%"></span></span>
              <span class="battle-center">
                <span class="battle-label">${row.label}</span>
                <span class="battle-result">${winner} · ${row.her} : ${row.me}</span>
              </span>
              <span class="battle-bar-wrap"><span class="battle-bar bar-me" style="width:${100 - share}%"></span></span>
            </div>
          `;
        }).join("")}
        <p class="battle-note">Общего победителя нет: у каждого свои сильные стороны</p>
      </div>
    `;
  }

  /* ---------- Игра «Угадай автора» ---------- */

  const authorNames = { her: "она", me: "ты" };

  function gameMarkup(screen) {
    if (gameFinished) {
      return `
        <div class="game-card game-result">
          <p class="game-badge">Демо</p>
          <p class="game-score">${gameScore} из ${screen.quotes.length}</p>
          <p class="game-result-text">Верных ответов</p>
          <div class="game-actions">
            <button class="game-button ghost" type="button" id="game-replay">Играть ещё раз</button>
            <button class="game-button primary" type="button" id="game-finish">Дальше →</button>
          </div>
          <p class="game-note">В настоящей версии здесь будут только одобренные цитаты</p>
        </div>
      `;
    }

    const quote = screen.quotes[gameStep];
    const answered = gameAnswered !== null;
    const isCorrect = answered && gameAnswered === quote.author;
    return `
      <div class="game-card">
        <p class="game-badge">Демо</p>
        <p class="game-progress" aria-hidden="true">
          ${screen.quotes.map((_, i) => `<span class="${i <= gameStep ? "is-on" : ""}"></span>`).join("")}
        </p>
        <p class="game-quote">«${quote.text}»</p>
        <div class="game-answers">
          <button class="game-answer answer-me ${answered && quote.author === "me" ? "is-correct" : ""} ${answered && gameAnswered === "me" && !isCorrect ? "is-wrong" : ""}" type="button" data-author="me" ${answered ? "disabled" : ""}>Я</button>
          <button class="game-answer answer-her ${answered && quote.author === "her" ? "is-correct" : ""} ${answered && gameAnswered === "her" && !isCorrect ? "is-wrong" : ""}" type="button" data-author="her" ${answered ? "disabled" : ""}>Она</button>
        </div>
        ${answered ? `
          <p class="game-feedback ${isCorrect ? "is-ok" : "is-miss"}">${isCorrect ? "Верно!" : "Не совсем."} ${quote.author === "me" ? "Это написал ты." : "Это написала она."}</p>
          <button class="game-button primary" type="button" id="game-next">${gameStep === screen.quotes.length - 1 ? "Результат →" : "Следующая фраза →"}</button>
        ` : `<p class="game-hint">Кто это мог написать?</p>`}
      </div>
    `;
  }

  function renderGame() {
    const area = document.getElementById("game-area");
    if (!area) return;
    const screen = data.screens[screenIndex];
    area.innerHTML = gameMarkup(screen);

    area.querySelectorAll(".game-answer").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (gameAnswered !== null) return;
        gameAnswered = btn.dataset.author;
        if (gameAnswered === screen.quotes[gameStep].author) gameScore += 1;
        renderGame();
      });
    });

    const nextBtn = document.getElementById("game-next");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      if (gameStep === screen.quotes.length - 1) {
        gameFinished = true;
      } else {
        gameStep += 1;
        gameAnswered = null;
      }
      renderGame();
    });

    const replayBtn = document.getElementById("game-replay");
    if (replayBtn) replayBtn.addEventListener("click", resetGame);

    const finishBtn = document.getElementById("game-finish");
    if (finishBtn) finishBtn.addEventListener("click", goNext);
  }

  function resetGame() {
    gameStep = 0;
    gameAnswered = null;
    gameScore = 0;
    gameFinished = false;
    renderGame();
  }

  function gameScreenMarkup() {
    return `<div class="viz-wrap"><div id="game-area" class="game-area"></div></div>`;
  }

  /* ---------- Совпадения и коллаж ---------- */

  function matchesMarkup(screen) {
    return `
      <div class="viz-wrap">
        <div class="venn" aria-label="Общие и личные темы">
          <div class="venn-circle circle-her" aria-hidden="true"></div>
          <div class="venn-circle circle-me" aria-hidden="true"></div>
          <div class="venn-center">
            ${screen.common.map((item) => `<span class="venn-item both">${item}</span>`).join("")}
          </div>
          <div class="venn-side side-her">${screen.herOnly.map((item) => `<span class="venn-item">${item}</span>`).join("")}</div>
          <div class="venn-side side-me">${screen.meOnly.map((item) => `<span class="venn-item">${item}</span>`).join("")}</div>
        </div>
        <p class="matches-note">${screen.note}</p>
      </div>
    `;
  }

  function collageMarkup(screen) {
    return `
      <div class="viz-wrap collage-wrap">
        <div class="collage-grid">
          ${screen.cards.map((card) => `
            <div class="collage-card ${card.tone} ${card.wide ? "is-wide" : ""}">
              <span class="collage-label">${card.label}</span>
              <span class="collage-value">${card.static ? card.value : count(card.value, card.suffix)}</span>
              ${card.sub ? `<span class="collage-sub">${card.sub}</span>` : ""}
            </div>
          `).join("")}
        </div>
        <button class="restart-button collage-restart" type="button">${screen.restartLabel}</button>
      </div>
    `;
  }

  function visualMarkup(screen) {
    switch (screen.type) {
      case "scale": return scaleMarkup(screen);
      case "voice": return voiceMarkup(screen);
      case "circles": return circlesMarkup(screen);
      case "record": return recordMarkup(screen);
      case "active-day": return activeDayMarkup(screen);
      case "weekday": return weekdayMarkup(screen);
      case "time": return timeMarkup(screen);
      case "words": return wordsMarkup(screen);
      case "emoji": return emojiMarkup(screen);
      case "phrases-both": return phrasesBothMarkup(screen);
      case "roles": return rolesMarkup(screen);
      case "battle": return battleMarkup(screen);
      case "game": return gameScreenMarkup(screen);
      case "matches": return matchesMarkup(screen);
      case "collage": return collageMarkup(screen);
      default: return "";
    }
  }

  function storyMarkup(screen, index, direction) {
    const number = String(index + 1).padStart(2, "0");
    const isLast = index === total - 1;
    return `
      <section class="screen ${screen.style} story-shell ${direction === "prev" ? "enter-left" : "enter-right"}" aria-label="${screen.title}">
        <header class="progress-row" aria-label="Экран ${number} из ${total}">
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width:${((index + 1) / total) * 100}%"></div>
          </div>
          <div class="screen-number">${number} / ${total}</div>
        </header>

        <div class="story-content">
          <div class="story-heading-wrap">
            <div class="owner">${screen.owner}</div>
            <h2 class="story-heading">${screen.title}</h2>
            ${screen.subtitle ? `<p class="story-subtitle">${screen.subtitle}</p>` : ""}
          </div>

          <div class="story-stage stage-single">
            ${visualMarkup(screen)}
          </div>
        </div>

        <nav class="story-nav" aria-label="Навигация по итогам">
          <button class="nav-button back-button" type="button">← Назад</button>
          <button class="nav-button next-button" type="button">${isLast ? "К финалу →" : "Дальше →"}</button>
        </nav>
      </section>
    `;
  }

  function finalMarkup() {
    return `
      <section class="screen final-screen enter-right" aria-label="${data.final.title}">
        <div class="cover-decor" aria-hidden="true">
          <span class="glow glow-a"></span>
          <span class="glow glow-c"></span>
          <span class="shape star star-a">✦</span>
          <span class="shape star star-b">✦</span>
          <span class="shape heart heart-a">♥</span>
        </div>
        <div class="final-inner">
          <div class="final-copy">
            <p class="top-mark static" aria-hidden="true"></p>
            <h1 class="final-title">${data.final.title}</h1>
            <p class="final-subtitle">${data.final.subtitle}</p>
          </div>
          <button class="restart-button" type="button">${data.final.restartButton}</button>
        </div>
      </section>
    `;
  }

  /* ---------- События ---------- */

  function bindScreenEvents() {
    const introButton = document.getElementById("intro-heart");
    if (introButton) bindIntroHold(introButton);

    const backButton = document.querySelector(".back-button");
    if (backButton) backButton.addEventListener("click", goPrev);

    const nextButton = document.querySelector(".next-button");
    if (nextButton) nextButton.addEventListener("click", goNext);

    document.querySelectorAll(".restart-button").forEach((btn) => {
      btn.addEventListener("click", returnToIntro);
    });

    document.querySelectorAll(".emoji-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const open = btn.classList.toggle("is-open");
        btn.setAttribute("aria-pressed", String(open));
      });
    });
  }

  function renderStory(direction) {
    const screen = data.screens[screenIndex];
    if (screen.type === "game") resetGameState();
    app.innerHTML = storyMarkup(screen, screenIndex, direction);
    bindScreenEvents();
    animateCounts(app);
    if (screen.type === "game") renderGame();
  }

  function resetGameState() {
    gameStep = 0;
    gameAnswered = null;
    gameScore = 0;
    gameFinished = false;
  }

  function goNext() {
    if (transitionLocked || position !== "story") return;
    transitionLocked = true;

    if (screenIndex < total - 1) {
      screenIndex += 1;
      renderStory("next");
    } else {
      position = "final";
      app.innerHTML = finalMarkup();
      bindScreenEvents();
    }
    window.setTimeout(() => { transitionLocked = false; }, reduceMotion.matches ? 150 : 420);
  }

  function goPrev() {
    if (transitionLocked || position !== "story") return;
    transitionLocked = true;

    if (screenIndex > 0) {
      screenIndex -= 1;
      renderStory("prev");
    } else {
      returnToIntro();
    }
    window.setTimeout(() => { transitionLocked = false; }, reduceMotion.matches ? 150 : 420);
  }

  function returnToIntro() {
    position = "intro";
    screenIndex = 0;
    introProgress = 0;
    introHolding = false;
    introDone = false;
    introLastTs = 0;
    app.innerHTML = introMarkup();
    bindScreenEvents();
    transitionLocked = false;
  }

  /* ---------- Управление ---------- */

  app.addEventListener("touchstart", (event) => {
    if (!event.changedTouches.length) return;
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });

  app.addEventListener("touchend", (event) => {
    if (!event.changedTouches.length || position !== "story") return;
    const deltaX = event.changedTouches[0].clientX - touchStartX;
    const deltaY = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return;
    if (deltaX < 0) goNext();
    if (deltaX > 0) goPrev();
  }, { passive: true });

  window.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") goNext();
    if (event.key === "ArrowLeft") goPrev();
  });

  app.innerHTML = introMarkup();
  bindScreenEvents();
})();
