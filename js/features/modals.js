import { buildSmoothAreaSvg } from "../core/charts.js";
import { openHealthConnectApp, syncHealthConnect } from "../core/health.js";
import { appState } from "../core/state.js";
import {
  getCloudAuth,
  getCloudDb,
  getCurrentUser,
  getDataItem,
  getUsers,
  guestData,
  pullUserFromCloud,
  pushUserToCloud,
  saveUsers,
  scheduleCloudPush,
  setCurrentUser,
} from "../core/storage.js";
import { DREAM_SYMBOLS } from "./meaning.js";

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

export function initModals() {
  const modalTriggers = document.querySelectorAll("[data-modal]");
  const modals = document.querySelectorAll(".modal-overlay");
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

  appState.openModal = openModal;
  appState.renderAuthOrProfile = renderAuthOrProfile;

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

    let adviceText =
      "Записуй тривалість сну щодня, щоб бачити точну динаміку та отримати свій тотем.";
    if (hasAvg) {
      if (avgHours < 6.5) {
        adviceText =
          "Спробуй лягати на 30–60 хв раніше та відкласти телефон перед сном — це швидко покращить відновлення.";
      } else if (avgHours <= 8.5) {
        adviceText =
          "Твій середній час сну у чудовій нормі! Підтримуй стабільний час підйому навіть у вихідні.";
      } else {
        adviceText =
          "Ти спиш довше за середню норму — зверни увагу на регулярність підйому та денне світло вранці.";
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
              <button type="button" class="profile-edit-name-btn" id="profile-edit-name-btn" title="Змінити ім'я">✎</button>
            </div>
            <div class="profile-name-edit" id="profile-name-edit" hidden>
              <input type="text" id="profile-name-input" value="${user.name}" maxlength="24" />
              <div class="profile-name-edit__actions">
                <button type="button" id="profile-name-save">Зберегти</button>
                <button type="button" id="profile-name-cancel">Скасувати</button>
              </div>
            </div>
            <p class="profile-name-hint" id="profile-name-hint" hidden></p>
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
                    const totalMins = Math.round((((hVal % 24) + 24) % 24) * 60);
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
              <span id="profile-hc-status">${appState.cloudSyncNote || ""}</span>
            </div>
            <div class="profile-health-card__actions">
              <button type="button" class="hc-btn" id="profile-sync-hc">
                ↻ Синхронізувати зараз
              </button>
              <button type="button" class="hc-btn hc-btn--ghost" id="profile-open-hc">
                ⚙ Відкрити Health Connect / Fit
              </button>
            </div>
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

    if (nameSaveBtn && nameInput) {
      nameSaveBtn.addEventListener("click", () => {
        const newName = nameInput.value.trim();
        if (!newName) return;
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

    const syncHcBtn = profileView.querySelector("#profile-sync-hc");
    const openHcBtn = profileView.querySelector("#profile-open-hc");
    const hcStatus = profileView.querySelector("#profile-hc-status");

    if (syncHcBtn) {
      syncHcBtn.addEventListener("click", async () => {
        syncHcBtn.disabled = true;
        const msg = await syncHealthConnect(false);
        syncHcBtn.disabled = false;
        if (hcStatus) hcStatus.textContent = msg;
      });
    }

    if (openHcBtn) {
      openHcBtn.addEventListener("click", async () => {
        const msg = await openHealthConnectApp();
        if (hcStatus) hcStatus.textContent = msg;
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
        appState.applyGenderText?.();
        appState.renderJournalRecap?.();
        renderAuthOrProfile();
      });
    });

    profileView.querySelector(".profile-logout").addEventListener("click", () => {
      getCloudAuth()?.signOut().catch(() => {});
      setCurrentUser(null);
      guestData.last_test = null;
      guestData.recent_symbols = [];
      guestData.sleep_logs = [];
      guestData.sleep_stages = null;
      guestData.heart_rate = null;
      if (authForm) authForm.reset();
      if (authMessage) authMessage.hidden = true;
      appState.applyGenderText?.();
      appState.renderTodaySleep?.();
      appState.syncTestAccess?.();
      if (appState.currentPage === "./pages/statistics.html") {
        appState.initStatisticsPage?.();
      }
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

      const cloudAuth = getCloudAuth();
      const cloudDb = getCloudDb();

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
          appState.applyGenderText?.();
          appState.renderTodaySleep?.();
          appState.syncTestAccess?.();
          if (appState.currentPage === "./pages/statistics.html") {
            appState.initStatisticsPage?.();
          }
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
            showAuthMessage(
              "Невірний email або пароль.",
              true,
              authPasswordInput,
            );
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
        appState.applyGenderText?.();
        appState.renderTodaySleep?.();
        appState.syncTestAccess?.();
        if (appState.currentPage === "./pages/statistics.html") {
          appState.initStatisticsPage?.();
        }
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
      appState.applyGenderText?.();
      appState.renderTodaySleep?.();
      appState.syncTestAccess?.();
      if (appState.currentPage === "./pages/statistics.html") {
        appState.initStatisticsPage?.();
      }
      renderAuthOrProfile();
    });
  }
}
