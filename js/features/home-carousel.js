import { appState } from "../core/state.js";
import { getCurrentUser, setDataItem } from "../core/storage.js";

const MAX_SCORE = 32;

export function getCheckedValue(name) {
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
    tips.push(
      "Лягай і прокидайся в один час навіть у вихідні — це стабілізує біоритм.",
    );
  }
  if (answers.bedtime === "12" || answers.bedtime === "later") {
    tips.push("Зсунь відбій на 30–60 хв раніше, ближче до 22:00–23:00.");
  }
  if (["less", "5", "6"].includes(answers["sleep-duration"])) {
    tips.push("Намагайся спати 7–8 годин — недосип швидко накопичує втому.");
  }
  if (activityValues.includes("phone") || activityValues.includes("tv")) {
    tips.push(
      "Відклади телефон і серіали за годину до сну — синє світло гальмує мелатонін.",
    );
  }
  if (answers["wake-up"] === "often" || answers["wake-up"] === "always") {
    tips.push("Провітрюй спальню перед сном і не пий каву після 15:00.");
  }
  if (answers["after-alarm"] === "1" || answers["after-alarm"] === "2") {
    tips.push(
      "Не переставляй будильник і виходь на денне світло одразу після підйому.",
    );
  }

  if (tips.length === 0) {
    tips.push("Підтримуй поточний графік — твій організм добре відновлюється.");
    tips.push("Зберігай вечірній ритуал без екранів для глибшої REM-фази.");
  }

  return { score, percent, tips: tips.slice(0, 3) };
}

export function initHomeCarousel() {
  const carouselTrack = document.querySelector(".carousel-track");
  const slides = document.querySelectorAll(".carousel-slide");
  const nextButtons = document.querySelectorAll(".next");
  const prevButton = document.querySelector(".prev");
  const resultSlide = document.querySelector(".carousel-slide--result");
  const dotsList = document.querySelector(".carousel-dots ul");
  let currentSlide = 0;
  let isTestCompleted = false;

  if (!carouselTrack || slides.length === 0) return;

  function updatePrevButton() {
    if (!prevButton) return;
    prevButton.style.display = currentSlide === 0 ? "none" : "flex";

    const slide2Table = slides[1]?.querySelector("table");
    if (currentSlide === 1 && slide2Table) {
      prevButton.style.right = `${slide2Table.offsetWidth + 16}px`;
    } else {
      prevButton.style.right = "";
    }
  }

  function syncTestAccess() {
    const hasAccount = Boolean(getCurrentUser());
    if (dotsList?.parentElement) {
      dotsList.parentElement.style.display = hasAccount ? "" : "none";
    }
    const introBtn = slides[0]?.querySelector(".next");
    if (introBtn) {
      introBtn.textContent = hasAccount
        ? "Пройти короткий тест →"
        : "Увійти, щоб пройти тест →";
    }
    if (!hasAccount && currentSlide !== 0) {
      isTestCompleted = false;
      goToSlide(0);
    }
  }

  appState.syncTestAccess = syncTestAccess;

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
        if (!getCurrentUser() && i > 0) {
          appState.openModal?.("auth-modal");
          return;
        }
        goToSlide(i);
      });
      dotsList.appendChild(dot);
    }
  }

  function goToSlide(index) {
    currentSlide = index;
    carouselTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
    renderDots();
    updatePrevButton();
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

    const ringDeg = Math.round((percent / 100) * 360);
    resultSlide.innerHTML = `
      <div class="result-header">
        <h1>${title}</h1>
        <p class="result-desc">${description}</p>
      </div>
      <div class="result-grid">
        <div class="result-ring-col">
          <div class="result-ring" style="--ring-deg: ${ringDeg}deg;">
            <div class="result-ring__inner">
              <strong>${percent}%</strong>
              <span>${score} з ${MAX_SCORE}</span>
            </div>
          </div>
        </div>
        <div class="result-center-col">
          <img class="result-owl" src="./img/owl.png" alt="Сова" />
        </div>
        <div class="result-tips-col">
          <div class="result-tips">
            <h2>🌙 Підготовка до сну</h2>
            <ul>
              ${tips.map((tip) => `<li>${tip}</li>`).join("")}
            </ul>
          </div>
          <button type="button" class="restart">Пройти ще раз</button>
        </div>
      </div>
    `;

    resultSlide.querySelector(".restart").addEventListener("click", () => {
      isTestCompleted = false;
      goToSlide(0);
    });
  }

  nextButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!getCurrentUser()) {
        appState.openModal?.("auth-modal");
        return;
      }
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
  syncTestAccess();

  return { updatePrevButton };
}
