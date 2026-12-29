window.WRAPPED_DATA = {
  demoLabel: "Демо-версия",
  demo: true,
  intro: {
    title: "Итоги общения",
    year: "2026",
    names: ["Имя", "Имя"],
    hint: "Зажми"
  },
  final: {
    title: "Наш год в переписке",
    subtitle: "С Новым годом!",
    restartButton: "Посмотреть сначала",
    message: "",
    photo: ""
  },
  raw: {
    year: 2026,
    timezone: "",
    messages: { her: 44, me: 44 },
    totalActiveDays: 44,
    activeDay: { date: "44", messages: 44 },
    voice: {
      her: { count: 44, minutes: 44, longest: 44 },
      me: { count: 44, minutes: 44, longest: 44 }
    },
    circles: {
      her: { count: 44, minutes: 44 },
      me: { count: 44, minutes: 44 },
      activeDay: "44",
      record: { count: 44, date: "44", minutes: 44 }
    },
    weekday: [
      { label: "Пн", her: 44, me: 44 },
      { label: "Вт", her: 44, me: 44 },
      { label: "Ср", her: 44, me: 44 },
      { label: "Чт", her: 44, me: 44 },
      { label: "Пт", her: 44, me: 44 },
      { label: "Сб", her: 44, me: 44 },
      { label: "Вс", her: 44, me: 44 }
    ],
    hourly: {
      her: [2, 1, 0, 0, 1, 3, 6, 10, 14, 18, 22, 20, 16, 12, 10, 12, 16, 24, 32, 38, 44, 40, 30, 18],
      me: [3, 2, 1, 0, 1, 2, 5, 9, 13, 20, 24, 21, 17, 13, 11, 13, 18, 26, 34, 40, 42, 38, 28, 16]
    },
    habits: {
      first: { her: 44, me: 44 },
      voice: { her: 44, me: 44 },
      circles: { her: 44, me: 44 },
      emoji: { her: 44, me: 44 },
      night: { her: 44, me: 44 },
      laughter: { her: 44, me: 44 },
      short: { her: 44, me: 44 }
    },
    words: {
      her: [
        { text: "ага", count: 30 },
        { text: "ну", count: 22 },
        { text: "давай", count: 26 }
      ],
      me: [
        { text: "ок", count: 28 },
        { text: "да", count: 24 },
        { text: "сейчас", count: 25 }
      ],
      common: [
        { text: "привет", count: 44 },
        { text: "ладно", count: 38 },
        { text: "хорошо", count: 36 }
      ],
      commonPhrase: { text: "Общая фраза", her: 44, me: 44 }
    },
    emoji: {
      her: [
        { emoji: "😊", count: 44 },
        { emoji: "❤️", count: 40 },
        { emoji: "😂", count: 38 },
        { emoji: "🥰", count: 30 },
        { emoji: "✨", count: 24 }
      ],
      me: [
        { emoji: "👍", count: 42 },
        { emoji: "😅", count: 39 },
        { emoji: "🔥", count: 33 },
        { emoji: "😄", count: 28 },
        { emoji: "💯", count: 21 }
      ],
      combo: { text: "😂❤️", count: 44 }
    },
    phrases: [
      { text: "Фраза 1", her: 44, me: 44 },
      { text: "Фраза 2", her: 44, me: 44 },
      { text: "Фраза 3", her: 44, me: 44 }
    ],
    roles: {
      her: { icon: "♛", title: "Королева голосовых" },
      me: { icon: "▶", title: "Генератор кружочков" }
    },
    matches: {
      common: [{ text: "Общая тема", count: 44 }]
    },
    gameQuotes: [
      { text: "Хорошо, давай так и сделаем", author: "her" },
      { text: "Сейчас всё посмотрю и напишу", author: "me" },
      { text: "Ахахах, это точно про нас", author: "her" }
    ],
    gameRules: "Покажем короткую фразу. Выберите, кто её написал: вы или она. В конце будет результат. Пропустить игру можно кнопкой «Дальше»."
  },
  screens: [
    {
      id: "scale",
      type: "scale",
      style: "light",
      owner: "Мы вместе",
      title: "Сколько всего мы написали",
      subtitle: "Весь наш год в одной цифре"
    },
    {
      id: "battle",
      type: "battle",
      style: "dark",
      owner: "Мы вместе",
      title: "Кто чаще?",
      subtitle: "Наши привычки рядом"
    },
    {
      id: "voice",
      type: "voice",
      style: "light",
      owner: "Мы вместе",
      title: "Если бы мы прослушали всё подряд",
      subtitle: "Наши голоса, собранные вместе",
      wave: [34, 58, 82, 48, 96, 64, 44, 76, 38, 62, 88, 52]
    },
    {
      id: "circles",
      type: "circles",
      style: "dark",
      owner: "Мы вместе",
      title: "Наш видеодневник",
      subtitle: "Кружочки и наш рекорд",
      orbs: [
        { x: 10, y: 68, size: 46 },
        { x: 30, y: 40, size: 64 },
        { x: 55, y: 24, size: 76 },
        { x: 78, y: 38, size: 58 },
        { x: 92, y: 64, size: 42 }
      ]
    },
    {
      id: "active-day",
      type: "active-day",
      style: "light",
      owner: "Мы вместе",
      title: "День, когда мы не могли остановиться",
      subtitle: "Самый активный день года",
      dateNote: "Демо-дата",
      points: [22, 38, 52, 44, 68, 92, 76, 58],
      labels: ["00", "03", "06", "09", "12", "15", "18", "21"]
    },
    {
      id: "weekday",
      type: "weekday",
      style: "dark",
      owner: "Мы вместе",
      title: "По каким дням мы общаемся чаще",
      subtitle: "Наша неделя в переписке"
    },
    {
      id: "time",
      type: "time",
      style: "light",
      owner: "Мы вместе",
      title: "Наше время для общения",
      subtitle: "Часы, когда наши ритмы совпадают",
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
      subtitle: "Демо-слова заменятся после анализа"
    },
    {
      id: "emoji",
      type: "emoji",
      style: "light",
      owner: "Мы вместе",
      title: "Наш эмоциональный словарь",
      subtitle: "Нажмите на эмодзи, чтобы увидеть частоту"
    },
    {
      id: "phrases",
      type: "phrases-both",
      style: "dark",
      owner: "Мы вместе",
      title: "Мы оба так говорим",
      subtitle: "Фразы, которые встречаются у нас обоих"
    },
    {
      id: "quiz",
      type: "quiz",
      style: "light",
      owner: "Викторина",
      title: "Проверьте себя",
      subtitle: "Вопросы по нашей статистике"
    },
    {
      id: "game",
      type: "game",
      style: "dark",
      owner: "Мини-игра",
      title: "Кто это написал?",
      subtitle: "Угадайте автора фразы"
    },
    {
      id: "collage",
      type: "collage",
      style: "duo",
      owner: "Мы вместе",
      title: "Наш год в переписке",
      subtitle: "Всё самое главное в одной картинке",
      restartLabel: "Посмотреть сначала"
    }
  ],
  future: {
    topics: [],
    matches: [],
    activeDay: null,
    memorable: []
  }
};
