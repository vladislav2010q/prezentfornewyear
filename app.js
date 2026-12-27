(function () {
  "use strict";

  const data = window.WRAPPED_DATA;
  const app = document.getElementById("app");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let position = "cover";
  let screenIndex = 0;
  let transitionLocked = false;
  let frontCard = "her";
  let touchStartX = 0;
  let touchStartY = 0;

  function coverMarkup() {
    return `
      <section class="screen cover" aria-label="${data.cover.title}">
        <div class="top-mark" aria-hidden="true"></div>
        <header class="cover-header">
          <h1 class="cover-title">${data.cover.title}</h1>
          <p class="cover-subtitle">${data.cover.subtitle}</p>
        </header>

        <div class="cover-stage" aria-label="Карточки итогов">
          <button class="deck-card light-card ${frontCard === "her" ? "is-front" : "is-back"}" type="button" data-card="her" aria-label="Её итоги">
            <h2><span>✿</span> Её итоги</h2>
            <div class="cover-preview">
              <div class="preview-row"><span class="preview-icon">•••</span><span>44 сообщения</span></div>
              <div class="preview-row"><span class="preview-icon">◉</span><span>44 мин голосовых</span></div>
              <div class="preview-row"><span class="preview-icon">∞</span><span>44 кружочка</span></div>
            </div>
          </button>

          <button class="deck-card dark-card ${frontCard === "mine" ? "is-front" : "is-back"}" type="button" data-card="mine" aria-label="Мои итоги">
            <h2><span>♛</span> Мои итоги</h2>
            <div class="cover-preview">
              <div class="preview-row"><span class="preview-icon">•••</span><span>44 сообщения</span></div>
              <div class="preview-row"><span class="preview-icon">◉</span><span>44 мин голосовых</span></div>
              <div class="preview-row"><span class="preview-icon">∞</span><span>44 кружочка</span></div>
            </div>
          </button>
        </div>

        <div class="cover-actions">
          <button class="primary-button" id="start-button" type="button">Узнать больше →</button>
          <p class="demo-label">${data.demoLabel}</p>
        </div>
      </section>
    `;
  }

  function barsMarkup() {
    const heights = [34, 58, 46, 76, 62, 88, 68];
    return `
      <div class="mini-chart" aria-label="Демо-график">
        ${heights.map((height) => `<span class="mini-bar" style="--h:${height}%"></span>`).join("")}
      </div>
    `;
  }

  function ringMarkup() {
    return '<div class="mini-ring" aria-label="Демо-индикатор">44%</div>';
  }

  function towerMarkup() {
    const heights = [42, 70, 56, 92, 64, 48, 78];
    return `
      <div class="tower-chart" aria-label="Демо-график активности по часам">
        ${heights.map((height) => `<span class="tower" style="--h:${height}%"></span>`).join("")}
      </div>
    `;
  }

  function insightMarkup(screen) {
    let chart = "";
    if (screen.chart === "bars") chart = barsMarkup();
    if (screen.chart === "ring") chart = ringMarkup();
    if (screen.chart === "towers") chart = towerMarkup();

    return `
      <aside class="insight-panel" aria-label="Дополнительный показатель">
        <p class="insight-label">${screen.insightLabel}</p>
        <p class="insight-stat">${screen.insightValue}</p>
        ${chart}
      </aside>
    `;
  }

  function visualMarkup(screen, index) {
    if (screen.scene === "bubbles") {
      return `
        <div class="bubble-scene" aria-hidden="true">
          <span></span><span></span><span></span>
        </div>
        <div class="metric-number">
          <span class="metric-value">${screen.value}</span>
          <span class="metric-unit">${screen.unit}</span>
        </div>
      `;
    }

    if (screen.scene === "wave") {
      const heights = index % 2 === 0
        ? [34, 58, 82, 48, 96, 64, 44, 76, 38]
        : [28, 44, 68, 92, 54, 84, 74, 42, 60];
      return `
        <div class="wave-scene" aria-hidden="true">
          ${heights.map((height, i) => `<span class="wave-bar" style="--h:${height}px;--d:-${i * 0.15}s"></span>`).join("")}
        </div>
        <div class="metric-number">
          <span class="metric-value">${screen.value}</span>
          <span class="metric-unit">${screen.unit}</span>
        </div>
      `;
    }

    if (screen.scene === "circle") {
      return `
        <div class="orb play" aria-hidden="true"></div>
        <div class="metric-number">
          <span class="metric-value">${screen.value}</span>
          <span class="metric-unit">${screen.unit}</span>
        </div>
      `;
    }

    if (screen.scene === "clock") {
      const isHer = index === 6;
      return `
        <div class="clock-face" style="--a1:${isHer ? 44 : 132}deg;--a2:${isHer ? 198 : 286}deg" aria-hidden="true"></div>
        <div class="metric-number">
          <span class="metric-value">${screen.value}</span>
        </div>
      `;
    }

    if (screen.scene === "moon" || screen.scene === "night-arc") {
      return `
        <div class="moon" aria-hidden="true"></div>
        <div class="metric-number">
          <span class="metric-value">${screen.value}</span>
          <span class="metric-unit">${screen.unit}</span>
        </div>
      `;
    }

    return `
      <div class="phrases-list" aria-label="Демо-фразы">
        ${screen.phrases.map((phrase, i) => `
          <div class="phrase-chip" style="--w:${i === 1 ? 86 : 92}%;--ml:${i === 1 ? 14 : i === 2 ? 4 : 0}%;--d:-${i * 0.9}s">
            <span>${phrase}</span>
            <span class="phrase-count">44</span>
          </div>
        `).join("")}
      </div>
    `;
  }

  function storyMarkup(screen, index, direction) {
    const number = String(index + 1).padStart(2, "0");
    return `
      <section class="screen ${screen.style} story-shell ${direction === "prev" ? "enter-left" : "enter-right"}" aria-label="${screen.title}">
        <header class="progress-row" aria-label="Экран ${number} из 12">
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width:${(index + 1) / 12 * 100}%"></div>
          </div>
          <div class="screen-number">${number} / 12</div>
        </header>

        <div class="story-content">
          <div class="story-heading-wrap">
            <div class="owner">${screen.owner}</div>
            <h2 class="story-heading">${screen.title}</h2>
          </div>

          <div class="story-stage">
            <div class="visual-stage">${visualMarkup(screen, index)}</div>
            ${insightMarkup(screen)}
          </div>
        </div>

        <nav class="story-nav" aria-label="Навигация по итогам">
          <button class="nav-button back-button" type="button" aria-label="Назад">←</button>
          <div></div>
          <button class="nav-button next-button" type="button" aria-label="${index === 11 ? "К финалу" : "Дальше"}">→</button>
        </nav>
      </section>
    `;
  }

  function finalMarkup() {
    return `
      <section class="screen final-screen enter-right" aria-label="${data.final.title}">
        <div class="final-inner">
          <div class="final-copy">
            <h1 class="final-title">${data.final.title}</h1>
            <p class="final-subtitle">${data.final.subtitle}</p>
          </div>
          <button class="restart-button" type="button">Посмотреть сначала</button>
        </div>
      </section>
    `;
  }

  function bindScreenEvents() {
    const startButton = document.getElementById("start-button");
    if (startButton) startButton.addEventListener("click", startFromCover);

    document.querySelectorAll(".deck-card").forEach((card) => {
      card.addEventListener("click", () => {
        if (transitionLocked) return;
        frontCard = card.dataset.card;
        app.innerHTML = coverMarkup();
        bindScreenEvents();
      });
    });

    const backButton = document.querySelector(".back-button");
    if (backButton) backButton.addEventListener("click", goPrev);

    const nextButton = document.querySelector(".next-button");
    if (nextButton) nextButton.addEventListener("click", goNext);

    const restartButton = document.querySelector(".restart-button");
    if (restartButton) restartButton.addEventListener("click", returnToCover);
  }

  function startFromCover() {
    if (transitionLocked) return;
    transitionLocked = true;
    const cover = document.querySelector(".cover");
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
    if (transitionLocked) return;

    if (position === "story" && screenIndex < data.screens.length - 1) {
      transitionLocked = true;
      screenIndex += 1;
      renderStory("next");
      window.setTimeout(() => { transitionLocked = false; }, 420);
    } else if (position === "story") {
      position = "final";
      transitionLocked = true;
      app.innerHTML = finalMarkup();
      bindScreenEvents();
      window.setTimeout(() => { transitionLocked = false; }, 420);
    }
  }

  function goPrev() {
    if (transitionLocked) return;

    if (position === "story" && screenIndex > 0) {
      transitionLocked = true;
      screenIndex -= 1;
      renderStory("prev");
      window.setTimeout(() => { transitionLocked = false; }, 420);
    } else if (position === "story") {
      transitionLocked = true;
      returnToCover(false);
    }
  }

  function returnToCover(animate) {
    if (transitionLocked && animate !== false) return;
    position = "cover";
    screenIndex = 0;
    app.innerHTML = coverMarkup();
    if (animate !== false) app.querySelector(".screen").classList.add("enter-right");
    bindScreenEvents();
    transitionLocked = false;
  }

  app.addEventListener("touchstart", (event) => {
    if (!event.changedTouches.length) return;
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });

  app.addEventListener("touchend", (event) => {
    if (!event.changedTouches.length) return;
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

  app.innerHTML = coverMarkup();
  bindScreenEvents();
})();
