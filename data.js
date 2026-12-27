window.WRAPPED_DATA = {
  demoLabel: "Демо-версия",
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
            "Всего сообщений — 44",
            "Голосовых — 44 мин",
            "Кружочков — 44"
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
            "Всего сообщений — 44",
            "Голосовых — 44 мин",
            "Кружочков — 44"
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
      id: "her-messages",
      style: "light",
      owner: "Она",
      title: "От неё",
      value: "44",
      unit: "сообщения",
      scene: "bubbles",
      insightLabel: "Сообщений в демо",
      insightValue: "44",
      chart: { type: "bars", data: [54, 40, 74, 52, 88, 60, 46] }
    },
    {
      id: "my-messages",
      style: "dark",
      owner: "Я",
      title: "От меня",
      value: "44",
      unit: "сообщения",
      scene: "bubbles",
      insightLabel: "Сообщений в демо",
      insightValue: "44",
      chart: { type: "bars", data: [38, 62, 48, 84, 58, 92, 66] }
    },
    {
      id: "her-voice",
      style: "light",
      owner: "Она",
      title: "Её голосовые",
      value: "44",
      unit: "мин",
      scene: "wave",
      insightLabel: "Длительность в демо",
      insightValue: "44 мин",
      chart: { type: "ring", data: [44] }
    },
    {
      id: "my-voice",
      style: "dark",
      owner: "Я",
      title: "Мои голосовые",
      value: "44",
      unit: "мин",
      scene: "wave",
      insightLabel: "Длительность в демо",
      insightValue: "44 мин",
      chart: { type: "ring", data: [44] }
    },
    {
      id: "her-circles",
      style: "light",
      owner: "Она",
      title: "Её кружочки",
      value: "44",
      unit: "видеосообщения",
      scene: "circle",
      insightLabel: "Кружочков в демо",
      insightValue: "44",
      chart: { type: "ring", data: [44] }
    },
    {
      id: "my-circles",
      style: "dark",
      owner: "Я",
      title: "Мои кружочки",
      value: "44",
      unit: "видеосообщения",
      scene: "circle",
      insightLabel: "Кружочков в демо",
      insightValue: "44",
      chart: { type: "ring", data: [44] }
    },
    {
      id: "her-time",
      style: "light",
      owner: "Она",
      title: "Когда она чаще пишет",
      value: "44:00",
      unit: "",
      scene: "clock",
      insightLabel: "Активность по часам",
      insightValue: "44:00",
      chart: {
        type: "towers",
        data: [44, 44, 44, 44, 44, 44, 44],
        labels: ["00", "04", "08", "12", "16", "20", "24"],
        note: "Условное время демо"
      }
    },
    {
      id: "my-time",
      style: "dark",
      owner: "Я",
      title: "Когда я чаще пишу",
      value: "44:00",
      unit: "",
      scene: "clock",
      insightLabel: "Активность по часам",
      insightValue: "44:00",
      chart: {
        type: "towers",
        data: [44, 44, 44, 44, 44, 44, 44],
        labels: ["00", "04", "08", "12", "16", "20", "24"],
        note: "Условное время демо"
      }
    },
    {
      id: "her-night",
      style: "light",
      owner: "Она",
      title: "Её ночные сообщения",
      value: "44",
      unit: "сообщения",
      scene: "moon",
      insightLabel: "Ночных сообщений",
      insightValue: "44",
      chart: { type: "bars", data: [46, 62, 38, 74, 50, 84, 56] }
    },
    {
      id: "my-night",
      style: "dark",
      owner: "Я",
      title: "Мои ночные сообщения",
      value: "44",
      unit: "сообщения",
      scene: "night-arc",
      insightLabel: "Ночных сообщений",
      insightValue: "44",
      chart: { type: "bars", data: [58, 42, 70, 48, 82, 54, 66] }
    },
    {
      id: "her-phrases",
      style: "light",
      owner: "Она",
      title: "Что она часто пишет",
      value: "",
      unit: "",
      scene: "phrases",
      phrases: [
        { text: "Фраза 1", count: "44" },
        { text: "Фраза 2", count: "44" },
        { text: "Фраза 3", count: "44" }
      ]
    },
    {
      id: "my-phrases",
      style: "dark",
      owner: "Я",
      title: "Что я часто пишу",
      value: "",
      unit: "",
      scene: "phrases",
      phrases: [
        { text: "Фраза 1", count: "44" },
        { text: "Фраза 2", count: "44" },
        { text: "Фраза 3", count: "44" }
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
