(function () {
  "use strict";

  const data = window.WRAPPED_DATA;
  const app = document.getElementById("app");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const total = data.screens.length;

  let position = "intro";
  let screenIndex = 0;
  let transitionLocked = false;
  let touchStartX = 0;
  let touchStartY = 0;

  let introProgress = 0;
  let introHolding = false;
  let introDone = false;
  let introFast = false;
  let introRaf = null;
  let introLastTs = 0;

  let gameStep = 0;
  let gameAnswered = null;
  let gameScore = 0;
  let gameFinished = false;
  let gameStarted = false;

  let quizStep = 0;
  let quizAnswered = null;
  let quizScore = 0;
  let quizFinished = false;
  let quizCache = null;

  /* ---------- Утилиты и расчёты ---------- */

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function personName(who) {
    const names = (data.intro && data.intro.names) || [];
    if (who === "her") return names[0] || "Она";
    if (who === "me") return names[1] || "Я";
    return "";
  }

  const MONTHS_RU = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

  function fmtRuDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    if (!m) return "";
    return `${Number(m[3])} ${MONTHS_RU[Number(m[2]) - 1]} ${m[1]}`;
  }

  function daysWord(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return "день";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "дня";
    return "дней";
  }

  function hourLabel(h) {
    return pad2(h) + ":00";
  }

  function count(value, suffix) {
    const v = num(value);
    const s = suffix || "";
    return `<span class="count" data-count="${v}" data-suffix="${esc(s)}">${v}${esc(s)}</span>`;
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

  function ratioText(ratio) {
    if (!Number.isFinite(ratio) || ratio <= 0) return "";
    const rounded = ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10;
    return String(rounded).replace(".", ",");
  }

  function arr24(source) {
    const out = [];
    for (let i = 0; i < 24; i++) out.push(num(source && source[i]));
    return out;
  }

  function winnerOf(her, me) {
    if (her > me) return "Она";
    if (me > her) return "Я";
    return "Ничья";
  }

  const HABIT_LABELS = [
    ["first", "Пишет первым"],
    ["voice", "Отправляет голосовые"],
    ["circles", "Отправляет кружочки"],
    ["emoji", "Использует эмодзи"],
    ["night", "Пишет ночью"],
    ["laughter", "Смеётся в сообщениях"],
    ["short", "Отвечает коротко"]
  ];

  function computeStats(raw) {
    const r = raw || {};
    const msgs = r.messages || {};
    const herMsg = num(msgs.her);
    const meMsg = num(msgs.me);
    const totalMsg = herMsg + meMsg;
    const herPct = totalMsg > 0 ? Math.round((herMsg / totalMsg) * 100) : 0;
    const mePct = totalMsg > 0 ? 100 - herPct : 0;

    const voice = r.voice || {};
    const herVoice = voice.her || {};
    const meVoice = voice.me || {};
    const voiceMinutes = num(herVoice.minutes) + num(meVoice.minutes);
    const voiceCount = num(herVoice.count) + num(meVoice.count);
    const voiceLongest = Math.max(num(herVoice.longest), num(meVoice.longest));

    const circles = r.circles || {};
    const herCircles = circles.her || {};
    const meCircles = circles.me || {};
    const circlesTotal = num(herCircles.count) + num(meCircles.count);
    const circlesMinutes = num(herCircles.minutes) + num(meCircles.minutes);
    const record = circles.record && num(circles.record.count) > 0 ? circles.record : null;

    const weekday = (Array.isArray(r.weekday) ? r.weekday : []).map((d) => ({
      label: (d && d.label) || "",
      her: num(d && d.her),
      me: num(d && d.me),
      total: num(d && d.her) + num(d && d.me)
    }));
    const weekdayMax = weekday.reduce((m, d) => Math.max(m, d.total), 0);
    const weekdayPeaks = weekday.filter((d) => d.total === weekdayMax && weekdayMax > 0);

    const hourlyHer = arr24(r.hourly && r.hourly.her);
    const hourlyMe = arr24(r.hourly && r.hourly.me);
    const hourlyCombined = hourlyHer.map((v, i) => v + hourlyMe[i]);
    const hourlyTotal = hourlyCombined.reduce((a, b) => a + b, 0);
    const hourlyMax = hourlyCombined.reduce((m, v) => Math.max(m, v), 0);
    let overlapHour = null;
    let nightCount = 0;
    let nightPeakHour = null;
    if (hourlyTotal > 0) {
      overlapHour = hourlyCombined.indexOf(hourlyMax);
      let nightBest = -1;
      for (let h = 0; h <= 5; h++) {
        nightCount += hourlyCombined[h];
        if (hourlyCombined[h] > nightBest) {
          nightBest = hourlyCombined[h];
          nightPeakHour = h;
        }
      }
      if (nightCount === 0) nightPeakHour = null;
    }

    const totalActiveDays = num(r.totalActiveDays);
    const avgPerDay = totalActiveDays > 0 ? totalMsg / totalActiveDays : 0;
    const activeDayMessages = num(r.activeDay && r.activeDay.messages);
    const activeDayRatio = avgPerDay > 0 && activeDayMessages > 0 ? activeDayMessages / avgPerDay : 0;
    const activeHourly = arr24(r.activeDay && r.activeDay.hourly);
    const activePeakHour = activeHourly.some((v) => v > 0) ? activeHourly.indexOf(Math.max(...activeHourly)) : null;

    const battleRows = HABIT_LABELS.map(([key, label]) => {
      const row = (r.habits && r.habits[key]) || {};
      const her = num(row.her);
      const me = num(row.me);
      const sum = her + me;
      return {
        label,
        her,
        me,
        winner: winnerOf(her, me),
        share: sum > 0 ? Math.round((her / sum) * 100) : 50
      };
    }).filter((row) => row.her + row.me > 0);

    const emojiMap = new Map();
    [r.emoji && r.emoji.her, r.emoji && r.emoji.me].forEach((list) => {
      (Array.isArray(list) ? list : []).forEach((item) => {
        if (!item || !item.emoji) return;
        emojiMap.set(item.emoji, (emojiMap.get(item.emoji) || 0) + num(item.count));
      });
    });
    let emojiCommon = null;
    emojiMap.forEach((sum, emoji) => {
      if (!emojiCommon || sum > emojiCommon.count) emojiCommon = { emoji, count: sum };
    });

    const phrases = (Array.isArray(r.phrases) ? r.phrases : [])
      .filter((p) => p && p.text)
      .map((p) => ({ text: String(p.text), her: num(p.her), me: num(p.me) }));
    const topPhrase = phrases.reduce(
      (best, p) => (!best || p.her + p.me > best.her + best.me ? p : best),
      null
    );

    const words = r.words || {};
    const wordEntries = (list) =>
      (Array.isArray(list) ? list : [])
        .filter((w) => w && w.text && num(w.count) > 0)
        .map((w) => ({ text: String(w.text), count: num(w.count) }));
    const allWordCounts = [
      ...wordEntries(words.her),
      ...wordEntries(words.me),
      ...wordEntries(words.common)
    ].map((w) => w.count);
    const wordMax = allWordCounts.reduce((m, v) => Math.max(m, v), 0);
    const wordSize = (countValue, base) => {
      if (!wordMax) return base || 16;
      return Math.round(14 + (countValue / wordMax) * 16);
    };

    const matchCommon = r.matches && Array.isArray(r.matches.common) ? r.matches.common : [];

    const moments = (Array.isArray(r.moments) ? r.moments : [])
      .map((mo) => ({
        date: String((mo && mo.date) || ""),
        messages: (mo && Array.isArray(mo.messages) ? mo.messages : [])
          .filter((x) => x && x.text && (x.author === "her" || x.author === "me"))
          .map((x) => ({ author: x.author, text: String(x.text) }))
      }))
      .filter((mo) => mo.messages.length > 0);

    let periodText = "";
    if (r.period && r.period.from && r.period.to) {
      const days = num(r.period.days);
      periodText = `${fmtRuDate(r.period.from)} — ${fmtRuDate(r.period.to)}${days > 0 ? ` · ${days} ${daysWord(days)}` : ""}`;
    }

    return {
      herMsg,
      meMsg,
      totalMsg,
      herPct,
      mePct,
      voice: {
        herMinutes: num(herVoice.minutes),
        meMinutes: num(meVoice.minutes),
        totalMinutes: voiceMinutes,
        totalCount: voiceCount,
        longest: voiceLongest
      },
      circles: {
        herCount: num(herCircles.count),
        meCount: num(meCircles.count),
        total: circlesTotal,
        minutes: circlesMinutes,
        activeDay: (circles && circles.activeDay) || "",
        record
      },
      weekday,
      weekdayMax,
      weekdayPeaks,
      hourly: { her: hourlyHer, me: hourlyMe, combined: hourlyCombined, max: hourlyMax, total: hourlyTotal },
      overlapHour,
      nightCount,
      nightPeakHour,
      avgPerDay: Math.round(avgPerDay),
      activeDay: {
        date: (r.activeDay && r.activeDay.date) || "",
        messages: activeDayMessages,
        ratio: activeDayRatio,
        hourly: activeHourly,
        peakHour: activePeakHour,
        peakCount: activePeakHour !== null ? activeHourly[activePeakHour] : 0
      },
      battleRows,
      emojiCommon,
      phrases,
      topPhrase,
      words: {
        her: wordEntries(words.her),
        me: wordEntries(words.me),
        common: wordEntries(words.common),
        commonPhrase: words.commonPhrase && words.commonPhrase.text
          ? {
              text: String(words.commonPhrase.text),
              total: num(words.commonPhrase.her) + num(words.commonPhrase.me)
            }
          : null,
        size: wordSize
      },
      roles: r.roles || null,
      matchTop: matchCommon.length ? matchCommon[0] : null,
      moments,
      periodText,
      timezone: r.timezone || ""
    };
  }

  function uniqueOptions(values) {
    const out = [];
    values.forEach((v) => {
      if (!out.includes(v)) out.push(v);
    });
    return out;
  }

  function buildQuiz(raw, stats) {
    const questions = [];
    const winnerQuestion = (question, her, me) => {
      if (her + me <= 0) return;
      const winner = winnerOf(her, me);
      questions.push({
        question,
        options: [personName("her"), personName("me"), "Одинаково"],
        correct: winner === "Ничья" ? "Одинаково" : personName(winner === "Она" ? "her" : "me")
      });
    };
    const numericQuestion = (question, correct, distractors) => {
      if (!(correct > 0)) return;
      let options = uniqueOptions([correct, ...distractors].filter((v) => Number.isFinite(v) && v > 0));
      let extra = correct;
      let guard = 0;
      while (options.length < 3 && guard < 60) {
        guard += 1;
        extra += Math.max(1, Math.round(correct * 0.25));
        if (!options.includes(extra)) options.push(extra);
      }
      if (options.length < 3) return;
      questions.push({ question, options: options.slice(0, 3), correct });
    };
    const habitQuestion = (keyName, question) => {
      const row = raw && raw.habits && raw.habits[keyName];
      if (row) winnerQuestion(question, num(row.her), num(row.me));
    };
    const voiceRaw = (raw && raw.voice) || {};
    const circlesRaw = (raw && raw.circles) || {};

    winnerQuestion("Кто отправил больше сообщений?", stats.herMsg, stats.meMsg);
    numericQuestion("Сколько сообщений мы отправили вместе?", stats.totalMsg, [stats.herMsg, stats.meMsg]);
    winnerQuestion("Чьи голосовые длиннее в сумме?", stats.voice.herMinutes, stats.voice.meMinutes);
    numericQuestion("Сколько голосовых мы отправили вместе?", stats.voice.totalCount, [
      num(voiceRaw.her && voiceRaw.her.count),
      num(voiceRaw.me && voiceRaw.me.count)
    ]);
    habitQuestion("night", "Кто чаще пишет ночью?");

    const topDays = (raw && Array.isArray(raw.topDays) ? raw.topDays : []).filter((d) => d && d.date);
    if (topDays.length >= 3) {
      questions.push({
        question: "В какой день было больше всего сообщений?",
        options: [topDays[0].date, topDays[1].date, topDays[2].date],
        correct: topDays[0].date
      });
    }

    if (stats.weekdayPeaks.length === 1 && stats.weekdayMax > 0) {
      const peak = stats.weekdayPeaks[0];
      const sorted = [...stats.weekday].sort((a, b) => a.total - b.total);
      const others = [];
      sorted.forEach((d) => {
        if (d.label !== peak.label && !others.includes(d.label)) others.push(d.label);
      });
      if (others.length >= 2) {
        questions.push({
          question: "В какой день недели сообщений больше всего?",
          options: [peak.label, others[0], others[1]],
          correct: peak.label
        });
      }
    }

    numericQuestion(`Сколько сообщений отправила ${personName("her")}?`, stats.herMsg, [stats.meMsg, stats.totalMsg]);
    numericQuestion("Сколько кружочков мы отправили вместе?", stats.circles.total, [stats.circles.herCount, stats.circles.meCount]);
    winnerQuestion("Кто отправил больше кружочков?", stats.circles.herCount, stats.circles.meCount);
    numericQuestion("Сколько сообщений мы написали после полуночи (с 00:00 до 05:59)?", stats.nightCount, [
      stats.totalMsg - stats.nightCount,
      stats.totalMsg
    ]);

    const topWordQuestion = (list, who, question) => {
      const items = (Array.isArray(list) ? list : []).filter((w) => w && w.text);
      if (items.length < 3) return;
      const sorted = [...items].sort((a, b) => num(b.count) - num(a.count));
      if (num(sorted[0].count) === num(sorted[1].count)) return;
      questions.push({
        question,
        options: [sorted[0].text, sorted[1].text, sorted[2].text],
        correct: sorted[0].text
      });
    };
    topWordQuestion(stats.words && stats.words.her, "her", `Какое слово ${personName("her")} пишет чаще всего?`);

    habitQuestion("laughter", "Кто чаще смеётся в сообщениях?");

    if (stats.overlapHour !== null && stats.hourly.total > 0) {
      const peak = stats.overlapHour;
      const maxV = stats.hourly.combined[peak];
      const ties = stats.hourly.combined.filter((v) => v === maxV).length;
      if (ties === 1) {
        questions.push({
          question: "В какой час сообщений отправляется больше всего?",
          options: [hourLabel(peak), hourLabel((peak + 1) % 24), hourLabel((peak + 7) % 24)],
          correct: hourLabel(peak)
        });
      }
    }

    numericQuestion("Сколько сообщений было в самый активный день?", stats.activeDay.messages, [stats.avgPerDay, stats.totalMsg]);
    numericQuestion("Сколько минут длилось самое длинное голосовое?", stats.voice.longest, [
      num(voiceRaw.her && voiceRaw.her.longest),
      num(voiceRaw.me && voiceRaw.me.longest)
    ]);

    const emojiRaw = (raw && raw.emoji) || {};
    const emojiTotals = new Map();
    [emojiRaw.her, emojiRaw.me].forEach((list) => {
      (Array.isArray(list) ? list : []).forEach((item) => {
        if (item && item.emoji) emojiTotals.set(item.emoji, (emojiTotals.get(item.emoji) || 0) + num(item.count));
      });
    });
    const emojiSorted = [...emojiTotals.entries()].sort((a, b) => b[1] - a[1]);
    if (emojiSorted.length >= 3 && emojiSorted[0][1] > emojiSorted[1][1]) {
      questions.push({
        question: "Какой эмодзи мы использовали чаще всего?",
        options: [emojiSorted[0][0], emojiSorted[1][0], emojiSorted[2][0]],
        correct: emojiSorted[0][0]
      });
    }

    numericQuestion("Сколько минут суммарно длятся наши кружочки?", stats.circles.minutes, [
      num(circlesRaw.her && circlesRaw.her.minutes),
      num(circlesRaw.me && circlesRaw.me.minutes)
    ]);
    habitQuestion("short", "Кто чаще отвечает коротко?");

    if (stats.circles.record) {
      numericQuestion("Сколько кружочков было в нашей рекордной серии?", num(stats.circles.record.count), [
        stats.circles.total,
        stats.circles.herCount
      ]);
    }

    topWordQuestion(stats.words && stats.words.me, "me", `Какое слово ${personName("me")} пишет чаще всего?`);
    habitQuestion("first", "Кто чаще пишет первым за день?");
    habitQuestion("emoji", "Кто чаще использует эмодзи в сообщениях?");

    if (stats.nightPeakHour !== null && stats.nightCount > 0) {
      const peak = stats.nightPeakHour;
      const nightBest = stats.hourly.combined[peak];
      const ties = stats.hourly.combined.slice(0, 6).filter((v) => v === nightBest).length;
      if (ties === 1) {
        questions.push({
          question: "В какой час ночи активность выше всего?",
          options: [hourLabel(peak), hourLabel((peak + 1) % 6), hourLabel((peak + 2) % 6)],
          correct: hourLabel(peak)
        });
      }
    }

    questions.forEach((q, qi) => {
      let seed = (1234567 + qi * 9973) % 2147483648;
      const rand = () => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
      };
      for (let i = q.options.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = q.options[i];
        q.options[i] = q.options[j];
        q.options[j] = tmp;
      }
    });

    return questions.slice(0, 20);
  }

  function getQuizQuestions() {
    if (!quizCache) quizCache = buildQuiz(data.raw, computeStats(data.raw));
    return quizCache;
  }

  function emptyMarkup(text) {
    return `
      <div class="viz-wrap">
        <p class="empty-state">${esc(text || "Пока здесь пусто: данных для этого блока ещё нет.")}</p>
      </div>
    `;
  }

  /* ---------- Стартовый экран ---------- */

  const HEART_PATH = "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

  function introMarkup() {
    const intro = data.intro;
    return `
      <section class="screen intro-screen enter-right" aria-label="${esc(intro.title)} ${esc(intro.year)}">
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
            <h1 class="intro-title">${esc(intro.title)} <span class="title-year">${esc(intro.year)}</span></h1>
            <p class="intro-names">
              <span class="name-her">${esc(intro.names[0])}</span><span class="intro-names-heart" aria-hidden="true">♥</span><span class="name-me">${esc(intro.names[1])}</span>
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

          <p class="intro-hint" id="intro-hint">${esc(intro.hint)}</p>
          <button class="intro-skip" id="intro-skip" type="button">Открыть историю</button>
          ${data.demo ? `<p class="intro-demo">${esc(data.demoLabel)}</p>` : ""}
        </div>
      </section>
    `;
  }

  function finishIntro() {
    introDone = true;
    introHolding = false;
    const screenEl = document.querySelector(".intro-screen");
    const btn = document.getElementById("intro-heart");
    if (btn) btn.classList.add("is-complete");
    if (screenEl) {
      screenEl.classList.remove("enter-right");
      void screenEl.offsetWidth;
      screenEl.classList.add("is-opening");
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
      const fillMs = introFast ? 250 : reduceMotion.matches ? 650 : 1400;
      setProgress(introProgress + (introHolding ? dt / fillMs : -dt / 900));
      if (introDone) { introRaf = null; return; }
      if (!introHolding && introProgress <= 0) { introRaf = null; return; }
      introRaf = requestAnimationFrame(loop);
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
      introFast = false;
      introHolding = true;
      btn.classList.add("is-holding");
      startLoop();
    }

    function release() {
      if (introDone) return;
      introHolding = false;
      introFast = false;
      btn.classList.remove("is-holding");
      startLoop();
    }

    const skipBtn = document.getElementById("intro-skip");
    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        if (introDone) return;
        introFast = true;
        introHolding = true;
        btn.classList.add("is-holding");
        startLoop();
      });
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

  /* ---------- Экраны: рендереры на вычисляемой статистике ---------- */

  function statChip(label, inner, tone) {
    return `<div class="stat-chip ${tone || ""}"><span class="stat-chip-label">${esc(label)}</span><span class="stat-chip-value">${inner}</span></div>`;
  }

  function scaleMarkup(screen, stats) {
    if (stats.totalMsg <= 0) return emptyMarkup("Сообщений пока нет в данных.");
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
          <span class="scale-total">${count(stats.totalMsg)}</span>
          <span class="scale-caption">сообщений вместе</span>
          ${stats.periodText ? `<span class="scale-period">${esc(stats.periodText)}</span>` : ""}
        </div>
        <div class="scale-side side-her">
          <span class="scale-side-label">${esc(personName("her"))}</span>
          <span class="scale-side-value">${count(stats.herMsg)} · ${count(stats.herPct, "%")}</span>
        </div>
        <div class="scale-side side-me">
          <span class="scale-side-label">${esc(personName("me"))}</span>
          <span class="scale-side-value">${count(stats.meMsg)} · ${count(stats.mePct, "%")}</span>
        </div>
      </div>
    `;
  }

  function battleMarkup(screen, stats) {
    if (!stats.battleRows.length) return emptyMarkup("Данных для сравнения привычек пока нет.");
    const names = (data.intro && data.intro.names) || [];
    return `
      <div class="viz-wrap battle-list">
        ${stats.battleRows.map((row) => {
          const winnerLabel = row.winner === "Ничья" ? "Ничья" : row.winner === "Она" ? names[0] : names[1];
          return `
          <div class="battle-row">
            <span class="battle-bar-wrap"><span class="battle-num num-her">${row.her}</span><span class="battle-bar bar-her" style="width:${row.share}%"></span></span>
            <span class="battle-center">
              <span class="battle-label">${esc(row.label)}</span>
              <span class="battle-result">${esc(winnerLabel)} · ${row.her} : ${row.me}</span>
            </span>
            <span class="battle-bar-wrap"><span class="battle-bar bar-me" style="width:${100 - row.share}%"></span><span class="battle-num num-me">${row.me}</span></span>
          </div>
          `;
        }).join("")}
        <p class="battle-note">Общего победителя нет: у каждого свои сильные стороны</p>
      </div>
    `;
  }

  function voiceMarkup(screen, stats) {
    const v = stats.voice;
    if (v.totalMinutes <= 0 && v.totalCount <= 0) return emptyMarkup("Голосовых сообщений в данных пока нет.");
    const wave = Array.isArray(screen.wave) && screen.wave.length ? screen.wave : [30, 60, 45, 80, 50];
    const half = Math.ceil(wave.length / 2);
    return `
      <div class="viz-wrap">
        <div class="voice-total">
          <span class="voice-total-value">${count(v.totalMinutes, " мин")}</span>
          <span class="voice-total-caption">голосовых вместе · ${count(v.totalCount)} сообщений</span>
        </div>
        <div class="voice-wave" aria-hidden="true">
          ${wave.map((h, i) => `<span class="voice-bar ${i < half ? "bar-her" : "bar-me"}" style="--h:${num(h)}px;--d:-${i * 0.22}s"></span>`).join("")}
        </div>
        <div class="stat-row">
          ${statChip(`${personName("her")} · голосовые`, count(v.herMinutes, " мин"), "tone-her")}
          ${statChip(`${personName("me")} · голосовые`, count(v.meMinutes, " мин"), "tone-me")}
          ${v.longest > 0 ? statChip("Самое длинное", count(v.longest, " мин"), "tone-both") : ""}
        </div>
      </div>
    `;
  }

  function circlesMarkup(screen, stats) {
    const c = stats.circles;
    if (c.total <= 0) return emptyMarkup("Кружочков в данных пока нет.");
    const orbs = Array.isArray(screen.orbs) && screen.orbs.length
      ? screen.orbs
      : [{ x: 50, y: 50, size: 64 }];
    const recordChips = c.record
      ? `
        ${statChip("Рекорд по кружочкам", count(c.record.count), "tone-both")}
        ${statChip("Дата рекорда", `${esc(c.record.date || "—")} <small>${esc(screen.dateNote || "")}</small>`, "tone-both")}
        ${statChip("От первого до последнего", count(c.record.minutes, " мин"), "tone-both")}
      `
      : "";
    return `
      <div class="viz-wrap circles-wrap">
        <div class="circles-center">
          <span class="circles-total">${count(c.total)}</span>
          <span class="circles-caption">кружочков вместе</span>
        </div>
        <div class="orbs-scene" aria-hidden="true">
          ${orbs.map((o) => `<span class="mini-orb" style="left:${num(o.x)}%;top:${num(o.y)}%;width:${num(o.size)}px;height:${num(o.size)}px"></span>`).join("")}
        </div>
        <div class="stat-row">
          ${statChip(`${personName("her")} · кружочки`, count(c.herCount), "tone-her")}
          ${statChip(`${personName("me")} · кружочки`, count(c.meCount), "tone-me")}
          ${statChip("Общая длительность", count(c.minutes, " мин"), "tone-both")}
          ${c.activeDay ? statChip("Самый активный день", `${esc(c.activeDay)} <small>${esc(screen.dateNote || "")}</small>`, "tone-both") : ""}
          ${recordChips}
        </div>
        ${c.record ? `<p class="phrases-note">Рекорд — самая длинная серия кружочков с паузами до 30 минут</p>` : ""}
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

  function activeDayMarkup(screen, stats) {
    if (stats.activeDay.messages <= 0) return emptyMarkup("Данных о самом активном дне пока нет.");
    const hasHourly = Array.isArray(stats.activeDay.hourly) && stats.activeDay.hourly.length === 24 && stats.activeDay.hourly.some((v) => v > 0);
    if (!hasHourly) return emptyMarkup("Почасовых данных за этот день пока нет.");
    const values = stats.activeDay.hourly.map(num);
    const maxV = Math.max(...values, 1);
    const peakIndex = values.indexOf(maxV);
    const ratio = ratioText(stats.activeDay.ratio);
    const hourLabels = ["00", "03", "06", "09", "12", "15", "18", "21", "24"];
    return `
      <div class="viz-wrap">
        <div class="day-chart">
          <div class="day-bars" aria-hidden="true">
            ${values.map((v, h) => `
              <span class="day-cell">
                ${h === peakIndex ? `<span class="day-peak-value">${v}</span>` : `<span class="day-peak-value is-empty"></span>`}
                <span class="day-bar ${h === peakIndex ? "is-peak" : ""}" style="--h:${Math.max(Math.round((v / maxV) * 100), 2)}%;--i:${h}"></span>
              </span>
            `).join("")}
          </div>
          <div class="day-labels" aria-hidden="true">${hourLabels.map((label) => `<span>${label}</span>`).join("")}</div>
          <p class="curve-caption">Высота столбика — число сообщений за час · самый активный час — ${hourLabel(peakIndex)} (${values[peakIndex]} сообщений)</p>
        </div>
        <div class="stat-row">
          ${stats.activeDay.date ? statChip("Дата", `${esc(stats.activeDay.date)} <small>${esc(screen.dateNote || "")}</small>`, "tone-both") : ""}
          ${statChip("Сообщений за день", count(stats.activeDay.messages), "tone-both")}
          ${stats.avgPerDay > 0 ? statChip("Обычный день", count(stats.avgPerDay), "tone-both") : ""}
          ${ratio ? statChip("Больше обычного", `<span class="count">${ratio}×</span>`, "tone-both") : ""}
        </div>
      </div>
    `;
  }

  function weekdayMarkup(screen, stats) {
    if (!stats.weekday.length || stats.weekdayMax <= 0) return emptyMarkup("Данных по дням недели пока нет.");
    const peaks = stats.weekdayPeaks;
    const note = peaks.length === 1
      ? `Самый активный · ${esc(peaks[0].label)} · ${peaks[0].total}`
      : `Поровну в нескольких днях · по ${stats.weekdayMax}`;
    return `
      <div class="viz-wrap">
        <div class="week-chart" aria-label="Активность по дням недели">
          ${stats.weekday.map((day, i) => {
            const isPeak = day.total === stats.weekdayMax;
            const h = Math.round((day.total / stats.weekdayMax) * 100);
            return `
              <div class="week-col ${isPeak ? "is-peak" : ""}">
                <span class="week-value ${isPeak ? "" : "is-dim"}">${count(day.total)}</span>
                <span class="week-bar-wrap"><span class="week-bar" style="--h:${Math.max(h, 6)}%;--i:${i}"></span></span>
                <span class="week-label">${esc(day.label)}</span>
              </div>
            `;
          }).join("")}
        </div>
        <p class="week-note">${note}</p>
      </div>
    `;
  }

  function arcCircle(arc, color, width, opacity) {
    const R = 84;
    const C = 2 * Math.PI * R;
    const from = num(arc && arc.from);
    const sweep = Math.max(0, Math.min(360, num(arc && arc.sweep)));
    const len = (sweep / 360) * C;
    const off = -(from / 360) * C;
    return `<circle cx="110" cy="110" r="${R}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${off}" transform="rotate(-90 110 110)"></circle>`;
  }

  function timeMarkup(screen, stats) {
    const arcs = screen.arcs || {};
    let ticks = "";
    for (let i = 0; i < 12; i++) {
      const angle = (i * 30 * Math.PI) / 180;
      const x1 = 110 + Math.sin(angle) * 66;
      const y1 = 110 - Math.cos(angle) * 66;
      const x2 = 110 + Math.sin(angle) * 72;
      const y2 = 110 - Math.cos(angle) * 72;
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" />`;
    }
    const hasHourly = stats.hourly.total > 0;
    const hourBars = hasHourly
      ? `
        <div class="hour-bars-wrap">
          <div class="hour-bars" aria-hidden="true">
            ${stats.hourly.combined.map((v, h) => {
              const heightPct = stats.hourly.max > 0 ? Math.round((v / stats.hourly.max) * 100) : 0;
              const isPeak = v === stats.hourly.max;
              return `<span class="hour-bar ${stats.hourly.her[h] >= stats.hourly.me[h] ? "bar-her" : "bar-me"} ${isPeak ? "is-peak" : ""}" style="--h:${Math.max(heightPct, 3)}%"></span>`;
            }).join("")}
          </div>
          <div class="hour-labels" aria-hidden="true"><span>00</span><span>04</span><span>08</span><span>12</span><span>16</span><span>20</span><span>24</span></div>
          <p class="hour-note">${esc(stats.timezone ? "Часовой пояс: " + stats.timezone : "Часовой пояс не указан")}</p>
        </div>
      `
      : "";
    return `
      <div class="viz-wrap time-scene">
        <div class="stars-scene" aria-hidden="true"><span>✦</span><span>✦</span><span>✦</span></div>
        <div class="time-dial-wrap">
          <svg class="time-dial" viewBox="0 0 220 220" aria-hidden="true">
            <circle class="dial-face" cx="110" cy="110" r="98" />
            <g class="dial-ticks">${ticks}</g>
            ${arcCircle(arcs.her, "#36B9AE", 10, 0.75)}
            ${arcCircle(arcs.me, "#A88BEF", 10, 0.8)}
            ${arcCircle(arcs.both, "#FFFFFF", 13, 0.95)}
          </svg>
          <div class="time-center">
            <span class="time-center-value">${stats.overlapHour !== null ? hourLabel(stats.overlapHour) : "—"}</span>
            <span class="time-center-label">время наибольшей активности</span>
          </div>
        </div>
        <div class="dial-legend" aria-hidden="true">
          <span><i class="legend-her"></i>Она</span>
          <span><i class="legend-me"></i>Я</span>
          <span><i class="legend-both"></i>Вместе</span>
        </div>
        ${hourBars}
        <div class="stat-row">
          ${hasHourly ? statChip("После полуночи", count(stats.nightCount), "tone-both") : ""}
          ${stats.nightPeakHour !== null ? statChip("Ночной пик", hourLabel(stats.nightPeakHour), "tone-both") : ""}
        </div>
      </div>
    `;
  }

  function wordsMarkup(screen, stats) {
    const w = stats.words;
    if (!w.her.length && !w.me.length && !w.common.length) return emptyMarkup("Словаря пока нет в данных.");
    const wordSide = (item) =>
      `<span class="cloud-word ${item.cls}" style="top:${num(item.pos.y)}%;font-size:${w.size(item.count)}px" title="${item.count}">${esc(item.text)}</span>`;
    const wordCommon = (item) =>
      `<span class="cloud-word word-common" style="left:${num(item.pos.x)}%;top:${num(item.pos.y)}%;font-size:${w.size(item.count)}px" title="${item.count}">${esc(item.text)}</span>`;
    const withPos = (list, positions, cls) =>
      list.map((item, i) => ({ ...item, cls, pos: positions[i] || positions[positions.length - 1] || { x: 50, y: 50 } }));
    const herPos = [{ y: 24 }, { y: 48 }, { y: 72 }];
    const mePos = [{ y: 24 }, { y: 48 }, { y: 72 }];
    const commonPos = [{ x: 50, y: 40 }, { x: 35, y: 62 }, { x: 65, y: 78 }];
    return `
      <div class="viz-wrap">
        <div class="word-cloud" aria-label="Частые слова">
          ${withPos(w.her, herPos, "word-her").map(wordSide).join("")}
          ${withPos(w.me, mePos, "word-me").map(wordSide).join("")}
          ${withPos(w.common, commonPos, "word-common").map(wordCommon).join("")}
        </div>
        <div class="stat-row">
          ${w.commonPhrase ? statChip("Самая частая общая фраза", `${esc(w.commonPhrase.text)} · ${count(w.commonPhrase.total)}`, "tone-both") : ""}
        </div>
        <div class="cloud-legend" aria-hidden="true">
          <span class="word-her">${esc(personName("her"))}</span><span class="word-common">Мы оба</span><span class="word-me">${esc(personName("me"))}</span>
        </div>
      </div>
    `;
  }

  function emojiPanel(label, list, tone) {
    const items = (Array.isArray(list) ? list : []).filter((e) => e && e.emoji);
    return `
      <div class="emoji-panel ${tone}">
        <p class="emoji-panel-label">${esc(label)}</p>
        ${items.length ? `
          <div class="emoji-list">
            ${items.map((item) => `
              <button class="emoji-btn" type="button" aria-pressed="false" aria-label="Эмодзи ${esc(item.emoji)}, частота ${num(item.count)}">
                <span class="emoji-face">${esc(item.emoji)}</span><span class="emoji-freq">${num(item.count)}</span>
              </button>
            `).join("")}
          </div>
        ` : `<p class="emoji-empty">Нет данных</p>`}
      </div>
    `;
  }

  function emojiMarkup(screen, stats) {
    const rawEmoji = data.raw.emoji || {};
    if (!stats.emojiCommon && !rawEmoji.her && !rawEmoji.me) return emptyMarkup("Эмодзи в данных пока нет.");
    return `
      <div class="viz-wrap">
        ${stats.emojiCommon ? `
          <div class="emoji-common">
            <span class="emoji-common-face">${esc(stats.emojiCommon.emoji)}</span>
            <span class="emoji-common-text">наш любимый · ${count(stats.emojiCommon.count)}</span>
          </div>
        ` : ""}
        <div class="emoji-panels">
          ${emojiPanel(personName("her"), rawEmoji.her, "panel-her")}
          ${emojiPanel(personName("me"), rawEmoji.me, "panel-me")}
        </div>
        <p class="emoji-note">Учитываются эмодзи в сообщениях и реакции на них</p>
        ${rawEmoji.combo && rawEmoji.combo.text ? `
          <div class="stat-row">
            ${statChip("Частая пара подряд", `${esc(rawEmoji.combo.text)} · ${count(rawEmoji.combo.count)}`, "tone-both")}
          </div>
        ` : ""}
      </div>
    `;
  }

  function phrasesMarkup(screen, stats) {
    if (!stats.phrases.length) return emptyMarkup("Общих фраз в данных пока нет.");
    return `
      <div class="viz-wrap phrases-both">
        ${stats.phrases.map((phrase, i) => `
          <div class="merge-row" style="--r:${i === 1 ? "-2deg" : i === 2 ? "1.5deg" : "-0.5deg"}">
            <span class="merge-side side-her">${count(phrase.her)}</span>
            <span class="merge-center">${esc(phrase.text)}</span>
            <span class="merge-side side-me">${count(phrase.me)}</span>
          </div>
        `).join("")}
        <p class="phrases-note">Слева её число, справа моё</p>
      </div>
    `;
  }

  function momentsMarkup(screen, stats) {
    if (!stats.moments.length) return emptyMarkup("Запоминающихся моментов в данных пока нет.");
    return `
      <div class="viz-wrap moments-wrap">
        ${stats.moments.map((moment) => `
          <div class="moment-card">
            ${moment.date ? `<p class="moment-date">${esc(moment.date)}</p>` : ""}
            ${moment.messages.map((msg) => `
              <div class="moment-row ${msg.author === "her" ? "from-her" : "from-me"}">
                <span class="moment-author">${esc(personName(msg.author))}</span>
                <span class="moment-text">${esc(msg.text)}</span>
              </div>
            `).join("")}
          </div>
        `).join("")}
      </div>
    `;
  }

  /* ---------- Викторина ---------- */

  function quizMarkup(questions) {
    if (!questions.length) {
      return `<div class="game-card"><p class="game-result-text">Вопросов пока нет: не хватает данных.</p><p class="game-note">Викторина появится после анализа переписки.</p></div>`;
    }
    if (quizFinished) {
      return `
        <div class="game-card game-result">
          <p class="game-score">${quizScore} из ${questions.length}</p>
          <p class="game-result-text">Верных ответов</p>
          <div class="game-actions">
            <button class="game-button ghost" type="button" id="quiz-replay">Пройти ещё раз</button>
            <button class="game-button primary" type="button" id="quiz-finish">Дальше →</button>
          </div>
        </div>
      `;
    }
    const q = questions[quizStep];
    const answered = quizAnswered !== null;
    const chosen = answered ? q.options[quizAnswered] : null;
    const isCorrect = answered && chosen === q.correct;
    return `
      <div class="game-card">
        <p class="game-progress" aria-hidden="true">
          ${questions.map((_, i) => `<span class="${i <= quizStep ? "is-on" : ""}"></span>`).join("")}
        </p>
        <p class="game-quote quiz-question">${esc(q.question)}</p>
        <div class="quiz-options">
          ${q.options.map((opt, i) => `
            <button class="game-answer quiz-option ${answered && opt === q.correct ? "is-correct" : ""} ${answered && i === quizAnswered && !isCorrect ? "is-wrong" : ""}" type="button" data-index="${i}" ${answered ? "disabled" : ""}>${esc(opt)}</button>
          `).join("")}
        </div>
        ${answered ? `
          <p class="game-feedback ${isCorrect ? "is-ok" : "is-miss"}">${isCorrect ? "Верно!" : "Не совсем."} Правильный ответ: ${esc(q.correct)}.</p>
          <button class="game-button primary" type="button" id="quiz-next">${quizStep === questions.length - 1 ? "Результат →" : "Следующий вопрос →"}</button>
        ` : `<p class="game-hint">Выберите один вариант</p>`}
      </div>
    `;
  }

  function renderQuiz() {
    const area = document.getElementById("quiz-area");
    if (!area) return;
    const questions = getQuizQuestions();
    area.innerHTML = quizMarkup(questions);

    area.querySelectorAll(".quiz-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (quizAnswered !== null) return;
        quizAnswered = Number(btn.dataset.index);
        if (questions[quizStep] && questions[quizStep].options[quizAnswered] === questions[quizStep].correct) {
          quizScore += 1;
        }
        renderQuiz();
      });
    });

    const nextBtn = document.getElementById("quiz-next");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      if (quizStep === questions.length - 1) {
        quizFinished = true;
      } else {
        quizStep += 1;
        quizAnswered = null;
      }
      renderQuiz();
    });

    const replayBtn = document.getElementById("quiz-replay");
    if (replayBtn) replayBtn.addEventListener("click", () => {
      quizStep = 0;
      quizAnswered = null;
      quizScore = 0;
      quizFinished = false;
      renderQuiz();
    });

    const finishBtn = document.getElementById("quiz-finish");
    if (finishBtn) finishBtn.addEventListener("click", goNext);
  }

  function quizScreenMarkup() {
    return `<div class="viz-wrap"><div id="quiz-area" class="game-area"></div></div>`;
  }

  /* ---------- Игра «Угадай автора» ---------- */

  function gameQuotes() {
    const list = data.raw && Array.isArray(data.raw.gameQuotes) ? data.raw.gameQuotes : [];
    return list
      .filter((q) => q && q.text && (q.author === "her" || q.author === "me"))
      .map((q) => ({ text: String(q.text), author: q.author }));
  }

  function gameMarkup(quotes) {
    if (!quotes.length) {
      return `<div class="game-card"><p class="game-result-text">Фраз для игры пока нет.</p><p class="game-note">Здесь будут только одобренные цитаты.</p></div>`;
    }
    if (!gameStarted && !gameFinished) {
      return `
        <div class="game-card">
          ${data.demo ? `<p class="game-badge">${esc(data.demoLabel)}</p>` : ""}
          <p class="game-quote">Угадай автора</p>
          <p class="game-rules">${esc((data.raw && data.raw.gameRules) || "")}</p>
          <button class="game-button primary" type="button" id="game-start">Начать игру</button>
          <p class="game-hint">Или нажмите «Дальше», чтобы пропустить</p>
        </div>
      `;
    }
    if (gameFinished) {
      return `
        <div class="game-card game-result">
          ${data.demo ? `<p class="game-badge">${esc(data.demoLabel)}</p>` : ""}
          <p class="game-score">${gameScore} из ${quotes.length}</p>
          <p class="game-result-text">Верных ответов</p>
          <div class="game-actions">
            <button class="game-button ghost" type="button" id="game-replay">Играть ещё раз</button>
            <button class="game-button primary" type="button" id="game-finish">Дальше →</button>
          </div>
          ${data.demo ? `<p class="game-note">В настоящей версии здесь будут только одобренные цитаты</p>` : ""}
        </div>
      `;
    }

    const safeStep = Math.min(gameStep, quotes.length - 1);
    const quote = quotes[safeStep];
    const answered = gameAnswered !== null;
    const isCorrect = answered && gameAnswered === quote.author;
    const answerOrder = safeStep % 2 === 0 ? ["me", "her"] : ["her", "me"];
    return `
      <div class="game-card">
        ${data.demo ? `<p class="game-badge">${esc(data.demoLabel)}</p>` : ""}
        <p class="game-progress" aria-hidden="true">
          ${quotes.map((_, i) => `<span class="${i <= safeStep ? "is-on" : ""}"></span>`).join("")}
        </p>
        <p class="game-quote">«${esc(quote.text)}»</p>
        <div class="game-answers">
          ${answerOrder.map((author) => `
            <button class="game-answer answer-${author} ${answered && quote.author === author ? "is-correct" : ""} ${answered && gameAnswered === author && !isCorrect ? "is-wrong" : ""}" type="button" data-author="${author}" ${answered ? "disabled" : ""}>${esc(personName(author))}</button>
          `).join("")}
        </div>
        ${answered ? `
          <p class="game-feedback ${isCorrect ? "is-ok" : "is-miss"}">${isCorrect ? "Верно!" : "Не совсем."} ${quote.author === "me" ? `Это написал ${esc(personName("me"))}.` : `Это написала ${esc(personName("her"))}.`}</p>
          <button class="game-button primary" type="button" id="game-next">${safeStep === quotes.length - 1 ? "Результат →" : "Следующая фраза →"}</button>
        ` : `<p class="game-hint">Кто это мог написать?</p>`}
      </div>
    `;
  }

  function renderGame() {
    const area = document.getElementById("game-area");
    if (!area) return;
    const quotes = gameQuotes();
    area.innerHTML = gameMarkup(quotes);

    const startBtn = document.getElementById("game-start");
    if (startBtn) startBtn.addEventListener("click", () => {
      gameStarted = true;
      renderGame();
    });

    area.querySelectorAll(".game-answer").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (gameAnswered !== null) return;
        gameAnswered = btn.dataset.author;
        const current = quotes[Math.min(gameStep, quotes.length - 1)];
        if (current && gameAnswered === current.author) gameScore += 1;
        renderGame();
      });
    });

    const nextBtn = document.getElementById("game-next");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      if (gameStep >= quotes.length - 1) {
        gameFinished = true;
      } else {
        gameStep += 1;
        gameAnswered = null;
      }
      renderGame();
    });

    const replayBtn = document.getElementById("game-replay");
    if (replayBtn) replayBtn.addEventListener("click", () => {
      gameStep = 0;
      gameAnswered = null;
      gameScore = 0;
      gameFinished = false;
      gameStarted = true;
      renderGame();
    });

    const finishBtn = document.getElementById("game-finish");
    if (finishBtn) finishBtn.addEventListener("click", goNext);
  }

  function gameScreenMarkup() {
    return `<div class="viz-wrap"><div id="game-area" class="game-area"></div></div>`;
  }

  /* ---------- Коллаж и финал ---------- */

  function collageCards(stats) {
    const cards = [];
    if (stats.totalMsg > 0) cards.push({ label: "Сообщений", value: stats.totalMsg, tone: "tone-mint" });
    if (stats.voice.totalMinutes > 0) cards.push({ label: "Голосовых", value: stats.voice.totalMinutes, suffix: " мин", tone: "tone-lavender" });
    if (stats.circles.total > 0) cards.push({ label: "Кружочков", value: stats.circles.total, tone: "tone-light" });
    if (stats.activeDay.date) cards.push({ label: "Самый активный день", value: stats.activeDay.date, static: true, tone: "tone-dark" });
    if (stats.overlapHour !== null) cards.push({ label: "Наше время", value: hourLabel(stats.overlapHour), static: true, tone: "tone-mint" });
    if (stats.topPhrase) {
      cards.push({
        label: "Общая фраза",
        value: `${stats.topPhrase.text} · ${stats.topPhrase.her + stats.topPhrase.me}`,
        static: true,
        tone: "tone-lavender"
      });
    }
    if (stats.emojiCommon) {
      cards.push({
        label: "Любимый эмодзи",
        value: stats.emojiCommon.emoji,
        sub: `${stats.emojiCommon.count} использований`,
        static: true,
        wide: true,
        tone: "tone-light"
      });
    }
    if (stats.roles && stats.roles.her && stats.roles.me) {
      cards.push({
        label: "Наши звания",
        value: `${stats.roles.her.icon || ""} и ${stats.roles.me.icon || ""}`.trim(),
        sub: `${stats.roles.her.title || ""} · ${stats.roles.me.title || ""}`,
        static: true,
        wide: true,
        tone: "tone-dark"
      });
    }
    if (stats.matchTop && stats.matchTop.text) {
      cards.push({
        label: "Совпадение",
        value: `${stats.matchTop.text} · ${num(stats.matchTop.count)}`,
        static: true,
        wide: true,
        tone: "tone-mint"
      });
    }
    return cards;
  }

  function collageMarkup(screen, stats) {
    const cards = collageCards(stats);
    if (!cards.length) {
      return `
        <div class="viz-wrap collage-wrap">
          ${emptyMarkup("Данных для коллажа пока нет.")}
          <button class="restart-button collage-restart" type="button">${esc(screen.restartLabel || "Посмотреть сначала")}</button>
        </div>
      `;
    }
    return `
      <div class="viz-wrap collage-wrap">
        <div class="collage-grid">
          ${cards.map((card) => `
            <div class="collage-card ${card.tone} ${card.wide ? "is-wide" : ""}">
              <span class="collage-label">${esc(card.label)}</span>
              <span class="collage-value">${card.static ? esc(card.value) : count(card.value, card.suffix)}</span>
              ${card.sub ? `<span class="collage-sub">${esc(card.sub)}</span>` : ""}
            </div>
          `).join("")}
        </div>
        <button class="restart-button collage-restart" type="button">${esc(screen.restartLabel || "Посмотреть сначала")}</button>
      </div>
    `;
  }

  function visualMarkup(screen, stats) {
    switch (screen.type) {
      case "scale": return scaleMarkup(screen, stats);
      case "battle": return battleMarkup(screen, stats);
      case "voice": return voiceMarkup(screen, stats);
      case "circles": return circlesMarkup(screen, stats);
      case "active-day": return activeDayMarkup(screen, stats);
      case "weekday": return weekdayMarkup(screen, stats);
      case "time": return timeMarkup(screen, stats);
      case "words": return wordsMarkup(screen, stats);
      case "emoji": return emojiMarkup(screen, stats);
      case "phrases-both": return phrasesMarkup(screen, stats);
      case "moments": return momentsMarkup(screen, stats);
      case "quiz": return quizScreenMarkup();
      case "game": return gameScreenMarkup();
      case "collage": return collageMarkup(screen, stats);
      default: return emptyMarkup();
    }
  }

  function storyMarkup(screen, index, direction, stats) {
    const number = String(index + 1).padStart(2, "0");
    const isLast = index === total - 1;
    return `
      <section class="screen ${esc(screen.style)} story-shell ${direction === "prev" ? "enter-left" : "enter-right"}" aria-label="${esc(screen.title)}">
        <header class="progress-row" aria-label="Экран ${number} из ${total}">
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width:${((index + 1) / total) * 100}%"></div>
          </div>
          <div class="screen-number">${number} / ${total}${data.demo ? `<span class="demo-micro">${esc(data.demoLabel)}</span>` : ""}</div>
        </header>

        <div class="story-content">
          <div class="story-heading-wrap">
            <div class="owner">${esc(screen.owner)}</div>
            <h2 class="story-heading">${esc(screen.title)}</h2>
            ${screen.subtitle ? `<p class="story-subtitle">${esc(screen.subtitle)}</p>` : ""}
          </div>

          <div class="story-stage stage-single">
            ${visualMarkup(screen, stats)}
          </div>
        </div>

        <nav class="story-nav" aria-label="Навигация по итогам">
          <button class="nav-button back-button" type="button">← Назад</button>
          <button class="nav-button next-button" type="button">${isLast ? "К финалу →" : "Дальше →"}</button>
        </nav>
      </section>
    `;
  }

  function realNames() {
    const names = data.intro && Array.isArray(data.intro.names) ? data.intro.names : [];
    const clean = names.map((n) => String(n || "").trim());
    if (clean.length < 2 || clean.some((n) => !n || n === "Имя")) return null;
    return clean;
  }

  function finalMarkup() {
    const fin = data.final || {};
    const names = realNames();
    const photo = fin.photo ? String(fin.photo).trim() : "";
    const message = fin.message ? String(fin.message).trim() : "";
    return `
      <section class="screen final-screen enter-right" aria-label="${esc(fin.title)}">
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
            ${photo ? `<img class="final-photo" src="${esc(photo)}" alt="Наша фотография">` : ""}
            <h1 class="final-title">${esc(fin.title)}</h1>
            ${names ? `<p class="final-names"><span class="name-her">${esc(names[0])}</span><span class="intro-names-heart" aria-hidden="true">♥</span><span class="name-me">${esc(names[1])}</span></p>` : ""}
            ${message ? `<p class="final-message">${esc(message)}</p>` : ""}
            <p class="final-subtitle">${esc(fin.subtitle)}</p>
          </div>
          <button class="restart-button" type="button">${esc(fin.restartButton)}</button>
        </div>
      </section>
    `;
  }

  /* ---------- События и навигация ---------- */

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
    const stats = computeStats(data.raw);
    app.innerHTML = storyMarkup(screen, screenIndex, direction, stats);
    bindScreenEvents();
    animateCounts(app);
    if (screen.type === "game") renderGame();
    if (screen.type === "quiz") renderQuiz();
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

  function resetAllProgress() {
    quizStep = 0;
    quizAnswered = null;
    quizScore = 0;
    quizFinished = false;
    quizCache = null;
    gameStep = 0;
    gameAnswered = null;
    gameScore = 0;
    gameFinished = false;
    gameStarted = false;
    introProgress = 0;
    introHolding = false;
    introFast = false;
    introDone = false;
    introLastTs = 0;
    if (introRaf) cancelAnimationFrame(introRaf);
    introRaf = null;
  }

  function returnToIntro() {
    resetAllProgress();
    position = "intro";
    screenIndex = 0;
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
    if (event.target && event.target.closest && event.target.closest(".game-card")) return;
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
