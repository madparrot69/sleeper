const carouselTrack = document.querySelector(".carousel-track");
const slides = document.querySelectorAll(".carousel-slide");
const nextButtons = document.querySelectorAll(".next");
const prevButton = document.querySelector(".prev");
const resultSlide = document.querySelector(".carousel-slide--result");
const dotsList = document.querySelector(".carousel-dots ul");
let currentSlide = 0;
let isTestCompleted = false;

const guestData = {
  last_test: null,
  recent_symbols: [],
  sleep_logs: [],
  sleep_stages: null,
  heart_rate: null,
};

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("sleeper_current_user") || "null");
  } catch {
    return null;
  }
}

function getDataItem(key, fallback) {
  const user = getCurrentUser();
  if (!user) {
    return guestData[key] ?? fallback;
  }
  try {
    const raw = localStorage.getItem(`sleeper_${user.email}_${key}`);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setDataItem(key, value) {
  const user = getCurrentUser();
  if (!user) {
    guestData[key] = value;
    return;
  }
  localStorage.setItem(`sleeper_${user.email}_${key}`, JSON.stringify(value));
  scheduleCloudPush();
}

// Хмарна синхронізація (Firebase Auth + Firestore, якщо задано SLEEPER_FIREBASE_CONFIG)
let cloudAuth = null;
let cloudDb = null;
let cloudPushTimer = null;
let cloudSyncNote = "";

function isCloudEnabled() {
  return Boolean(
    typeof firebase !== "undefined" &&
      window.SLEEPER_FIREBASE_CONFIG &&
      window.SLEEPER_FIREBASE_CONFIG.apiKey,
  );
}

function initCloudSync() {
  if (!isCloudEnabled()) return;
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(window.SLEEPER_FIREBASE_CONFIG);
    }
    cloudAuth = firebase.auth();
    cloudDb = firebase.firestore();

    cloudAuth.onAuthStateChanged(async (fbUser) => {
      if (!fbUser) return;
      await pullUserFromCloud(fbUser.uid, fbUser.email);
    });
  } catch (err) {
    console.error("Firebase init error:", err);
  }
}

function scheduleCloudPush() {
  if (!cloudDb) return;
  const user = getCurrentUser();
  if (!user || !user.uid) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => {
    pushUserToCloud();
  }, 400);
}

async function pushUserToCloud() {
  if (!cloudDb) return;
  const user = getCurrentUser();
  if (!user || !user.uid) return;

  try {
    await cloudDb
      .collection("users")
      .doc(user.uid)
      .set(
        {
          name: user.name,
          email: user.email,
          gender: user.gender || null,
          avatar: user.avatar || null,
          lastNameChange: user.lastNameChange || null,
          data: {
            last_test: getDataItem("last_test", null),
            recent_symbols: getDataItem("recent_symbols", []),
            sleep_logs: getDataItem("sleep_logs", []),
            sleep_stages: getDataItem("sleep_stages", null),
            heart_rate: getDataItem("heart_rate", null),
          },
          updatedAt: Date.now(),
        },
        { merge: true },
      );
    cloudSyncNote = "Хмара: синхронізовано";
  } catch (err) {
    console.error("Cloud push error:", err);
    cloudSyncNote = `Помилка хмари: ${err?.code || err?.message || "немає доступу"}`;
  }
}

async function pullUserFromCloud(uid, emailFallback) {
  if (!cloudDb || !uid) return;
  try {
    const doc = await cloudDb.collection("users").doc(uid).get();
    if (!doc.exists) {
      await pushUserToCloud();
      return;
    }
    const remote = doc.data();
    cloudSyncNote = "Хмара: синхронізовано";
    const userObj = {
      uid,
      name: remote.name || "Sleeper",
      email: remote.email || emailFallback || "",
      gender: remote.gender || null,
      avatar: remote.avatar || null,
      lastNameChange: remote.lastNameChange || null,
    };
    setCurrentUser(userObj);

    const d = remote.data || {};
    const keys = [
      ["last_test", null],
      ["recent_symbols", []],
      ["sleep_logs", []],
      ["sleep_stages", null],
      ["heart_rate", null],
    ];
    for (const [k, fallback] of keys) {
      if (d[k] !== undefined && d[k] !== null) {
        localStorage.setItem(
          `sleeper_${userObj.email}_${k}`,
          JSON.stringify(d[k]),
        );
      } else if (localStorage.getItem(`sleeper_${userObj.email}_${k}`) === null) {
        localStorage.setItem(
          `sleeper_${userObj.email}_${k}`,
          JSON.stringify(fallback),
        );
      }
    }

    applyGenderText();
    renderTodaySleep();
    if (currentPage === "./statistics.html") initStatisticsPage();
    if (!profileView?.hidden) renderAuthOrProfile();
  } catch (err) {
    console.error("Cloud pull error:", err);
  }
}

function updatePrevButton() {
  if (!prevButton) return;
  prevButton.style.display = currentSlide === 0 ? "none" : "flex";
  prevButton.style.right = "";
}

function goToSlide(index) {
  currentSlide = index;
  carouselTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
  renderDots();
  updatePrevButton();
}

function renderDots() {
  if (!dotsList) return;
  const visibleSlidesCount = isTestCompleted
    ? slides.length
    : slides.length - 1;

  dotsList.innerHTML = "";

  for (let i = 0; i < visibleSlidesCount; i++) {
    const dot = document.createElement("li");
    if (i === currentSlide) {
      dot.classList.add("active");
    }
    dot.addEventListener("click", () => {
      goToSlide(i);
    });
    dotsList.appendChild(dot);
  }
}

const MAX_SCORE = 32;

function getCheckedValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value ?? null;
}

function calculateResult() {
  let score = 0;

  const scoreMap = {
    "regular-sleep": { 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5 },
    bedtime: { earlier: 3, 10: 4, 11: 3, 12: 1, later: 0 },
    "sleep-duration": { less: 0, 5: 1, 6: 2, 7: 4, 8: 5, 9: 4 },
    "wake-up": { no: 5, sometimes: 3, often: 1, always: 0 },
    "after-alarm": { 1: 0, 2: 1, 3: 3, 4: 5 },
    "remember-dreams": { 1: 3, 2: 3, 3: 2, 4: 1 },
  };

  const answers = {};
  for (const [name, values] of Object.entries(scoreMap)) {
    const value = getCheckedValue(name);
    answers[name] = value;
    if (value !== null) {
      score += values[value] ?? 0;
    }
  }

  const activities = Array.from(
    document.querySelectorAll('input[name="activities"]:checked'),
  );
  const activityValues = activities.map((item) => item.value);
  activities.forEach((item) => {
    score += Number(item.dataset.score || 0);
  });

  score = Math.max(0, Math.min(score, MAX_SCORE));
  const percent = Math.round((score / MAX_SCORE) * 100);

  const tips = [];
  if (Number(answers["regular-sleep"]) <= 4) {
    tips.push("Лягай і прокидайся в один час навіть у вихідні — це стабілізує біоритм.");
  }
  if (answers.bedtime === "12" || answers.bedtime === "later") {
    tips.push("Зсунь відбій на 30–60 хв раніше, ближче до 22:00–23:00.");
  }
  if (["less", "5", "6"].includes(answers["sleep-duration"])) {
    tips.push("Намагайся спати 7–8 годин — недосип швидко накопичує втому.");
  }
  if (activityValues.includes("phone") || activityValues.includes("tv")) {
    tips.push("Відклади телефон і серіали за годину до сну — синє світло гальмує мелатонін.");
  }
  if (answers["wake-up"] === "often" || answers["wake-up"] === "always") {
    tips.push("Провітрюй спальню перед сном і не пий каву після 15:00.");
  }
  if (answers["after-alarm"] === "1" || answers["after-alarm"] === "2") {
    tips.push("Не переставляй будильник і виходь на денне світло одразу після підйому.");
  }

  if (tips.length === 0) {
    tips.push("Підтримуй поточний графік — твій організм добре відновлюється.");
    tips.push("Зберігай вечірній ритуал без екранів для глибшої REM-фази.");
  }

  return { score, percent, tips: tips.slice(0, 3) };
}

function showResult() {
  const { score, percent, tips } = calculateResult();

  let title = "";
  let description = "";

  if (score >= 24) {
    title = "Чудова якість сну";
    description =
      "Твій режим і вечірні звички добре підтримують глибоке відновлення організму.";
  } else if (score >= 15) {
    title = "Непогано, але є резерв";
    description =
      "Основа хороша, проте кілька дрібних корекцій зроблять сон значно глибшим.";
  } else {
    title = "Сон потребує уваги";
    description =
      "Нестабільний режим, пізній відбій або гаджети перед сном заважають відпочивати.";
  }

  setDataItem("last_test", {
    score,
    maxScore: MAX_SCORE,
    percent,
    title,
    bedtime: getCheckedValue("bedtime") || "11",
  });

  resultSlide.innerHTML = `
    <div class="result-summary">
      <h1>${title}</h1>
      <p class="result-score">Результат: <strong>${score} з ${MAX_SCORE}</strong> (${percent}%)</p>
      <p class="result-desc">${description}</p>
      <button type="button" class="restart">Пройти ще раз</button>
    </div>
    <div class="result-tips">
      <h2>Короткі поради</h2>
      <ul>
        ${tips.map((tip) => `<li>${tip}</li>`).join("")}
      </ul>
    </div>
  `;

  resultSlide.querySelector(".restart").addEventListener("click", () => {
    isTestCompleted = false;
    goToSlide(0);
  });
}

nextButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (currentSlide < slides.length - 1) {
      const nextIndex = currentSlide + 1;

      if (nextIndex === slides.length - 1) {
        isTestCompleted = true;
        showResult();
      }

      goToSlide(nextIndex);
    }
  });
});

if (prevButton) {
  prevButton.addEventListener("click", () => {
    if (currentSlide > 0) {
      goToSlide(currentSlide - 1);
    }
  });
}

renderDots();
updatePrevButton();

const mainContainer = document.querySelector("main");
const navButtons = document.querySelectorAll(".sidebar .buttons button[data-page]");
let homeNodes = mainContainer ? Array.from(mainContainer.childNodes) : [];
let currentPage = "home";

async function loadPage(page, clickedBtn) {
  if (!mainContainer || page === currentPage) return;

  navButtons.forEach((btn) => btn.classList.remove("active"));
  clickedBtn.classList.add("active");

  if (currentPage === "home") {
    homeNodes = Array.from(mainContainer.childNodes);
  }

  if (page === "home") {
    mainContainer.className = "home";
    mainContainer.replaceChildren(...homeNodes);
    currentPage = "home";
    applyGenderText();
    return;
  }

  try {
    const response = await fetch(page);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    const importedMain = doc.querySelector("main");

    if (importedMain) {
      mainContainer.className = importedMain.className
        ? `home ${importedMain.className}`
        : "home";
      mainContainer.innerHTML = importedMain.innerHTML;
    } else {
      mainContainer.className = "home";
      mainContainer.innerHTML = html;
    }

    if (page === "./meaning.html") {
      initMeaningPage();
    } else if (page === "./statistics.html") {
      initStatisticsPage();
    } else if (page === "./enigma.html") {
      initEnigmaPage();
    }

    currentPage = page;
  } catch (err) {
    console.error(`Не вдалося завантажити ${page}:`, err);
  }
}

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    loadPage(btn.dataset.page, btn);
  });
});

// Мобільне бургер-меню (<= 600px)
const burgerBtn = document.getElementById("burger-btn");
const mobileDrawer = document.getElementById("mobile-drawer");
const mobilePageBtns = document.querySelectorAll("[data-mobile-page]");
const mobileModalBtns = document.querySelectorAll("[data-mobile-modal]");

if (burgerBtn && mobileDrawer) {
  burgerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = mobileDrawer.hidden;
    mobileDrawer.hidden = !isHidden;
    burgerBtn.textContent = isHidden ? "×" : "☰";
  });

  document.addEventListener("click", (e) => {
    if (
      !mobileDrawer.hidden &&
      !mobileDrawer.contains(e.target) &&
      e.target !== burgerBtn
    ) {
      mobileDrawer.hidden = true;
      burgerBtn.textContent = "☰";
    }
  });
}

mobilePageBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const page = btn.dataset.mobilePage;
    mobilePageBtns.forEach((b) => b.classList.toggle("active", b === btn));
    const sidebarMatch = document.querySelector(
      `.sidebar .buttons button[data-page="${page}"]`,
    );
    if (sidebarMatch) loadPage(page, sidebarMatch);
    if (mobileDrawer && burgerBtn) {
      mobileDrawer.hidden = true;
      burgerBtn.textContent = "☰";
    }
  });
});

mobileModalBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (mobileDrawer && burgerBtn) {
      mobileDrawer.hidden = true;
      burgerBtn.textContent = "☰";
    }
    openModal(btn.dataset.mobileModal);
  });
});

// Модальні вікна (Профіль та Інформація про сон)
const modalTriggers = document.querySelectorAll("[data-modal]");
const modals = document.querySelectorAll(".modal-overlay");

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  if (modalId === "auth-modal") {
    renderAuthOrProfile();
  }
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeAllModals() {
  modals.forEach((modal) => {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  });
}

modalTriggers.forEach((trigger) => {
  trigger.addEventListener("click", () => {
    openModal(trigger.dataset.modal);
  });
});

modals.forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest(".modal-close")) {
      closeAllModals();
    }
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllModals();
  }
});

// Перемикання Увійти / Зареєструватися та Міні-профіль
const authView = document.getElementById("auth-view");
const profileView = document.getElementById("profile-view");
const authTabs = document.querySelectorAll(".auth-tab");
const authNameField = document.querySelector(".auth-field--name");
const authSubmitBtn = document.querySelector(".auth-submit");
const authForm = document.getElementById("auth-form");
const authMessage = document.getElementById("auth-message");
const authNameInput = document.getElementById("auth-name");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
let authMode = "login";

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem("sleeper_users") || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem("sleeper_users", JSON.stringify(users));
}

function setCurrentUser(user) {
  if (user) {
    localStorage.setItem("sleeper_current_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("sleeper_current_user");
  }
}

function applyGenderText() {
  const isFemale = getCurrentUser()?.gender === "female";
  const sleepLabel = document.getElementById("today-sleep-label");
  const dreamTitle = document.getElementById("today-dream-title");
  const alarmSleepy = document.getElementById("alarm-sleepy-text");
  if (sleepLabel) sleepLabel.textContent = isFemale ? "Я спала:" : "Я спав:";
  if (dreamTitle) {
    dreamTitle.textContent = isFemale
      ? "Сьогодні уві сні я бачила..."
      : "Сьогодні уві сні я бачив...";
  }
  if (alarmSleepy) {
    alarmSleepy.textContent = isFemale
      ? "трохи сонна, але швидко розходжуюся"
      : "трохи сонний, але швидко розходжуюся";
  }
}

const TOTEM_ANIMALS = [
  {
    max: 2.5,
    name: "Жираф",
    img: "./img/totem-animal/giraf.png",
    fact: "Жирафи сплять лише ~1.9–2 години на добу короткими уривками. Тобі критично бракує глибокого відновлення.",
  },
  {
    max: 3.5,
    name: "Кінь",
    img: "./img/totem-animal/horse.png",
    fact: "Коні сплять близько 2.5–3 годин на добу, переважно дрімаючи стоячи. Час дати організму повноцінний відпочинок.",
  },
  {
    max: 4.5,
    name: "Слон",
    img: "./img/totem-animal/elefant.png",
    fact: "Дикі слони сплять усього ~4 години на добу й рідко бачать довгі сни. Твій ресурс тримається на витривалості.",
  },
  {
    max: 5.5,
    name: "Коза",
    img: "./img/totem-animal/goat.png",
    fact: "Кози сплять близько 5 годин на добу й прокидаються від найменшого шуму. Сон занадто короткий для повного відновлення.",
  },
  {
    max: 6.5,
    name: "Дельфін",
    img: "./img/totem-animal/dolphine.png",
    fact: "Дельфіни сплять ~6 годин, буквально однією півкулею мозку. Ти встигаєш відпочити частково, але не на 100%.",
  },
  {
    max: 7.5,
    name: "Бобер",
    img: "./img/totem-animal/beber.png",
    fact: "Бобри сплять ~7–7.5 годин на добу — працьовитий, зібраний ритм із хорошим балансом між справами та сном.",
  },
  {
    max: 8.5,
    name: "Кролик",
    img: "./img/totem-animal/rabbit.png",
    fact: "Кролики сплять ~8 годин на добу — це ідеальний збіг із золотою людською нормою сну!",
  },
  {
    max: 9.8,
    name: "Шимпанзе",
    img: "./img/totem-animal/chimpanzee.png",
    fact: "Шимпанзе сплять ~9.5 годин на добу з вираженою REM-фазою. Твій мозок отримує щедрий запас відновлення.",
  },
  {
    max: 11.5,
    name: "Собака",
    img: "./img/totem-animal/dog.png",
    fact: "Собаки сплять ~10–11 годин на добу, легко набираючи додатковий відпочинок про запас.",
  },
  {
    max: 13.9,
    name: "Лев",
    img: "./img/totem-animal/lion.png",
    fact: "Леви відпочивають 12–14 годин на добу без жодного поспіху, накопичуючи максимум енергії.",
  },
  {
    max: Infinity,
    name: "Кіт",
    img: "./img/totem-animal/cat.png",
    fact: "Коти сплять 14–16 годин на добу — абсолютний майстер затишку, глибокого релаксу та яскравих снів.",
  },
];

function getTotemAnimal(avgHours) {
  return (
    TOTEM_ANIMALS.find((animal) => avgHours < animal.max) ||
    TOTEM_ANIMALS[TOTEM_ANIMALS.length - 1]
  );
}

function buildSmoothAreaSvg(
  series,
  gradId,
  glowId,
  height = 68,
  badgeText = null,
) {
  const w = 260;
  const padX = 8;
  const padY = 10;
  const maxVal = Math.max(10, ...series.map((d) => d.hours));
  const clampY = (val) => Math.max(padY, Math.min(height - padY, val));

  const pts = series.map((day, idx) => {
    const x = padX + (idx / (series.length - 1)) * (w - padX * 2);
    const y = height - padY - (day.hours / maxVal) * (height - padY * 2);
    return [x, y];
  });

  let lineD = `M ${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = clampY(p1[1] + (p2[1] - p0[1]) / 6);
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = clampY(p2[1] - (p3[1] - p1[1]) / 6);
    lineD += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }

  const areaD = `${lineD} L ${pts[pts.length - 1][0]},${height} L ${pts[0][0]},${height} Z`;

  const gridLinesHtml = pts
    .map(
      ([x]) =>
        `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="rgba(201, 169, 242, 0.14)" stroke-width="1" vector-effect="non-scaling-stroke" />`,
    )
    .join("");

  const dotsHtml = pts
    .map(([x, y], i) => {
      const leftPct = (x / w) * 100;
      const topPct = (y / height) * 100;
      const isLast = i === pts.length - 1;
      return `<span class="chart-dot ${isLast ? "chart-dot--active" : ""}" style="left: ${leftPct}%; top: ${topPct}%;"></span>`;
    })
    .join("");

  const lastPt = pts[pts.length - 1];
  const badgeHtml = badgeText
    ? `<span class="chart-badge" style="left: ${(lastPt[0] / w) * 100}%; top: ${(lastPt[1] / height) * 100}%;">${badgeText}</span>`
    : "";

  return `
    <div class="chart-wrap" style="height: ${height}px;">
      <svg viewBox="0 0 ${w} ${height}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a855f7" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#a855f7" stop-opacity="0" />
          </linearGradient>
        </defs>
        ${gridLinesHtml}
        <path d="${areaD}" fill="url(#${gradId})" />
        <path d="${lineD}" fill="none" stroke="#c9a9f2" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke" />
      </svg>
      ${dotsHtml}
      ${badgeHtml}
    </div>
  `;
}

function renderAuthOrProfile() {
  if (!authView || !profileView) return;
  const authModalCard = document.querySelector("#auth-modal .modal-card");
  const user = getCurrentUser();

  if (!user) {
    authModalCard?.classList.remove("modal-card--profile");
    authView.hidden = false;
    profileView.hidden = true;
    return;
  }

  authModalCard?.classList.add("modal-card--profile");
  authView.hidden = true;
  profileView.hidden = false;

  const lastTest = getDataItem("last_test", null);
  const recentKeys = getDataItem("recent_symbols", []);
  const sleepLogs = getDataItem("sleep_logs", []);

  const initial = (user.name || user.email || "S").charAt(0).toUpperCase();

  // Середній час сну за останні 7 записів (міняються числа — одразу міняється тотем)
  const latest7 = [...sleepLogs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);
  const hasAvg = latest7.length > 0;
  const avgHours = hasAvg
    ? latest7.reduce((sum, item) => sum + item.hours, 0) / latest7.length
    : 0;
  const avgH = Math.floor(avgHours);
  const avgM = Math.round((avgHours - avgH) * 60);
  const avgText = hasAvg ? `${avgH}г ${avgM}хв` : "—";

  // Тотемна тварина відкривається, коли є мінімум 7 записів про сон
  const MIN_DAYS_FOR_TOTEM = 7;
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const isTotemUnlocked = sleepLogs.length >= MIN_DAYS_FOR_TOTEM;
  const totem = isTotemUnlocked ? getTotemAnimal(avgHours) : null;

  const daysLeft = Math.max(0, MIN_DAYS_FOR_TOTEM - sleepLogs.length);
  const unlockPct = Math.min(
    100,
    Math.round((sleepLogs.length / MIN_DAYS_FOR_TOTEM) * 100),
  );

  const avatarContent = user.avatar
    ? `<img src="${user.avatar}" alt="${user.name}" />`
    : totem
      ? `<img src="${totem.img}" alt="${totem.name}" />`
      : initial;

  const totemBannerHtml = totem
    ? `<div class="totem-banner">
         <div class="totem-banner__text">
           <span class="totem-tag">Твоя тотемна тварина за останній тиждень</span>
           <h4>${totem.name}</h4>
           <p>${totem.fact}</p>
         </div>
         <img src="${totem.img}" alt="${totem.name}" class="totem-banner__img" />
       </div>`
    : `<div class="totem-banner">
         <div class="totem-banner__text">
           <span class="totem-tag">Твоя тотемна тварина по сну</span>
           <h4>Потрібно ще ${daysLeft} дн. записів</h4>
           <p>Записуй сон у блоці «Я спав...» на головній (${sleepLogs.length} з ${MIN_DAYS_FOR_TOTEM} днів), щоб відкрити свій тотем за реальною статистикою.</p>
           <div class="totem-progress">
             <div class="totem-progress__fill" style="width: ${unlockPct}%"></div>
           </div>
         </div>
       </div>`;

  // 7-денна крива для профілю
  const logsMap = Object.fromEntries(sleepLogs.map((l) => [l.date, l.hours]));
  const dayNames = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const profileSeries = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    profileSeries.push({
      label: dayNames[d.getDay()],
      hours: logsMap[key] ?? 0,
    });
  }

  const validSymbols = recentKeys.filter((k) => DREAM_SYMBOLS[k]);
  const symbolsHtml =
    validSymbols.length > 0
      ? `<div class="profile-symbols">
           ${validSymbols
             .map(
               (k) => `<span class="profile-symbol-chip">
                 <img src="${DREAM_SYMBOLS[k].icon}" alt="${DREAM_SYMBOLS[k].title}" />
                 ${DREAM_SYMBOLS[k].title.replace(" у сні", "")}
               </span>`,
             )
             .join("")}
         </div>`
      : `<p class="profile-empty">Немає переглянутих символів</p>`;

  let adviceText = "Записуй тривалість сну щодня, щоб бачити точну динаміку та отримати свій тотем.";
  if (hasAvg) {
    if (avgHours < 6.5) {
      adviceText = "Спробуй лягати на 30–60 хв раніше та відкласти телефон перед сном — це швидко покращить відновлення.";
    } else if (avgHours <= 8.5) {
      adviceText = "Твій середній час сну у чудовій нормі! Підтримуй стабільний час підйому навіть у вихідні.";
    } else {
      adviceText = "Ти спиш довше за середню норму — зверни увагу на регулярність підйому та денне світло вранці.";
    }
  }

  profileView.innerHTML = `
    <div class="profile-layout">
      <div class="profile-left">
        <div class="profile-identity">
          <label class="profile-avatar-upload" title="Змінити аватарку">
            <div class="profile-avatar-lg">${avatarContent}</div>
            <span class="profile-avatar-badge">✎</span>
            <input type="file" id="avatar-upload-input" accept="image/*" hidden />
          </label>
          <div class="profile-name-row" id="profile-name-row">
            <h3>${user.name}</h3>
            <button type="button" class="profile-edit-btn" id="profile-edit-name-btn" title="Редагувати ім'я">✎</button>
          </div>
          <div class="profile-name-edit" id="profile-name-edit" hidden>
            <input type="text" id="profile-name-input" value="${user.name}" maxlength="24" />
            <button type="button" id="profile-name-save" title="Зберегти">✓</button>
            <button type="button" id="profile-name-cancel" title="Скасувати">✕</button>
          </div>
          <span class="profile-name-hint" id="profile-name-hint" hidden></span>
          <p>${user.email}</p>
        </div>

        <div class="profile-section">
          <span class="profile-label">Стать</span>
          <div class="profile-gender">
            <button
              type="button"
              class="gender-btn gender-btn--male ${user.gender === "male" ? "active" : ""}"
              data-gender="male"
              aria-label="Чоловіча"
              title="Чоловіча"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="10" cy="14" r="5" />
                <path d="M19 5l-5.4 5.4" />
                <path d="M15 5h4v4" />
              </svg>
            </button>
            <button
              type="button"
              class="gender-btn gender-btn--female ${user.gender === "female" ? "active" : ""}"
              data-gender="female"
              aria-label="Жіноча"
              title="Жіноча"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="9" r="5" />
                <path d="M12 14v7" />
                <path d="M9 18h6" />
              </svg>
            </button>
          </div>
        </div>

        <div class="profile-mini-stats">
          <span class="profile-label" style="color: rgba(201, 169, 242, 0.72); font-size: 11.5px; text-transform: uppercase;">Мій сон у цифрах</span>
          <div class="mini-stat-row">
            <span>Якість сну</span>
            <strong>${lastTest ? `${lastTest.percent}%` : "—"}</strong>
          </div>
          <div class="mini-stat-row">
            <span>Тривалість</span>
            <strong>${avgText}</strong>
          </div>
          <div class="mini-stat-row">
            <span>Записів сну</span>
            <strong>${sleepLogs.length}</strong>
          </div>
        </div>

        <div class="profile-section">
          <span class="profile-label">Останні символи</span>
          ${symbolsHtml}
        </div>

        <button type="button" class="profile-logout">Вийти</button>
      </div>

      <div class="profile-right">
        ${totemBannerHtml}

        <div class="profile-metrics-row">
          <div class="metric-tile">
            <div class="metric-tile__top">
              <img src="./img/icon/star.svg" alt="Якість" />
              <strong>${lastTest ? `${lastTest.percent}%` : "—"}</strong>
            </div>
            <span>Якість сну</span>
          </div>
          <div class="metric-tile">
            <div class="metric-tile__top">
              <img src="./img/icon/time.svg" alt="Тривалість" />
              <strong>${avgText}</strong>
            </div>
            <span>Тривалість</span>
          </div>
          <div class="metric-tile">
            <div class="metric-tile__top">
              <img src="./img/icon/sun.svg" alt="Час сну" />
              <strong>${(() => {
                if (!hasAvg && !lastTest) return "—";
                const bedMap = { earlier: 21.5, 10: 22, 11: 23, 12: 24, later: 25 };
                const bedH = bedMap[lastTest?.bedtime] ?? 23;
                const fmt = (hVal) => {
                  const totalMins = Math.round(((hVal % 24) + 24) % 24 * 60);
                  const hh = String(Math.floor(totalMins / 60)).padStart(2, "0");
                  const mm = String(totalMins % 60).padStart(2, "0");
                  return `${hh}:${mm}`;
                };
                if (!hasAvg) return `${fmt(bedH)} – —`;
                return `${fmt(bedH)} – ${fmt(bedH + avgHours)}`;
              })()}</strong>
            </div>
            <span>Час сну</span>
          </div>
        </div>

        <div class="profile-chart-card">
          <div class="profile-chart-head">
            <span>Динаміка сну</span>
            <small>Останні 7 днів</small>
          </div>
          ${buildSmoothAreaSvg(
            profileSeries,
            "profileAreaGrad",
            "profileGlow",
            72,
            hasAvg ? `${Math.min(100, Math.round((avgHours / 8) * 100))}%` : null,
          )}
          <div class="profile-chart-days">
            ${profileSeries.map((d) => `<span>${d.label}</span>`).join("")}
          </div>
        </div>

        <div class="profile-tip-card">
          <strong>Порада на сьогодні</strong>
          <p>${adviceText}</p>
        </div>

        <div class="profile-health-card">
          <div class="profile-health-card__head">
            <strong>Налаштування: Health Connect / Google Fit</strong>
            <span>Примусовий запуск синхронізації або доступів</span>
          </div>
          <div class="profile-health-card__actions">
            <button type="button" class="profile-hc-btn profile-hc-btn--primary" id="profile-force-sync-hc">
              ↻ Синхронізувати зараз
            </button>
            <button type="button" class="profile-hc-btn" id="profile-open-hc">
              ⚙ Відкрити Health Connect / Fit
            </button>
          </div>
          <p class="profile-hc-status" id="profile-hc-status" ${cloudSyncNote ? "" : "hidden"}>${cloudSyncNote}</p>
        </div>
      </div>
    </div>
  `;

  const avatarInput = profileView.querySelector("#avatar-upload-input");
  if (avatarInput) {
    avatarInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file || !file.type.startsWith("image/")) return;

      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          // Стискаємо до 256x256, щоб не переповнити localStorage
          const size = 256;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

          const avatarDataUrl = canvas.toDataURL("image/webp", 0.85);
          const updatedUser = { ...user, avatar: avatarDataUrl };
          setCurrentUser(updatedUser);

          const users = getUsers().map((u) =>
            u.email === user.email ? { ...u, avatar: avatarDataUrl } : u,
          );
          saveUsers(users);
          scheduleCloudPush();
          renderAuthOrProfile();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const editNameBtn = profileView.querySelector("#profile-edit-name-btn");
  const nameRow = profileView.querySelector("#profile-name-row");
  const nameEditBox = profileView.querySelector("#profile-name-edit");
  const nameInput = profileView.querySelector("#profile-name-input");
  const nameSaveBtn = profileView.querySelector("#profile-name-save");
  const nameCancelBtn = profileView.querySelector("#profile-name-cancel");
  const nameHint = profileView.querySelector("#profile-name-hint");

  const profileForceSyncBtn = profileView.querySelector("#profile-force-sync-hc");
  const profileOpenHcBtn = profileView.querySelector("#profile-open-hc");
  const profileHcStatus = profileView.querySelector("#profile-hc-status");

  if (profileForceSyncBtn) {
    profileForceSyncBtn.addEventListener("click", async () => {
      profileForceSyncBtn.disabled = true;
      const msg = await syncHealthConnect(false);
      profileForceSyncBtn.disabled = false;
      if (profileHcStatus && msg) {
        profileHcStatus.hidden = false;
        profileHcStatus.textContent = msg;
      }
    });
  }

  if (profileOpenHcBtn) {
    profileOpenHcBtn.addEventListener("click", async () => {
      const msg = await openHealthConnectApp();
      if (profileHcStatus && msg) {
        profileHcStatus.hidden = false;
        profileHcStatus.textContent = msg;
      }
    });
  }

  const msPassed = user.lastNameChange
    ? Date.now() - user.lastNameChange
    : Infinity;
  const canChangeName = msPassed >= SEVEN_DAYS_MS;
  const daysRemaining = canChangeName
    ? 0
    : Math.ceil((SEVEN_DAYS_MS - msPassed) / (24 * 60 * 60 * 1000));

  if (editNameBtn) {
    editNameBtn.addEventListener("click", () => {
      if (!canChangeName) {
        if (nameHint) {
          nameHint.hidden = false;
          nameHint.textContent = `Ім'я можна змінювати раз на 7 днів (залишилось ${daysRemaining} дн.)`;
        }
        return;
      }
      if (nameRow) nameRow.hidden = true;
      if (nameEditBox) nameEditBox.hidden = false;
      if (nameHint) nameHint.hidden = true;
      nameInput?.focus();
    });
  }

  if (nameCancelBtn) {
    nameCancelBtn.addEventListener("click", () => {
      if (nameRow) nameRow.hidden = false;
      if (nameEditBox) nameEditBox.hidden = true;
      if (nameHint) nameHint.hidden = true;
    });
  }

  if (nameSaveBtn) {
    nameSaveBtn.addEventListener("click", () => {
      const newName = nameInput?.value.trim() || "";
      if (!newName) {
        if (nameHint) {
          nameHint.hidden = false;
          nameHint.textContent = "Ім'я не може бути порожнім";
        }
        return;
      }
      if (newName === user.name) {
        if (nameRow) nameRow.hidden = false;
        if (nameEditBox) nameEditBox.hidden = true;
        return;
      }

      const now = Date.now();
      const updatedUser = { ...user, name: newName, lastNameChange: now };
      setCurrentUser(updatedUser);

      const users = getUsers().map((u) =>
        u.email === user.email
          ? { ...u, name: newName, lastNameChange: now }
          : u,
      );
      saveUsers(users);
      scheduleCloudPush();
      renderAuthOrProfile();
    });
  }

  profileView.querySelectorAll(".gender-btn").forEach((gBtn) => {
    gBtn.addEventListener("click", () => {
      const gender = gBtn.dataset.gender;
      const updatedUser = { ...user, gender };
      setCurrentUser(updatedUser);

      const users = getUsers().map((u) =>
        u.email === user.email ? { ...u, gender } : u,
      );
      saveUsers(users);
      scheduleCloudPush();
      applyGenderText();
      renderAuthOrProfile();
    });
  });

  profileView.querySelector(".profile-logout").addEventListener("click", () => {
    cloudAuth?.signOut().catch(() => {});
    setCurrentUser(null);
    guestData.last_test = null;
    guestData.recent_symbols = [];
    guestData.sleep_logs = [];
    guestData.sleep_stages = null;
    guestData.heart_rate = null;
    if (authForm) authForm.reset();
    if (authMessage) authMessage.hidden = true;
    applyGenderText();
    renderTodaySleep();
    renderAuthOrProfile();
  });
}

authTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    authMode = tab.dataset.authTab;
    authTabs.forEach((t) => t.classList.toggle("active", t === tab));

    const isRegister = authMode === "register";
    if (authNameField) authNameField.hidden = !isRegister;
    if (authSubmitBtn) {
      authSubmitBtn.textContent = isRegister ? "Зареєструватися" : "Увійти";
    }
    if (authMessage) {
      authMessage.hidden = true;
      authMessage.classList.remove("error");
    }
  });
});

[authNameInput, authEmailInput, authPasswordInput].forEach((input) => {
  if (!input) return;
  input.addEventListener("input", () => {
    input.classList.remove("input-error");
    if (authMessage) {
      authMessage.hidden = true;
      authMessage.classList.remove("error");
    }
  });
});

if (authForm) {
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!authMessage) return;

    const name = authNameInput?.value.trim() || "";
    const email = authEmailInput?.value.trim().toLowerCase() || "";
    const password = authPasswordInput?.value || "";

    [authNameInput, authEmailInput, authPasswordInput].forEach((el) =>
      el?.classList.remove("input-error"),
    );

    const showAuthMessage = (text, isError = false, errorInput = null) => {
      authMessage.hidden = false;
      authMessage.textContent = text;
      authMessage.classList.toggle("error", isError);
      if (errorInput) {
        errorInput.classList.add("input-error");
        errorInput.focus();
      }
    };

    if (authMode === "register" && !name) {
      showAuthMessage("Вкажи своє ім'я.", true, authNameInput);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthMessage(
        "Введи коректний email (наприклад, name@mail.com).",
        true,
        authEmailInput,
      );
      return;
    }

    if (password.length < 6) {
      showAuthMessage(
        "Пароль має містити щонайменше 6 символів.",
        true,
        authPasswordInput,
      );
      return;
    }

    if (cloudAuth && cloudDb) {
      const prevBtnText = authSubmitBtn?.textContent || "Увійти";
      if (authSubmitBtn) {
        authSubmitBtn.disabled = true;
        authSubmitBtn.textContent =
          authMode === "register" ? "Реєстрація..." : "Вхід...";
      }
      try {
        if (authMode === "register") {
          const cred = await cloudAuth.createUserWithEmailAndPassword(
            email,
            password,
          );
          setCurrentUser({ uid: cred.user.uid, name, email });
          renderAuthOrProfile();
          await pushUserToCloud();
        } else {
          const cred = await cloudAuth.signInWithEmailAndPassword(
            email,
            password,
          );
          const existingLocal = getUsers().find((u) => u.email === email);
          setCurrentUser({
            uid: cred.user.uid,
            name: existingLocal?.name || email.split("@")[0],
            email,
          });
          renderAuthOrProfile();
          await pullUserFromCloud(cred.user.uid, email);
        }
        applyGenderText();
        renderTodaySleep();
        if (currentPage === "./statistics.html") initStatisticsPage();
        renderAuthOrProfile();
        return;
      } catch (err) {
        if (err.code === "auth/email-already-in-use") {
          showAuthMessage(
            "Акаунт із таким email уже існує. Увійди в нього.",
            true,
            authEmailInput,
          );
        } else if (err.code === "auth/user-not-found") {
          showAuthMessage(
            "Такого акаунта не існує. Спочатку зареєструйся.",
            true,
            authEmailInput,
          );
        } else if (
          err.code === "auth/wrong-password" ||
          err.code === "auth/invalid-credential"
        ) {
          showAuthMessage("Невірний email або пароль.", true, authPasswordInput);
        } else {
          showAuthMessage(err.message || "Помилка входу.", true);
        }
        return;
      } finally {
        if (authSubmitBtn) {
          authSubmitBtn.disabled = false;
          authSubmitBtn.textContent = prevBtnText;
        }
      }
    }

    const users = getUsers();

    if (authMode === "register") {
      if (users.some((u) => u.email === email)) {
        showAuthMessage(
          "Акаунт із таким email уже існує. Увійди в нього.",
          true,
          authEmailInput,
        );
        return;
      }

      const newUser = { name, email, password };
      users.push(newUser);
      saveUsers(users);
      setCurrentUser({ name: newUser.name, email: newUser.email });
      renderTodaySleep();
      if (currentPage === "./statistics.html") initStatisticsPage();
      renderAuthOrProfile();
      return;
    }

    const found = users.find((u) => u.email === email);
    if (!found) {
      showAuthMessage(
        "Такого акаунта не існує. Спочатку зареєструйся.",
        true,
        authEmailInput,
      );
      return;
    }

    if (found.password !== password) {
      showAuthMessage("Невірний пароль.", true, authPasswordInput);
      return;
    }

    setCurrentUser({
      name: found.name,
      email: found.email,
      gender: found.gender || null,
      avatar: found.avatar || null,
      lastNameChange: found.lastNameChange || null,
    });
    applyGenderText();
    renderTodaySleep();
    if (currentPage === "./statistics.html") initStatisticsPage();
    renderAuthOrProfile();
  });
}

// Сторінка Тлумачення (meaning.html)
const DREAM_SYMBOLS = {
  falling: {
    icon: "./img/icon/dream-meaning/falling.svg",
    title: "Падіння у сні",
    text: "Символізує втрату контролю, перевтому або страх не виправдати очікувань. Часто виникає у періоди стресу чи перед важливими змінами.",
    coincidence:
      "Чому трапляється збіг: при переході у глибокий сон м'язи різко розслабляються, і мозок поєднує це відчуття з поточною тривогою дня.",
  },
  wing: {
    icon: "./img/icon/dream-meaning/wing.svg",
    title: "Політ у сні",
    text: "Означає відчуття свободи, натхнення, подолання перешкод і бажання піднятися над буденністю. Легкий політ — знак впевненості у власних силах.",
    coincidence:
      "Чому трапляється збіг: після вдалого рішення або емоційного підйому мозок буквально візуалізує легкість і відсутність меж.",
  },
  house: {
    icon: "./img/icon/dream-meaning/house.svg",
    title: "Дім у сні",
    text: "Дім уособлює ваш внутрішній стан і відчуття безпеки. Нові кімнати — це приховані можливості, а затишний дім — гармонія із собою.",
    coincidence:
      "Чому трапляється збіг: прагнення стабільності або потреба у відпочинку найчастіше приводить уві сні знайомі стіни.",
  },
  key: {
    icon: "./img/icon/dream-meaning/key.svg",
    title: "Ключ у сні",
    text: "Ключ означає знайдене рішення, відкриття нових дверей або доступ до важливої таємниці, яка давно не давала спокою.",
    coincidence:
      "Чому трапляється збіг: уві сні мозок об'єднує розрізнені факти дня — тому саме після такого сну в реальності часто знаходиться потрібна відповідь.",
  },
  love: {
    icon: "./img/icon/dream-meaning/love.svg",
    title: "Кохання у сні",
    text: "Вказує на щирі почуття, потребу в близькості, теплі або важливу розмову, на яку ви чекаєте. Нагадує довіряти власним емоціям.",
    coincidence:
      "Чому трапляється збіг: підсвідомість реагує на мікросигнали близьких людей раніше, ніж ми логічно робимо висновки.",
  },
  snake: {
    icon: "./img/icon/dream-meaning/snake.svg",
    title: "Змія у сні",
    text: "Уособлює трансформацію, приховані переживання або ситуацію, де потрібна обережність і мудрість.",
    coincidence:
      "Чому трапляється збіг: коли ви відчуваєте приховану напругу в спілкуванні чи справах, мозок подає її як символ настороженості.",
  },
  spider: {
    icon: "./img/icon/dream-meaning/spider.svg",
    title: "Павук у сні",
    text: "Символ терпіння, складної задачі або відчуття, що ви заплуталися в деталях і зобов'язаннях.",
    coincidence:
      "Чому трапляється збіг: накопичені дрібні справи вдень перетворюються уві сні на образ павутини, з якої хочеться знайти вихід.",
  },
  teeth: {
    icon: "./img/icon/dream-meaning/teeth.svg",
    title: "Зуби у сні",
    text: "Один із найпоширеніших снів, що пов'язаний із хвилюванням за зовнішній вигляд, впевненість у собі або важливі слова, які важко сказати.",
    coincidence:
      "Чому трапляється збіг: під час стресу люди нерідко стискають щелепи уві сні, і мозок миттєво вплітає це фізичне відчуття у сюжет.",
  },
  train: {
    icon: "./img/icon/dream-meaning/train.svg",
    title: "Потяг у сні",
    text: "Символ життєвого маршруту, дедлайнів та руху вперед. Встигнути на потяг — знак, що ви в ритмі подій; запізнитися — страх упустити шанс.",
    coincidence:
      "Чому трапляється збіг: напередодні важливих планів або змін мозок «репетирує» таймінг і дорогу, щоб зменшити тривогу.",
  },
  water: {
    icon: "./img/icon/dream-meaning/water.svg",
    title: "Вода у сні",
    text: "Відображає емоційний стан: спокійна прозора вода — ясність і рівновага, бурхливі хвилі — сильні переживання або зміни.",
    coincidence:
      "Чому трапляється збіг: емоції та внутрішня напруга найчастіше проявляються у снах через стихію води, яка змінюється разом із вашим настроєм.",
  },
};

let dreamsDbLoaded = false;

async function loadDreamsDb() {
  if (dreamsDbLoaded) return DREAM_SYMBOLS;
  try {
    const res = await fetch("./data/dreams.json");
    if (res.ok) {
      const json = await res.json();
      Object.assign(DREAM_SYMBOLS, json);
      dreamsDbLoaded = true;
    }
  } catch (err) {
    console.warn("Не вдалося завантажити data/dreams.json:", err);
  }
  return DREAM_SYMBOLS;
}

function findSymbolByQuery(query) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  for (const [key, item] of Object.entries(DREAM_SYMBOLS)) {
    const fullTitle = item.title.toLowerCase();
    const shortTitle = fullTitle.replace(" у сні", "").trim();
    if (
      q === fullTitle ||
      q === shortTitle ||
      (item.triggers || []).some((t) => q === t.toLowerCase())
    ) {
      return key;
    }
  }
  return null;
}

async function fetchWikiSummary(query) {
  const searchUrl = `https://uk.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*`;
  const searchRes = await fetch(searchUrl);
  const searchData = await searchRes.json();
  const topTitle = searchData?.query?.search?.[0]?.title;
  if (!topTitle) return null;

  const summaryRes = await fetch(
    `https://uk.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`,
  );
  if (!summaryRes.ok) return null;
  return summaryRes.json();
}

async function fetchGeminiDream(query, apiKey) {
  const user = getCurrentUser();
  const contextNote = user?.gender
    ? `Користувач: ${user.gender === "female" ? "жінка" : "чоловік"}. `
    : "";
  const prompt = `${contextNote}Користувач бачив уві сні: "${query}". Дай коротке, зрозуміле та цікаве тлумачення сну українською мовою у форматі JSON без markdown: {"title": "Назва образу (2-4 слова)", "meaningShort": "3 ключові слова через кому", "emotion": "1-2 емоційні стани через кому", "text": "Основне психологічне та символічне значення (2-3 речення)", "coincidence": "Чому трапляється збіг із реальністю: (1-2 речення)", "examples": ["Приклад сюжету 1 (до 10 слів)", "Приклад сюжету 2 (до 10 слів)", "Приклад сюжету 3 (до 10 слів)"]}`;

  const models = [
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-3-flash-preview",
  ];

  let lastErr = null;
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        },
      );
      clearTimeout(timer);
      if (!res.ok) {
        lastErr = new Error(`Gemini API ${model}: ${res.status}`);
        continue;
      }
      const data = await res.json();
      const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "")
        .replace(/```json|```/g, "")
        .trim();
      return JSON.parse(raw);
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
    }
  }

  throw lastErr || new Error("Gemini API unavailable");
}

async function initMeaningPage() {
  await loadDreamsDb();

  const detailBox = document.getElementById("meaning-detail");
  const symbolCards = document.querySelectorAll(".meaning-symbols .symbol-card");
  const searchInput = document.getElementById("meaning-search-input");
  const aiBtn = document.getElementById("meaning-ai-btn");

  if (!detailBox || symbolCards.length === 0) return;

  function renderDetailCard({
    iconSrc,
    title,
    text,
    coincidence,
    meaningShort = "Підсвідомий сигнал, досвід",
    emotion = "Спостереження, емоції",
    examples = [],
  }) {
    const examplesHtml =
      examples.length > 0
        ? `<div class="analysis-examples">
             <div class="examples-head">
               <h4>Приклади у снах</h4>
               <span>Натисни для розбору</span>
             </div>
             <div class="examples-list">
               ${examples
                 .map(
                   (ex) => `
                 <button type="button" class="example-item" data-example="${ex.replace(/"/g, "&quot;")}">
                   <img src="${iconSrc}" alt="" />
                   <span>${ex}</span>
                 </button>
               `,
                 )
                 .join("")}
             </div>
           </div>`
        : "";

    detailBox.innerHTML = `
      <div class="meaning-analysis-grid ${examples.length === 0 ? "meaning-analysis-grid--single" : ""}">
        <div class="analysis-main">
          <div class="detail-header">
            <div class="detail-badge">
              <img src="${iconSrc}" alt="${title}" style="width: 24px; height: 24px; object-fit: contain;" />
            </div>
            <h3>${title}</h3>
          </div>
          <p class="detail-text">${text}</p>
          <div class="analysis-tags">
            <div class="analysis-tag">
              <span class="tag-label">Основне значення</span>
              <strong>${meaningShort}</strong>
            </div>
            <div class="analysis-tag">
              <span class="tag-label">Емоційний стан</span>
              <strong>${emotion}</strong>
            </div>
          </div>
          <p class="detail-coincidence">${coincidence}</p>
        </div>
        ${examplesHtml}
      </div>
    `;

    detailBox.querySelectorAll(".example-item[data-example]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const scenario = btn.dataset.example;
        if (searchInput) searchInput.value = scenario;
        runCustomInterpretation(scenario, true);
      });
    });
  }

  function renderSymbol(key) {
    const data = DREAM_SYMBOLS[key];
    if (!data) return;

    symbolCards.forEach((card) => {
      card.classList.toggle("active", card.dataset.symbol === key);
    });

    const prev = getDataItem("recent_symbols", []);
    const updated = [key, ...prev.filter((k) => k !== key)].slice(0, 4);
    setDataItem("recent_symbols", updated);

    renderDetailCard({
      iconSrc: data.icon || "./img/icon/meaning.svg",
      title: data.title,
      text: data.text,
      coincidence: data.coincidence,
      meaningShort: data.meaningShort || "Символічний образ, рефлексія",
      emotion: data.emotion || "Зацікавленість, роздуми",
      examples: data.examples || [
        `${data.title} у незвичному оточенні або серед знайомих.`,
        `Повторюваний сюжет, де головну роль відіграє «${data.title.replace(" у сні", "").toLowerCase()}».`,
        `Відчуття сильних емоцій одразу після пробудження.`,
      ],
    });
  }

  async function runCustomInterpretation(query, forceAi = false) {
    const clean = query.trim();
    if (!clean) return;

    if (!forceAi) {
      const matchedKey = findSymbolByQuery(clean);
      if (matchedKey) {
        renderSymbol(matchedKey);
        return;
      }
    }

    symbolCards.forEach((card) => card.classList.remove("active"));
    const apiKey =
      window.SLEEPER_GEMINI_KEY || localStorage.getItem("sleeper_gemini_key");

    if (apiKey) {
      renderDetailCard({
        iconSrc: "./img/icon/light-bulb.svg",
        title: `Аналіз сну: «${clean}»`,
        text: "Розшифровуємо символи та підсвідомі зв'язки...",
        coincidence: "Зачекай кілька секунд.",
        meaningShort: "Аналізуємо...",
        emotion: "Визначаємо...",
      });
      try {
        const aiData = await fetchGeminiDream(clean, apiKey);
        renderDetailCard({
          iconSrc: "./img/icon/light-bulb.svg",
          title: aiData.title || clean,
          text: aiData.text || "",
          coincidence: aiData.coincidence || "",
          meaningShort: aiData.meaningShort || "Персональний розбір",
          emotion: aiData.emotion || "Підсвідомий відгук",
          examples: Array.isArray(aiData.examples) ? aiData.examples : [],
        });
        return;
      } catch (err) {
        console.error("Gemini error:", err);
      }
    }

    // Фолбек на Wikipedia API, якщо ключ не підключено або не спрацював
    renderDetailCard({
      iconSrc: "./img/icon/meaning.svg",
      title: `Пошук: «${clean}»`,
      text: "Шукаємо значення образу...",
      coincidence: "Зачекай мить.",
    });
    try {
      const wiki = await fetchWikiSummary(clean);
      if (wiki?.extract) {
        renderDetailCard({
          iconSrc: "./img/icon/meaning.svg",
          title: wiki.title,
          text: wiki.extract,
          coincidence: "Джерело: відкритий REST API української Вікіпедії.",
        });
      } else {
        renderDetailCard({
          iconSrc: "./img/icon/meaning.svg",
          title: `«${clean}»`,
          text: "На жаль, за цим запитом не знайдено точного тлумачення.",
          coincidence: "Спробуй сформулювати інакше або обери символ вище.",
        });
      }
    } catch {
      renderDetailCard({
        iconSrc: "./img/icon/meaning.svg",
        title: "Помилка мережі",
        text: "Не вдалося отримати відповідь.",
        coincidence: "Перевір інтернет-з'єднання.",
      });
    }
  }

  document.querySelectorAll(".meaning-extras .extra-card").forEach((card) => {
    card.addEventListener("click", () => {
      const target = card.dataset.extra;
      if (target === "stats") {
        const btn = document.querySelector(
          '.sidebar .buttons button[data-page="./statistics.html"]',
        );
        if (btn) loadPage("./statistics.html", btn);
      } else if (target === "enigma") {
        const btn = document.querySelector(
          '.sidebar .buttons button[data-page="./enigma.html"]',
        );
        if (btn) loadPage("./enigma.html", btn);
      } else if (target === "home") {
        const btn = document.querySelector(
          '.sidebar .buttons button[data-page="home"]',
        );
        if (btn) loadPage("home", btn);
      } else if (target === "sleep-info") {
        openModal("sleep-info-modal");
      }
    });
  });

  symbolCards.forEach((card) => {
    card.addEventListener("click", () => {
      renderSymbol(card.dataset.symbol);
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const query = searchInput.value.trim().toLowerCase();
      symbolCards.forEach((card) => {
        const label = card.textContent.toLowerCase();
        card.style.display = !query || label.includes(query) ? "flex" : "none";
      });
    });

    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runCustomInterpretation(searchInput.value);
      }
    });
  }

  if (aiBtn && searchInput) {
    aiBtn.addEventListener("click", () => {
      runCustomInterpretation(searchInput.value);
    });
  }

  renderSymbol(pendingMeaningSymbol || "falling");
  pendingMeaningSymbol = null;
}

// Сьогодні уві сні я бачив... (головна -> тлумачення)
let pendingMeaningSymbol = null;
const todayDreamChips = document.querySelectorAll("#today-dream .dream-chip");
const checkDreamMeaningBtn = document.getElementById("check-dream-meaning");

todayDreamChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const wasActive = chip.classList.contains("active");
    todayDreamChips.forEach((c) => c.classList.remove("active"));
    if (!wasActive) {
      chip.classList.add("active");
    }
  });
});

applyGenderText();

if (checkDreamMeaningBtn) {
  checkDreamMeaningBtn.addEventListener("click", () => {
    const selected = Array.from(todayDreamChips)
      .filter((chip) => chip.classList.contains("active"))
      .map((chip) => chip.dataset.symbol);

    if (selected.length > 0) {
      let recent = getDataItem("recent_symbols", []);
      selected.forEach((sym) => {
        recent = [sym, ...recent.filter((k) => k !== sym)];
      });
      setDataItem("recent_symbols", recent.slice(0, 4));
      pendingMeaningSymbol = selected[selected.length - 1];
    }

    const meaningNavBtn = document.querySelector(
      '.sidebar .buttons button[data-page="./meaning.html"]',
    );
    if (meaningNavBtn) {
      loadPage("./meaning.html", meaningNavBtn);
    }
  });
}

// Збереження сну за обрану дату ("Я спав...")
const todaySleepForm = document.getElementById("today-sleep-form");
const todaySleepDate = document.getElementById("today-sleep-date");
const todaySleepInput = document.getElementById("today-sleep-hours");
const todaySleepStatus = document.getElementById("today-sleep-status");
const datePicker = document.getElementById("date-picker");
const datePickerTrigger = document.getElementById("date-picker-trigger");
const datePickerLabel = document.getElementById("date-picker-label");
const datePopover = document.getElementById("date-popover");

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateDisplay(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
}

function getSleepLogs() {
  return getDataItem("sleep_logs", []);
}

function renderTodaySleep() {
  if (!todaySleepInput || !todaySleepStatus) return;
  const selectedDate = todaySleepDate?.value || getTodayKey();
  if (datePickerLabel) {
    datePickerLabel.textContent = formatDateDisplay(selectedDate);
  }
  const entry = getSleepLogs().find((item) => item.date === selectedDate);
  if (entry) {
    todaySleepInput.value = entry.hours;
    todaySleepStatus.textContent = `Записано: ${entry.hours} год.`;
  } else {
    todaySleepInput.value = "";
    todaySleepStatus.textContent = "";
  }
}

if (todaySleepForm) {
  const today = getTodayKey();
  let viewDate = new Date();

  if (todaySleepDate) {
    todaySleepDate.value = today;
  }

  function renderDatePopover() {
    if (!datePopover) return;
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const monthName = viewDate.toLocaleString("uk-UA", {
      month: "long",
      year: "numeric",
    });

    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Пн = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const selected = todaySleepDate?.value || today;

    let daysHtml = "";
    for (let i = 0; i < startOffset; i++) {
      daysHtml += `<span></span>`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isFuture = iso > today;
      const isSelected = iso === selected;
      const isToday = iso === today;
      daysHtml += `<button type="button" class="dp-day ${isSelected ? "selected" : ""} ${isToday ? "today" : ""}" data-date="${iso}" ${isFuture ? "disabled" : ""}>${d}</button>`;
    }

    datePopover.innerHTML = `
      <div class="dp-header">
        <button type="button" data-dp-nav="-1">‹</button>
        <span>${monthName}</span>
        <button type="button" data-dp-nav="1">›</button>
      </div>
      <div class="dp-weekdays">
        <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Нд</span>
      </div>
      <div class="dp-days">${daysHtml}</div>
    `;

    datePopover.querySelectorAll("[data-dp-nav]").forEach((navBtn) => {
      navBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        viewDate.setMonth(viewDate.getMonth() + Number(navBtn.dataset.dpNav));
        renderDatePopover();
      });
    });

    datePopover.querySelectorAll(".dp-day[data-date]").forEach((dayBtn) => {
      dayBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (todaySleepDate) todaySleepDate.value = dayBtn.dataset.date;
        datePopover.hidden = true;
        renderTodaySleep();
      });
    });
  }

  if (datePickerTrigger && datePopover) {
    datePickerTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = datePopover.hidden;
      datePopover.hidden = !willOpen;
      if (willOpen) renderDatePopover();
    });

    document.addEventListener("click", (e) => {
      if (datePicker && !datePicker.contains(e.target)) {
        datePopover.hidden = true;
      }
    });
  }

  renderTodaySleep();

  todaySleepForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = (todaySleepInput?.value || "").replace(",", ".").trim();
    const hours = Number(raw);
    if (!raw || Number.isNaN(hours) || hours < 0 || hours > 24) {
      if (todaySleepStatus) {
        todaySleepStatus.textContent = "Вкажіть число від 0 до 24";
      }
      return;
    }

    const selectedDate = todaySleepDate?.value || getTodayKey();
    const logs = getSleepLogs().filter((item) => item.date !== selectedDate);
    logs.push({ date: selectedDate, hours });
    setDataItem("sleep_logs", logs);

    if (todaySleepStatus) {
      todaySleepStatus.textContent = `Збережено: ${hours} год.`;
    }
  });
}

const goToStatsBtn = document.getElementById("go-to-stats");
if (goToStatsBtn) {
  goToStatsBtn.addEventListener("click", () => {
    const statsNavBtn = document.querySelector(
      '.sidebar .buttons button[data-page="./statistics.html"]',
    );
    if (statsNavBtn) {
      loadPage("./statistics.html", statsNavBtn);
    }
  });
}

// Сторінка Статистика (statistics.html)
function initStatisticsPage() {
  const ringFill = document.getElementById("stats-ring-fill");
  const qualityPercentEl = document.getElementById("stats-quality-percent");
  const qualityTitleEl = document.getElementById("stats-quality-title");
  const qualityDescEl = document.getElementById("stats-quality-desc");
  const avgSleepEl = document.getElementById("stats-avg-sleep");
  const barsContainer = document.getElementById("stats-sleep-bars");
  const logsCountEl = document.getElementById("stats-logs-count");
  const todaySummaryEl = document.getElementById("stats-today-summary");
  const symbolsListEl = document.getElementById("stats-symbols-list");
  const periodBtns = document.querySelectorAll("#stats-periods .period-btn");

  // 1. Якість сну з останнього тесту
  const lastTest = getDataItem("last_test", null);

  if (lastTest && ringFill && qualityPercentEl) {
    const circumference = 301.59;
    const offset = circumference * (1 - lastTest.percent / 100);
    ringFill.style.strokeDashoffset = `${offset}`;
    qualityPercentEl.textContent = `${lastTest.percent}%`;
    if (qualityTitleEl) qualityTitleEl.textContent = lastTest.title;
    if (qualityDescEl) {
      qualityDescEl.textContent = `Останній тест: ${lastTest.score} з ${lastTest.maxScore} балів.`;
    }
  }

  // 2. Графік сну та агрегація за обраний період (7d, 30d, 3m, 1y)
  const logs = getSleepLogs();
  const logsMap = Object.fromEntries(logs.map((l) => [l.date, l.hours]));
  const dayNames = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const monthNames = [
    "Січ",
    "Лют",
    "Бер",
    "Кві",
    "Тра",
    "Чер",
    "Лип",
    "Сер",
    "Вер",
    "Жов",
    "Лис",
    "Гру",
  ];
  const logsChartEl = document.getElementById("stats-logs-chart");
  const qualityChartEl = document.getElementById("stats-quality-chart");

  function toIso(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function buildSeries(period) {
    const now = new Date();
    const todayIso = toIso(now);

    if (period === "7d") {
      const series = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = toIso(d);
        series.push({
          label: dayNames[d.getDay()],
          hours: logsMap[key] ?? 0,
          isToday: i === 0,
        });
      }
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - 6);
      const filtered = logs.filter((l) => l.date >= toIso(cutoff) && l.date <= todayIso);
      return { series, filtered };
    }

    if (period === "30d") {
      // 5 інтервалів по 6 днів
      const series = [];
      for (let b = 4; b >= 0; b--) {
        let sum = 0;
        let cnt = 0;
        let endLabel = "";
        for (let offset = b * 6 + 5; offset >= b * 6; offset--) {
          const d = new Date(now);
          d.setDate(d.getDate() - offset);
          const key = toIso(d);
          if (offset === b * 6) {
            endLabel = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
          }
          if (logsMap[key] !== undefined) {
            sum += logsMap[key];
            cnt++;
          }
        }
        series.push({
          label: endLabel,
          hours: cnt > 0 ? Number((sum / cnt).toFixed(1)) : 0,
          isToday: b === 0,
        });
      }
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - 29);
      const filtered = logs.filter((l) => l.date >= toIso(cutoff) && l.date <= todayIso);
      return { series, filtered };
    }

    const monthsCount = period === "3m" ? 3 : 12;
    const series = [];
    for (let m = monthsCount - 1; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const monthLogs = logs.filter((l) => l.date.startsWith(ym));
      const avg =
        monthLogs.length > 0
          ? Number(
              (
                monthLogs.reduce((s, item) => s + item.hours, 0) /
                monthLogs.length
              ).toFixed(1),
            )
          : 0;
      series.push({
        label: monthNames[d.getMonth()],
        hours: avg,
        isToday: m === 0,
      });
    }
    const cutoff = new Date(now.getFullYear(), now.getMonth() - (monthsCount - 1), 1);
    const filtered = logs.filter((l) => l.date >= toIso(cutoff) && l.date <= todayIso);
    return { series, filtered };
  }

  function renderPeriod(period) {
    const { series, filtered } = buildSeries(period);

    if (barsContainer) {
      const maxHours = Math.max(10, ...series.map((d) => d.hours));
      barsContainer.innerHTML = series
        .map((item) => {
          const heightPct =
            item.hours > 0 ? Math.max(12, (item.hours / maxHours) * 100) : 8;
          return `
            <div class="sleep-bar-item">
              <span class="bar-value">${item.hours > 0 ? item.hours : "—"}</span>
              <div class="bar-fill ${item.isToday ? "today" : ""}" style="height: ${heightPct}%"></div>
              <span class="bar-day">${item.label}</span>
            </div>
          `;
        })
        .join("");
    }

    if (avgSleepEl) {
      if (filtered.length > 0) {
        const avg =
          filtered.reduce((sum, item) => sum + item.hours, 0) / filtered.length;
        const h = Math.floor(avg);
        const m = Math.round((avg - h) * 60);
        avgSleepEl.textContent = `${h}г ${m}хв`;
      } else {
        avgSleepEl.textContent = "—";
      }
    }

    if (logsCountEl) logsCountEl.textContent = String(filtered.length);

    if (todaySummaryEl) {
      const todayHours = logsMap[getTodayKey()];
      todaySummaryEl.textContent =
        todayHours !== undefined
          ? `Сьогодні: ${todayHours} год.`
          : "Немає запису за сьогодні";
    }

    if (qualityChartEl && series.length >= 2) {
      qualityChartEl.innerHTML = `
        ${buildSmoothAreaSvg(series, "qualityAreaGrad", "qualityGlow", 54)}
        <div class="quality-days">
          ${series.map((d) => `<span>${d.label}</span>`).join("")}
        </div>
      `;
    }

    if (logsChartEl && series.length >= 2) {
      logsChartEl.innerHTML = buildSmoothAreaSvg(
        series,
        "logsAreaGrad",
        "logsGlow",
        68,
      );
    }
  }

  periodBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      periodBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderPeriod(btn.dataset.period);
    });
  });

  renderPeriod("7d");

  // 3. Останні символи снів
  if (symbolsListEl) {
    const recentKeys = getDataItem("recent_symbols", []);

    const valid = recentKeys.filter((k) => DREAM_SYMBOLS[k]).slice(0, 3);
    if (valid.length > 0) {
      symbolsListEl.innerHTML = valid
        .map(
          (k) => `
          <div class="stats-symbol-item">
            <div class="stats-symbol-circle">
              <img src="${DREAM_SYMBOLS[k].icon}" alt="${DREAM_SYMBOLS[k].title}" />
            </div>
            <span>${DREAM_SYMBOLS[k].title.replace(" у сні", "")}</span>
          </div>
        `,
        )
        .join("");
    } else {
      symbolsListEl.innerHTML = `<p class="stats-empty">Поки немає переглянутих символів у тлумаченнях.</p>`;
    }
  }

  // 4. Фази сну (REM / Deep / Light) та пульс із Health Connect
  const stagesBody = document.getElementById("stats-stages-body");
  const stagesData = getDataItem("sleep_stages", null);
  if (stagesBody && stagesData) {
    const total =
      stagesData.remMin +
      stagesData.deepMin +
      stagesData.lightMin +
      stagesData.awakeMin;
    if (total > 0) {
      const pct = (v) => Math.round((v / total) * 100);
      stagesBody.innerHTML = `
        <div class="stages-bar">
          <span class="st-deep" style="width: ${pct(stagesData.deepMin)}%"></span>
          <span class="st-rem" style="width: ${pct(stagesData.remMin)}%"></span>
          <span class="st-light" style="width: ${pct(stagesData.lightMin)}%"></span>
          <span class="st-awake" style="width: ${pct(stagesData.awakeMin)}%"></span>
        </div>
        <div class="stages-legend">
          <span>Глибокий: ${stagesData.deepMin} хв</span>
          <span>REM: ${stagesData.remMin} хв</span>
          <span>Легкий: ${stagesData.lightMin} хв</span>
          <span>Пробудження: ${stagesData.awakeMin} хв</span>
        </div>
      `;
    }
  }

  const hrBody = document.getElementById("stats-hr-body");
  const hrData = getDataItem("heart_rate", null);
  if (hrBody && hrData && hrData.avgBpm) {
    hrBody.innerHTML = `
      <div class="hr-main">
        <strong>${hrData.avgBpm}</strong>
        <span>bpm (середній)</span>
      </div>
      <p class="hr-range">Мін: ${hrData.minBpm} bpm · Макс: ${hrData.maxBpm} bpm</p>
    `;
  }

  const statsSyncBtn = document.getElementById("stats-sync-hc");
  const statsOpenHcBtn = document.getElementById("stats-open-hc");
  const statsSyncStatus = document.getElementById("stats-sync-status");
  if (statsSyncBtn && !statsSyncBtn.dataset.bound) {
    statsSyncBtn.dataset.bound = "1";
    statsSyncBtn.addEventListener("click", async () => {
      statsSyncBtn.disabled = true;
      const msg = await syncHealthConnect(false);
      statsSyncBtn.disabled = false;
      if (statsSyncStatus && msg) {
        statsSyncStatus.hidden = false;
        statsSyncStatus.textContent = msg;
      }
    });
  }
  if (statsOpenHcBtn && !statsOpenHcBtn.dataset.bound) {
    statsOpenHcBtn.dataset.bound = "1";
    statsOpenHcBtn.addEventListener("click", async () => {
      const msg = await openHealthConnectApp();
      if (statsSyncStatus && msg) {
        statsSyncStatus.hidden = false;
        statsSyncStatus.textContent = msg;
      }
    });
  }
}

// Адаптер Google Health Connect (Capacitor Android + безпечний веб-фолбек)
function isNativeHealthAvailable() {
  return Boolean(
    window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.Health,
  );
}

async function openHealthConnectApp() {
  if (!isNativeHealthAvailable()) {
    return "Health Connect / Google Fit можна відкрити в Android-додатку на телефоні.";
  }
  const Health = window.Capacitor.Plugins.Health;
  try {
    await Health.openHealthConnectSettings();
    return "Відкрито налаштування Health Connect (перевірте доступи для Google Fit / Mi Fitness та Sleeper).";
  } catch (err) {
    console.error("openHealthConnectSettings error:", err);
    return "Не вдалося відкрити Health Connect. Перевірте, чи встановлено сервіс на телефоні.";
  }
}

async function syncHealthConnect(silent = false) {
  if (!isNativeHealthAvailable()) {
    return silent
      ? ""
      : "Синхронізація з Mi Fitness працює в Android-додатку (Health Connect).";
  }

  const Health = window.Capacitor.Plugins.Health;
  try {
    const avail = await Health.isAvailable();
    if (!avail?.available) {
      return "Health Connect недоступний на цьому пристрої.";
    }

    const auth = await Health.requestAuthorization({
      read: ["sleep", "heartRate"],
    });
    const canReadSleep = auth?.readAuthorized?.includes("sleep");
    const canReadHr = auth?.readAuthorized?.includes("heartRate");

    if (!canReadSleep) {
      if (!silent) {
        await Health.openHealthConnectSettings?.().catch(() => {});
        return "Немає дозволу на читання сну — увімкніть його для Sleeper у Health Connect.";
      }
      return "";
    }

    const now = new Date();
    const start30d = new Date(now);
    start30d.setDate(start30d.getDate() - 29);

    const sleepRes = await Health.readSamples({
      dataType: "sleep",
      startDate: start30d.toISOString(),
      endDate: now.toISOString(),
      limit: 300,
      ascending: true,
    });

    const sleepSamples = sleepRes?.samples || [];
    const byDateMinutes = {};
    let remMin = 0;
    let deepMin = 0;
    let lightMin = 0;
    let awakeMin = 0;

    sleepSamples.forEach((s) => {
      const end = new Date(s.endDate);
      const dateKey = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;

      if (Array.isArray(s.stages) && s.stages.length > 0) {
        s.stages.forEach((st) => {
          const mins =
            st.durationMinutes ||
            Math.max(
              0,
              (new Date(st.endDate) - new Date(st.startDate)) / 60000,
            );
          if (st.stage === "rem") remMin += mins;
          else if (st.stage === "deep") deepMin += mins;
          else if (st.stage === "light") lightMin += mins;
          else if (st.stage === "awake") awakeMin += mins;

          if (st.stage !== "awake") {
            byDateMinutes[dateKey] = (byDateMinutes[dateKey] || 0) + mins;
          }
        });
      } else if (s.sleepState !== "awake") {
        const fallbackMins =
          s.value ||
          Math.max(0, (new Date(s.endDate) - new Date(s.startDate)) / 60000);
        byDateMinutes[dateKey] = (byDateMinutes[dateKey] || 0) + fallbackMins;
      }
    });

    const existing = getSleepLogs();
    const mergedMap = Object.fromEntries(existing.map((l) => [l.date, l.hours]));
    for (const [date, mins] of Object.entries(byDateMinutes)) {
      if (mins > 0) {
        mergedMap[date] = Number((mins / 60).toFixed(1));
      }
    }
    const mergedLogs = Object.entries(mergedMap).map(([date, hours]) => ({
      date,
      hours,
    }));
    setDataItem("sleep_logs", mergedLogs);

    if (remMin + deepMin + lightMin + awakeMin > 0) {
      setDataItem("sleep_stages", {
        remMin: Math.round(remMin),
        deepMin: Math.round(deepMin),
        lightMin: Math.round(lightMin),
        awakeMin: Math.round(awakeMin),
      });
    }

    let hrValues = [];
    if (canReadHr) {
      const start7d = new Date(now);
      start7d.setDate(start7d.getDate() - 6);
      const hrRes = await Health.readSamples({
        dataType: "heartRate",
        startDate: start7d.toISOString(),
        endDate: now.toISOString(),
        limit: 500,
        ascending: true,
      });

      hrValues = (hrRes?.samples || [])
        .map((s) => Math.round(s.value))
        .filter((v) => v > 30 && v < 220);
    }

    if (hrValues.length > 0) {
      const avgBpm = Math.round(
        hrValues.reduce((a, b) => a + b, 0) / hrValues.length,
      );
      setDataItem("heart_rate", {
        avgBpm,
        minBpm: Math.min(...hrValues),
        maxBpm: Math.max(...hrValues),
      });
    }

    renderTodaySleep();
    if (currentPage === "./statistics.html") initStatisticsPage();
    if (!profileView?.hidden) renderAuthOrProfile();

    const syncedDays = Object.keys(byDateMinutes).length;
    if (syncedDays === 0) {
      return hrValues.length > 0
        ? `Пульс оновлено, але записів сну в Health Connect поки немає — перевірте дозвіл на запис у Mi Fitness.`
        : "У Health Connect немає записів сну за 30 днів. Увімкніть запис у Mi Fitness: Профіль → Сторонні дані → Health Connect.";
    }
    return `Синхронізовано: ${syncedDays} дн. сну`;
  } catch (err) {
    console.error("Health Connect sync error:", err);
    return "Не вдалося синхронізувати Health Connect.";
  }
}

if (isNativeHealthAvailable()) {
  syncHealthConnect(true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      syncHealthConnect(true);
    }
  });
}

initCloudSync();

// Шифратор снів (Завдання 2 — робота з рядками)
const DEFAULT_DREAM_TEXT =
  "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Deserunt ea earum incidunt minima nihil. Blanditiis consectetur cumque debitis delectus dolor dolorem dolorum, eos laboriosam, modi nemo, quasi quos sint voluptatibus!";

function ucFirst(txt) {
  let newTxt = txt ? txt[0].toUpperCase() + txt.slice(1) : "";
  return newTxt;
}

function logTask2Console(text) {
  const secretCode =
    (text[12] || "") + (text[6] || "") + (text[18] || "") + (text[25] || "");
  const lowerText = text.toLowerCase();
  const positions = [];
  let pos = text.indexOf("in");
  while (pos !== -1) {
    positions.push(pos);
    pos = text.indexOf("in", pos + 1);
  }
  const wordsArray = text.split(" ");
  const reversedText = text.split("").reverse().join("");

  console.log("1) Ключ з індексів [12, 6, 18, 25]:", secretCode);
  console.log("2) Нижній регістр:", lowerText);
  console.log('3) Позиції "in":', positions);
  console.log("4) Масив слів:", wordsArray);
  console.log("5) Інвертований рядок:", reversedText);
  console.log('6) ucFirst("some text"):', ucFirst("some text"));
}

function initEnigmaWidget(widget) {
  if (!widget) return;
  const textarea = widget.querySelector(".enigma-textarea");
  const resultBox = widget.querySelector("[data-enigma-result]");
  const buttons = widget.querySelectorAll(".analyzer-controls button");
  const resetBtn = widget.querySelector("[data-enigma-reset]");
  const copyBtn = widget.querySelector("[data-enigma-copy]");

  if (!textarea || !resultBox) return;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.toggle("active", b === btn));
      const text = textarea.value;
      const action = btn.dataset.action;

      if (action === "indexes") {
        const secretCode =
          (text[12] || "") +
          (text[6] || "") +
          (text[18] || "") +
          (text[25] || "");
        const msg = `Ключ з індексів [12, 6, 18, 25]: "${secretCode}"`;
        resultBox.textContent = msg;
        console.log("1) Шифр з індексів:", secretCode);
      } else if (action === "lower") {
        const lowerText = text.toLowerCase();
        resultBox.textContent = lowerText;
        console.log("2) Нижній регістр:", lowerText);
      } else if (action === "search") {
        const positions = [];
        let pos = text.indexOf("in");
        while (pos !== -1) {
          positions.push(pos);
          pos = text.indexOf("in", pos + 1);
        }
        const msg =
          positions.length > 0
            ? `Позиції "in" у тексті: ${positions.join(", ")}`
            : 'Послідовність "in" не знайдено';
        resultBox.textContent = msg;
        console.log('3) Позиції "in":', positions);
      } else if (action === "split") {
        const wordsArray = text.trim() ? text.trim().split(" ") : [];
        const msg = `Масив слів (${wordsArray.length} шт.): [${wordsArray.join(" | ")}]`;
        resultBox.textContent = msg;
        console.log("4) Масив слів:", wordsArray);
      } else if (action === "reverse") {
        const reversedText = text.split("").reverse().join("");
        resultBox.textContent = reversedText;
        console.log("5) Дзеркальний текст:", reversedText);
      } else if (action === "ucfirst") {
        const res = ucFirst(text.trim() || "some text");
        resultBox.textContent = `ucFirst → "${res}"`;
        console.log("6) З великої літери:", res);
      }
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      textarea.value = DEFAULT_DREAM_TEXT;
      buttons.forEach((b) => b.classList.remove("active"));
      resultBox.textContent =
        "Натисніть на будь-який фільтр вище (результати також дублюються в консоль).";
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(resultBox.textContent);
      copyBtn.textContent = "Скопійовано!";
      setTimeout(() => {
        copyBtn.textContent = "Скопіювати";
      }, 1500);
    });
  }
}

function initEnigmaPage() {
  const pageWidget = document.querySelector(".home.enigma [data-enigma-widget]");
  initEnigmaWidget(pageWidget);
}

logTask2Console(DEFAULT_DREAM_TEXT);
initEnigmaWidget(document.querySelector(".enigma-card--home"));

const openEnigmaPageBtn = document.getElementById("open-enigma-page");
if (openEnigmaPageBtn) {
  openEnigmaPageBtn.addEventListener("click", () => {
    const enigmaNavBtn = document.querySelector(
      '.sidebar .buttons button[data-page="./enigma.html"]',
    );
    if (enigmaNavBtn) {
      loadPage("./enigma.html", enigmaNavBtn);
    }
  });
}

// Розумний пошук на головній із тригерами
const SEARCH_INDEX = [
  {
    title: "Падіння у сні",
    meta: "Тлумачення символу",
    triggers: ["падіння", "падати", "впав", "впала", "прірва", "висота", "обрив", "falling"],
    action: () => openSymbolInMeaning("falling"),
  },
  {
    title: "Політ у сні",
    meta: "Тлумачення символу",
    triggers: ["політ", "летіти", "літати", "крила", "небо", "ширяти", "високо", "wing", "flying"],
    action: () => openSymbolInMeaning("wing"),
  },
  {
    title: "Дім у сні",
    meta: "Тлумачення символу",
    triggers: ["дім", "будинок", "квартира", "кімната", "житло", "стіни", "дах", "house", "home"],
    action: () => openSymbolInMeaning("house"),
  },
  {
    title: "Ключ у сні",
    meta: "Тлумачення символу",
    triggers: ["ключ", "замок", "двері", "відкрити", "секрет", "таємниця", "код", "key"],
    action: () => openSymbolInMeaning("key"),
  },
  {
    title: "Кохання у сні",
    meta: "Тлумачення символу",
    triggers: ["кохання", "любов", "серце", "почуття", "романтика", "побачення", "обійми", "love"],
    action: () => openSymbolInMeaning("love"),
  },
  {
    title: "Змія у сні",
    meta: "Тлумачення символу",
    triggers: ["змія", "гадюка", "укус", "плазун", "небезпека", "snake"],
    action: () => openSymbolInMeaning("snake"),
  },
  {
    title: "Павук у сні",
    meta: "Тлумачення символу",
    triggers: ["павук", "павутина", "комаха", "сітка", "пастка", "spider"],
    action: () => openSymbolInMeaning("spider"),
  },
  {
    title: "Зуби у сні",
    meta: "Тлумачення символу",
    triggers: ["зуби", "зуб", "випав зуб", "стоматолог", "щелепа", "усмішка", "teeth"],
    action: () => openSymbolInMeaning("teeth"),
  },
  {
    title: "Потяг у сні",
    meta: "Тлумачення символу",
    triggers: ["потяг", "поїзд", "вокзал", "дорога", "подорож", "рейки", "запізнитися", "train"],
    action: () => openSymbolInMeaning("train"),
  },
  {
    title: "Вода у сні",
    meta: "Тлумачення символу",
    triggers: ["вода", "море", "океан", "річка", "дощ", "хвилі", "плавати", "потоп", "water"],
    action: () => openSymbolInMeaning("water"),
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
      const btn = document.querySelector('.sidebar .buttons button[data-page="./statistics.html"]');
      if (btn) loadPage("./statistics.html", btn);
    },
  },
  {
    title: "Шифратор снів",
    meta: "Розділ · Аналіз тексту",
    triggers: ["шифратор", "дешифратор", "текст", "аналіз", "інверсія", "дзеркальний", "слова", "lorem", "enigma"],
    action: () => {
      const btn = document.querySelector('.sidebar .buttons button[data-page="./enigma.html"]');
      if (btn) loadPage("./enigma.html", btn);
    },
  },
  {
    title: "Що таке сон і як він працює",
    meta: "Довідка",
    triggers: ["що таке сон", "rem", "nrem", "фаза", "цикл", "мелатонін", "мозок", "біологія"],
    action: () => openModal("sleep-info-modal"),
  },
  {
    title: "Профіль та акаунт",
    meta: "Налаштування",
    triggers: ["профіль", "акаунт", "увійти", "реєстрація", "стать", "ім'я", "логін"],
    action: () => openModal("auth-modal"),
  },
];

function openSymbolInMeaning(symbolKey) {
  let recent = getDataItem("recent_symbols", []);
  recent = [symbolKey, ...recent.filter((k) => k !== symbolKey)].slice(0, 4);
  setDataItem("recent_symbols", recent);
  pendingMeaningSymbol = symbolKey;

  const meaningNavBtn = document.querySelector(
    '.sidebar .buttons button[data-page="./meaning.html"]',
  );
  if (meaningNavBtn) {
    loadPage("./meaning.html", meaningNavBtn);
  }
}

const homeSearchBox = document.getElementById("home-search");
const homeSearchInput = document.getElementById("home-search-input");
const homeSearchResults = document.getElementById("home-search-results");

if (homeSearchInput && homeSearchResults) {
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
