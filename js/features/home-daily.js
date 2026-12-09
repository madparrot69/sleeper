import { appState } from "../core/state.js";
import {
  formatDateDisplay,
  getCurrentUser,
  getDataItem,
  getSleepLogs,
  getTodayKey,
  setDataItem,
} from "../core/storage.js";

export function applyGenderText() {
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

export function renderTodaySleep() {
  const todaySleepDate = document.getElementById("today-sleep-date");
  const todaySleepInput = document.getElementById("today-sleep-hours");
  const todaySleepStatus = document.getElementById("today-sleep-status");
  const datePickerLabel = document.getElementById("date-picker-label");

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

export function initHomeDaily() {
  appState.applyGenderText = applyGenderText;
  appState.renderTodaySleep = renderTodaySleep;

  const paragraphs = document.querySelectorAll(".dreams-info p");
  if (paragraphs.length >= 3) {
    paragraphs[0].style.color = "#ffd580";
    paragraphs[0].style.backgroundColor = "rgba(255, 193, 7, 0.12)";
    paragraphs[0].style.border = "1px solid rgba(255, 193, 7, 0.25)";
    paragraphs[0].style.borderRadius = "14px";
    paragraphs[0].style.fontSize = "16px";
    paragraphs[0].style.padding = "10px 14px";
    paragraphs[0].style.textAlign = "center";
    paragraphs[0].style.margin = "0";
    paragraphs[0].style.lineHeight = "1.45";

    paragraphs[1].style.color = "#a5d8ff";
    paragraphs[1].style.backgroundColor = "rgba(56, 189, 248, 0.12)";
    paragraphs[1].style.border = "1px solid rgba(56, 189, 248, 0.25)";
    paragraphs[1].style.borderRadius = "14px";
    paragraphs[1].style.fontSize = "14px";
    paragraphs[1].style.padding = "10px 14px";
    paragraphs[1].style.textAlign = "right";
    paragraphs[1].style.margin = "0";
    paragraphs[1].style.lineHeight = "1.45";

    paragraphs[2].style.color = "#ffa8a8";
    paragraphs[2].style.backgroundColor = "rgba(248, 113, 113, 0.12)";
    paragraphs[2].style.border = "1px solid rgba(248, 113, 113, 0.25)";
    paragraphs[2].style.borderRadius = "14px";
    paragraphs[2].style.fontSize = "12px";
    paragraphs[2].style.padding = "10px 14px";
    paragraphs[2].style.textAlign = "left";
    paragraphs[2].style.margin = "0";
    paragraphs[2].style.lineHeight = "1.45";
  }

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
        appState.pendingMeaningSymbol = selected[selected.length - 1];
      }

      const meaningNavBtn = document.querySelector(
        '.sidebar .buttons button[data-page="./pages/meaning.html"]',
      );
      if (meaningNavBtn) {
        appState.loadPage?.("./pages/meaning.html", meaningNavBtn);
      }
    });
  }

  const todaySleepForm = document.getElementById("today-sleep-form");
  const todaySleepDate = document.getElementById("today-sleep-date");
  const todaySleepInput = document.getElementById("today-sleep-hours");
  const todaySleepStatus = document.getElementById("today-sleep-status");
  const datePicker = document.getElementById("date-picker");
  const datePickerTrigger = document.getElementById("date-picker-trigger");
  const datePopover = document.getElementById("date-popover");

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
      const startOffset = (firstDay.getDay() + 6) % 7;
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const selected = todaySleepDate?.value || today;

      let rowsHtml = "";
      let cells = [];
      for (let i = 0; i < startOffset; i++) {
        cells.push(`<td></td>`);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const isFuture = iso > today;
        const isSelected = iso === selected;
        const isToday = iso === today;
        cells.push(
          `<td><button type="button" class="dp-day ${isSelected ? "active-day" : ""} ${isToday ? "today" : ""}" data-date="${iso}" ${isFuture ? "disabled" : ""}>${d}</button></td>`,
        );

        if (cells.length === 7) {
          rowsHtml += `<tr>${cells.join("")}</tr>`;
          cells = [];
        }
      }

      if (cells.length > 0) {
        while (cells.length < 7) {
          cells.push(`<td></td>`);
        }
        rowsHtml += `<tr>${cells.join("")}</tr>`;
      }

      datePopover.innerHTML = `
        <div class="dp-header">
          <button type="button" data-dp-nav="-1">‹</button>
          <span>${monthName}</span>
          <button type="button" data-dp-nav="1">›</button>
        </div>
        <table class="dp-table">
          <thead>
            <tr>
              <th>Пн</th><th>Вт</th><th>Ср</th><th>Чт</th><th>Пт</th><th>Сб</th><th>Нд</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      `;

      const tbody = datePopover.querySelector(".dp-table tbody");
      if (tbody) {
        const rows = tbody.rows;
        for (let i = 0; i < rows.length; i++) {
          const rowCells = rows[i].cells;
          for (let j = 0; j < rowCells.length; j++) {
            if ((i + j) % 2 === 0) {
              rowCells[j].classList.add("selected");
            }
          }
        }
      }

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
      if (!getCurrentUser()) {
        if (todaySleepStatus) {
          todaySleepStatus.textContent = "Увійдіть в акаунт, щоб зберігати сон";
        }
        appState.openModal?.("auth-modal");
        return;
      }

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
        '.sidebar .buttons button[data-page="./pages/statistics.html"]',
      );
      if (statsNavBtn) {
        appState.loadPage?.("./pages/statistics.html", statsNavBtn);
      }
    });
  }
}
