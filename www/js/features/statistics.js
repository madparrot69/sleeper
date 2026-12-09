import { buildSmoothAreaSvg } from "../core/charts.js";
import { openHealthConnectApp, syncHealthConnect } from "../core/health.js";
import { appState } from "../core/state.js";
import {
  getCurrentUser,
  getDataItem,
  getSleepLogs,
  getTodayKey,
} from "../core/storage.js";
import { DREAM_SYMBOLS } from "./meaning.js";

export function initStatisticsPage() {
  const statsGate = document.getElementById("stats-auth-gate");
  const statsGrid = document.querySelector(".home.statistics .stats-grid");
  const statsActions = document.querySelector(".home.statistics .stats-actions");
  const statsSyncStatusEl = document.getElementById("stats-sync-status");
  const statsAuthBtn = document.getElementById("stats-auth-btn");

  if (statsAuthBtn && !statsAuthBtn.dataset.bound) {
    statsAuthBtn.dataset.bound = "1";
    statsAuthBtn.addEventListener("click", () => {
      appState.openModal?.("auth-modal");
    });
  }

  if (!getCurrentUser()) {
    if (statsGate) statsGate.hidden = false;
    if (statsGrid) statsGrid.hidden = true;
    if (statsActions) statsActions.hidden = true;
    if (statsSyncStatusEl) statsSyncStatusEl.hidden = true;
    return;
  }

  if (statsGate) statsGate.hidden = true;
  if (statsGrid) statsGrid.hidden = false;
  if (statsActions) statsActions.hidden = false;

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
      const filtered = logs.filter(
        (l) => l.date >= toIso(cutoff) && l.date <= todayIso,
      );
      return { series, filtered };
    }

    if (period === "30d") {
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
      const filtered = logs.filter(
        (l) => l.date >= toIso(cutoff) && l.date <= todayIso,
      );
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
    const cutoff = new Date(
      now.getFullYear(),
      now.getMonth() - (monthsCount - 1),
      1,
    );
    const filtered = logs.filter(
      (l) => l.date >= toIso(cutoff) && l.date <= todayIso,
    );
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

appState.initStatisticsPage = initStatisticsPage;
