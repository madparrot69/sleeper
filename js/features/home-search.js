import { appState } from "../core/state.js";

const SEARCH_INDEX = [
  {
    title: "Падіння у сні",
    meta: "Тлумачення символу",
    triggers: ["падіння", "падати", "впав", "впала", "прірва", "висота", "обрив", "falling"],
    action: () => appState.openSymbolInMeaning?.("falling"),
  },
  {
    title: "Політ у сні",
    meta: "Тлумачення символу",
    triggers: ["політ", "летіти", "літати", "крила", "небо", "ширяти", "високо", "wing", "flying"],
    action: () => appState.openSymbolInMeaning?.("wing"),
  },
  {
    title: "Дім у сні",
    meta: "Тлумачення символу",
    triggers: ["дім", "будинок", "квартира", "кімната", "житло", "стіни", "дах", "house", "home"],
    action: () => appState.openSymbolInMeaning?.("house"),
  },
  {
    title: "Ключ у сні",
    meta: "Тлумачення символу",
    triggers: ["ключ", "замок", "двері", "відкрити", "секрет", "таємниця", "код", "key"],
    action: () => appState.openSymbolInMeaning?.("key"),
  },
  {
    title: "Кохання у сні",
    meta: "Тлумачення символу",
    triggers: ["кохання", "любов", "серце", "почуття", "романтика", "побачення", "обійми", "love"],
    action: () => appState.openSymbolInMeaning?.("love"),
  },
  {
    title: "Змія у сні",
    meta: "Тлумачення символу",
    triggers: ["змія", "гадюка", "укус", "плазун", "небезпека", "snake"],
    action: () => appState.openSymbolInMeaning?.("snake"),
  },
  {
    title: "Павук у сні",
    meta: "Тлумачення символу",
    triggers: ["павук", "павутина", "комаха", "сітка", "пастка", "spider"],
    action: () => appState.openSymbolInMeaning?.("spider"),
  },
  {
    title: "Зуби у сні",
    meta: "Тлумачення символу",
    triggers: ["зуби", "зуб", "випав зуб", "стоматолог", "щелепа", "усмішка", "teeth"],
    action: () => appState.openSymbolInMeaning?.("teeth"),
  },
  {
    title: "Потяг у сні",
    meta: "Тлумачення символу",
    triggers: ["потяг", "поїзд", "вокзал", "дорога", "подорож", "рейки", "запізнитися", "train"],
    action: () => appState.openSymbolInMeaning?.("train"),
  },
  {
    title: "Вода у сні",
    meta: "Тлумачення символу",
    triggers: ["вода", "море", "океан", "річка", "дощ", "хвилі", "плавати", "потоп", "water"],
    action: () => appState.openSymbolInMeaning?.("water"),
  },
  {
    title: "Тест якості сну",
    meta: "Головна · Опитування",
    triggers: ["тест", "якість сну", "перевірка", "опитування", "анкета", "результат", "головна"],
    action: () => {
      document.querySelector(".carousel-window")?.scrollIntoView({ behavior: "smooth" });
    },
  },
  {
    title: "Статистика сну",
    meta: "Розділ",
    triggers: ["статистика", "графік", "години", "середній час", "прогрес", "історія", "звіт"],
    action: () => {
      const btn = document.querySelector('.sidebar .buttons button[data-page="./pages/statistics.html"]');
      if (btn) appState.loadPage?.("./pages/statistics.html", btn);
    },
  },
  {
    title: "Щоденник снів",
    meta: "Розділ · Нотатки, теги, емоції",
    triggers: ["щоденник", "нотатки", "емоції", "банка", "марбли", "шифратор", "текст", "enigma"],
    action: () => {
      const btn = document.querySelector('.sidebar .buttons button[data-page="./pages/enigma.html"]');
      if (btn) appState.loadPage?.("./pages/enigma.html", btn);
    },
  },
  {
    title: "Що таке сон і як він працює",
    meta: "Довідка",
    triggers: ["що таке сон", "rem", "nrem", "фаза", "цикл", "мелатонін", "мозок", "біологія"],
    action: () => appState.openModal?.("sleep-info-modal"),
  },
  {
    title: "Профіль та акаунт",
    meta: "Налаштування",
    triggers: ["профіль", "акаунт", "увійти", "реєстрація", "стать", "ім'я", "логін"],
    action: () => appState.openModal?.("auth-modal"),
  },
];

export function initHomeSearch() {
  const homeSearchBox = document.getElementById("home-search");
  const homeSearchInput = document.getElementById("home-search-input");
  const homeSearchResults = document.getElementById("home-search-results");

  if (!homeSearchInput || !homeSearchResults) return;

  let currentMatches = [];

  function renderSearchDropdown() {
    const query = homeSearchInput.value.trim().toLowerCase();
    if (!query) {
      homeSearchResults.hidden = true;
      currentMatches = [];
      return;
    }

    currentMatches = SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.triggers.some((t) => t.includes(query) || query.includes(t)),
    ).slice(0, 6);

    if (currentMatches.length === 0) {
      homeSearchResults.innerHTML = `<div class="search-empty">Нічого не знайдено за запитом «${query}»</div>`;
    } else {
      homeSearchResults.innerHTML = currentMatches
        .map(
          (item, idx) => `
          <button type="button" class="search-item" data-search-idx="${idx}">
            <span class="search-item__title">${item.title}</span>
            <span class="search-item__meta">${item.meta}</span>
          </button>
        `,
        )
        .join("");

      homeSearchResults.querySelectorAll(".search-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const match = currentMatches[Number(btn.dataset.searchIdx)];
          homeSearchResults.hidden = true;
          homeSearchInput.value = "";
          if (match) match.action();
        });
      });
    }

    homeSearchResults.hidden = false;
  }

  homeSearchInput.addEventListener("input", renderSearchDropdown);

  homeSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && currentMatches.length > 0) {
      e.preventDefault();
      homeSearchResults.hidden = true;
      homeSearchInput.value = "";
      currentMatches[0].action();
    } else if (e.key === "Escape") {
      homeSearchResults.hidden = true;
    }
  });

  document.addEventListener("click", (e) => {
    if (homeSearchBox && !homeSearchBox.contains(e.target)) {
      homeSearchResults.hidden = true;
    }
  });
}
