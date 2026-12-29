window.WRAPPED_DATA = {
  demoLabel: "Демо-версия",
  intro: {
    title: "Итоги общения",
    year: "2026",
    names: ["Имя", "Имя"],
    hint: "Зажми"
  },
  cover: {
    title: "Итоги 2026",
    subtitle: "Наш год в переписке",
    startButton: "Узнать больше →",
    cards: [
      {
        id: "mine",
        theme: "dark",
        label: "Ты",
        icon: "♛",
        rows: [
          { icon: "chat", text: "44 сообщения" },
          { icon: "clock", text: "44 мин голосовых" },
          { icon: "video", text: "44 кружочка" }
        ],
        detail: {
          title: "Мои итоги",
          lines: [
            "Всего сообщений: 44",
            "Голосовых: 44 мин",
            "Кружочков: 44"
          ],
          statLabel: "Моих сообщений",
          statValue: "44",
          bars: [38, 62, 48, 84, 58, 92, 66],
          towersLabel: "Когда я чаще пишу",
          towers: [30, 46, 62, 88, 70, 54, 40]
        }
      },
      {
        id: "her",
        theme: "light",
        label: "Она",
        icon: "✿",
        rows: [
          { icon: "chat", text: "44 сообщения" },
          { icon: "clock", text: "44 мин голосовых" },
          { icon: "video", text: "44 кружочка" }
        ],
        detail: {
          title: "Её итоги",
          lines: [
            "Всего сообщений: 44",
            "Голосовых: 44 мин",
            "Кружочков: 44"
          ],
          statLabel: "Её сообщений",
          statValue: "44",
          bars: [54, 40, 74, 52, 88, 60, 46],
          towersLabel: "Когда она чаще пишет",
          towers: [44, 58, 40, 66, 92, 76, 50]
        }
      }
    ]
  },
  screens: [
    {
      id: "scale",
      type: "scale",
      style: "light",
      owner: "Мы вместе",
      title: "Сколько всего мы написали",
      subtitle: "Весь наш год в одной цифре",
      total: 44,
      her: { count: 44, percent: 44 },
      me: { count: 44, percent: 44 }
    },
    {
      id: "voice",
      type: "voice",
      style: "dark",
      owner: "Мы вместе",
      title: "Если бы мы прослушали всё подряд",
      subtitle: "Наши голоса, собранные вместе",
      totalMin: 44,
      count: 44,
      herMin: 44,
      meMin: 44,
      longestMin: 44,
      wave: [34, 58, 82, 48, 96, 64, 44, 76, 38, 62, 88, 52]
    },
    {
      id: "circles",
      type: "circles",
      style: "light",
      owner: "Мы вместе",
      title: "Наш видеодневник",
      subtitle: "Кружочки, которые мы отправили друг другу",
      total: 44,
      her: 44,
      me: 44,
      durationMin: 44,
      activeDay: "44",
      activeDayNote: "Демо-дата",
      orbs: [
        { x: 10, y: 68, size: 46 },
        { x: 30, y: 40, size: 64 },
        { x: 55, y: 24, size: 76 },
        { x: 78, y: 38, size: 58 },
        { x: 92, y: 64, size: 42 }
      ]
    },
    {
      id: "record",
      type: "record",
      style: "dark",
      owner: "Мы вместе",
      title: "Наш рекорд по кружочкам",
      subtitle: "Один разговор, который никак не заканчивался",
      max: 44,
      date: "44",
      dateNote: "Демо-дата",
      durationMin: 44,
      orbs: [
        { x: 8, y: 18, size: 64 },
        { x: 28, y: 34, size: 54 },
        { x: 48, y: 50, size: 46 },
        { x: 67, y: 65, size: 38 },
        { x: 85, y: 79, size: 30 }
      ]
    },
    {
      id: "active-day",
      type: "active-day",
      style: "light",
      owner: "Мы вместе",
      title: "День, когда мы не могли остановиться",
      subtitle: "Самый шумный день нашего года",
      date: "44",
      dateNote: "Демо-дата",
      messages: 44,
      peakHour: "44:00",
      peakNote: "Условное время демо",
      points: [22, 38, 52, 44, 68, 92, 76, 58],
      labels: ["00", "03", "06", "09", "12", "15", "18", "21"]
    },
    {
      id: "weekday",
      type: "weekday",
      style: "dark",
      owner: "Мы вместе",
      title: "По каким дням мы общались чаще",
      subtitle: "Наша неделя в переписке",
      days: [
        { label: "Пн", value: 44, height: 46 },
        { label: "Вт", value: 44, height: 62 },
        { label: "Ср", value: 44, height: 54 },
        { label: "Чт", value: 44, height: 74 },
        { label: "Пт", value: 44, height: 96 },
        { label: "Сб", value: 44, height: 82 },
        { label: "Вс", value: 44, height: 58 }
      ],
      peakIndex: 4
    },
    {
      id: "time",
      type: "time",
      style: "light",
      owner: "Мы вместе",
      title: "Наше время для общения",
      subtitle: "Часы, когда наши ритмы совпадают",
      overlapHour: "44:00",
      nightCount: 44,
      nightPeak: "44:00",
      nightNote: "Условное время демо",
      arcs: {
        her: { from: 300, sweep: 120 },
        me: { from: 30, sweep: 120 },
        both: { from: 60, sweep: 30 }
      }
    },
    {
      id: "words",
      type: "words",
      style: "dark",
      owner: "Мы вместе",
      title: "Словарь нашего общения",
      subtitle: "Демо-слова заменятся после анализа",
      common: [
        { text: "привет", size: 30, x: 50, y: 40 },
        { text: "ладно", size: 23, x: 38, y: 58 },
        { text: "хорошо", size: 22, x: 63, y: 59 }
      ],
      her: [
        { text: "ага", size: 19, x: 16, y: 30 },
        { text: "ну", size: 15, x: 10, y: 52 },
        { text: "давай", size: 17, x: 20, y: 72 }
      ],
      me: [
        { text: "ок", size: 18, x: 84, y: 30 },
        { text: "да", size: 15, x: 90, y: 52 },
        { text: "сейчас", size: 17, x: 80, y: 72 }
      ],
      commonPhrase: { text: "Общая фраза", count: 44 }
    },
    {
      id: "emoji",
      type: "emoji",
      style: "light",
      owner: "Мы вместе",
      title: "Наш эмоциональный словарь",
      subtitle: "Нажмите на эмодзи, чтобы увидеть частоту",
      herTop: ["😊", "❤️", "😂", "🥰", "✨"],
      meTop: ["👍", "😅", "🔥", "😄", "💯"],
      common: { emoji: "❤️", count: 44 },
      combo: { text: "😂❤️", count: 44 },
      freq: 44
    },
    {
      id: "phrases-both",
      type: "phrases-both",
      style: "dark",
      owner: "Мы вместе",
      title: "Мы оба так говорим",
      subtitle: "Фразы, которые встречаются у нас обоих",
      phrases: [
        { text: "Фраза 1", her: 44, me: 44 },
        { text: "Фраза 2", her: 44, me: 44 },
        { text: "Фраза 3", her: 44, me: 44 }
      ]
    },
    {
      id: "roles",
      type: "roles",
      style: "light",
      owner: "Мы вместе",
      title: "Наши роли",
      subtitle: "Шуточные звания по итогам демо-данных",
      roles: {
        her: {
          icon: "♛",
          title: "Королева голосовых",
          text: "Чаще всех отправляла голосовые",
          metric: 44,
          metricSuffix: " мин"
        },
        me: {
          icon: "▶",
          title: "Генератор кружочков",
          text: "Чаще всех отправлял кружочки",
          metric: 44,
          metricSuffix: ""
        }
      }
    },
    {
      id: "battle",
      type: "battle",
      style: "dark",
      owner: "Мы вместе",
      title: "Кто чаще?",
      subtitle: "Наши привычки лицом к лицу",
      rows: [
        { label: "Пишет первым", her: 44, me: 44 },
        { label: "Отправляет голосовые", her: 44, me: 44 },
        { label: "Отправляет кружочки", her: 44, me: 44 },
        { label: "Использует эмодзи", her: 44, me: 44 },
        { label: "Пишет ночью", her: 44, me: 44 },
        { label: "Смеётся в сообщениях", her: 44, me: 44 },
        { label: "Отвечает коротко", her: 44, me: 44 }
      ]
    },
    {
      id: "game",
      type: "game",
      style: "light",
      owner: "Мини-игра",
      title: "Кто это написал?",
      subtitle: "Демо-фразы: угадай автора",
      quotes: [
        { text: "Хорошо, давай так и сделаем", author: "her" },
        { text: "Сейчас всё посмотрю и напишу", author: "me" },
        { text: "Ахахах, это точно про нас", author: "her" }
      ]
    },
    {
      id: "matches",
      type: "matches",
      style: "dark",
      owner: "Мы вместе",
      title: "В чём мы похожи",
      subtitle: "Совпадения появятся после анализа переписки",
      herOnly: ["Тема 1 · 44"],
      meOnly: ["Тема 2 · 44"],
      common: ["Общая тема · 44", "Общее мнение · 44"],
      note: "Каждое совпадение будет опираться на конкретные сообщения."
    },
    {
      id: "collage",
      type: "collage",
      style: "duo",
      owner: "Мы вместе",
      title: "Наш год в переписке",
      subtitle: "Всё самое главное в одной картинке",
      restartLabel: "Посмотреть сначала",
      cards: [
        { label: "Сообщений", value: 44, tone: "tone-mint" },
        { label: "Голосовых", value: 44, suffix: " мин", tone: "tone-lavender" },
        { label: "Кружочков", value: 44, tone: "tone-light" },
        { label: "Самый активный день", value: "44", static: true, tone: "tone-dark" },
        { label: "Наше время", value: "44:00", static: true, tone: "tone-mint" },
        { label: "Общая фраза", value: "Фраза 1 · 44", static: true, tone: "tone-lavender" },
        { label: "Любимый эмодзи", value: "❤️", sub: "44 использования", static: true, wide: true, tone: "tone-light" },
        { label: "Наши звания", value: "♛ и ▶", sub: "Королева голосовых · Генератор кружочков", static: true, wide: true, tone: "tone-dark" },
        { label: "Совпадение", value: "Общая тема · 44", static: true, wide: true, tone: "tone-mint" }
      ]
    }
  ],
  final: {
    title: "Наш год в переписке",
    subtitle: "С Новым годом!",
    restartButton: "Посмотреть сначала"
  },
  future: {
    topics: [],
    matches: [],
    activeDay: null,
    memorable: []
  }
};
