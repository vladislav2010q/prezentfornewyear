(function () {
  "use strict";

  const data = window.WRAPPED_DATA;
  const app = document.getElementById("app");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const total = data.screens.length;

  let position = "cover";
  let screenIndex = 0;
  let coverDetail = null;
  let transitionLocked = false;
  let touchStartX = 0;
  let touchStartY = 0;

  const iconPaths = {
    chat: "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.4 3.4A.6.6 0 0 1 4.6 19V16H4a.01.01 0 0 1-.01-.01V6.5Z",
    clock: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 4v5l3.6 2.2",
    video: "M4 7.5A2.5 2.5 0 0 1 6.5 5h7A2.5 2.5 0 0 1 16 7.5v9A2.5 2.5 0 0 1 13.5 19h-7A2.5 2.5 0 0 1 4 16.5v-9Zm12 3.2 4-2.4v8.4l-4-2.4"
  };

  function icon(name) {
    return `<svg class="row-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name]}"/></svg>`;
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

  function ringMarkup(value) {
    return `<div class="mini-ring" aria-label="Демо-индикатор">${value}</div>`;
  }

  function chartMarkup(chart) {
    if (!chart) return "";
    if (chart.type === "bars") return barsMarkup(chart.data, "mini-chart");
    if (chart.type === "ring") return ringMarkup(chart.data[0] + "%");
    if (chart.type === "towers") return towersMarkup(chart);
    return "";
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

  /* ---------- Экраны итогов ---------- */

  function visualMarkup(screen) {
    if (screen.scene === "bubbles") {
      return `
        <div class="bubble-scene" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        ${metricMarkup(screen)}
      `;
    }

    if (screen.scene === "wave") {
      const heights = screen.style === "light"
        ? [34, 58, 82, 48, 96, 64, 44, 76, 38]
        : [28, 44, 68, 92, 54, 84, 74, 42, 60];
      return `
        <div class="wave-scene" aria-hidden="true">
          ${heights.map((h, i) => `<span class="wave-bar" style="--h:${h}px;--d:-${i * 0.15}s"></span>`).join("")}
        </div>
        ${metricMarkup(screen)}
      `;
    }

    if (screen.scene === "circle") {
      return `
        <div class="orb play" aria-hidden="true"></div>
        ${metricMarkup(screen)}
      `;
    }

    if (screen.scene === "clock") {
      const isHer = screen.owner === "Она";
      return `
        <div class="clock-face" style="--a1:${isHer ? 44 : 132}deg;--a2:${isHer ? 198 : 286}deg" aria-hidden="true"></div>
        ${metricMarkup(screen)}
      `;
    }

    if (screen.scene === "moon") {
      return `
        <div class="stars-scene" aria-hidden="true"><span>✦</span><span>✦</span><span>✦</span></div>
        <div class="moon" aria-hidden="true"></div>
        ${metricMarkup(screen)}
      `;
    }

    if (screen.scene === "night-arc") {
      return `
        <div class="night-arc" aria-hidden="true"></div>
        <div class="moon moon-small" aria-hidden="true"></div>
        ${metricMarkup(screen)}
      `;
    }

    return `
      <div class="phrases-list" aria-label="Демо-фразы">
        ${screen.phrases.map((phrase, i) => `
          <div class="phrase-chip" style="--w:${i === 1 ? 88 : 94}%;--ml:${i === 1 ? 12 : i === 2 ? 4 : 0}%;--d:-${i * 0.9}s">
            <span>${phrase.text}</span>
            <span class="phrase-count">${phrase.count}</span>
          </div>
        `).join("")}
      </div>
    `;
  }

  function metricMarkup(screen) {
    const isLong = screen.value.length > 3;
    return `
      <div class="metric-number">
        <span class="metric-value${isLong ? " is-long" : ""}">${screen.value}</span>
        ${screen.unit ? `<span class="metric-unit">${screen.unit}</span>` : ""}
      </div>
    `;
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
          </div>

          <div class="story-stage ${screen.insightLabel ? "" : "stage-single"}">
            <div class="visual-stage">${visualMarkup(screen)}</div>
            ${screen.insightLabel ? `
              <aside class="insight-panel" aria-label="Дополнительный показатель">
                <p class="insight-label">${screen.insightLabel}</p>
                <p class="insight-stat">${screen.insightValue}</p>
                ${chartMarkup(screen.chart)}
                ${screen.chart && screen.chart.note ? `<p class="insight-note">${screen.chart.note}</p>` : ""}
              </aside>
            ` : ""}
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
    const startButton = document.getElementById("start-button");
    if (startButton) startButton.addEventListener("click", startFromCover);

    document.querySelectorAll(".deck-card").forEach((card) => {
      card.addEventListener("click", () => toggleDetail(card.dataset.card));
    });

    const closeButton = document.querySelector(".detail-close");
    if (closeButton) closeButton.addEventListener("click", () => setDetail(null));

    const backButton = document.querySelector(".back-button");
    if (backButton) backButton.addEventListener("click", goPrev);

    const nextButton = document.querySelector(".next-button");
    if (nextButton) nextButton.addEventListener("click", goNext);

    const restartButton = document.querySelector(".restart-button");
    if (restartButton) restartButton.addEventListener("click", returnToCover);
  }

  function setDetail(id) {
    if (transitionLocked) return;
    coverDetail = id;
    app.innerHTML = coverMarkup();
    bindScreenEvents();
    if (id) {
      const panel = document.querySelector(".detail-panel");
      if (panel) panel.querySelector(".detail-close").focus();
    }
  }

  function toggleDetail(id) {
    setDetail(coverDetail === id ? null : id);
  }

  function startFromCover() {
    if (transitionLocked) return;
    transitionLocked = true;
    coverDetail = null;
    const cover = document.querySelector(".cover");
    cover.classList.remove("has-detail");
    cover.classList.add("is-opening");

    window.setTimeout(() => {
      position = "story";
      screenIndex = 0;
      renderStory("next");
      transitionLocked = false;
    }, reduceMotion.matches ? 250 : 600);
  }

  function renderStory(direction) {
    app.innerHTML = storyMarkup(data.screens[screenIndex], screenIndex, direction);
    bindScreenEvents();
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
      returnToCover(false);
    }
    window.setTimeout(() => { transitionLocked = false; }, reduceMotion.matches ? 150 : 420);
  }

  function returnToCover(animate) {
    position = "cover";
    screenIndex = 0;
    coverDetail = null;
    app.innerHTML = coverMarkup();
    if (animate !== false) app.querySelector(".screen").classList.add("enter-right");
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
    if (event.key === "Escape" && coverDetail) {
      setDetail(null);
      return;
    }
    if (event.key === "ArrowRight") goNext();
    if (event.key === "ArrowLeft") goPrev();
  });

  app.innerHTML = coverMarkup();
  bindScreenEvents();
})();
