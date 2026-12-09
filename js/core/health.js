import { appState } from "./state.js";
import { getCurrentUser, getSleepLogs, setDataItem } from "./storage.js";

export function isNativeHealthAvailable() {
  return Boolean(
    window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.Health,
  );
}

export async function openHealthConnectApp() {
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

export async function syncHealthConnect(silent = false) {
  if (!getCurrentUser()) {
    return silent
      ? ""
      : "Увійдіть в акаунт, щоб синхронізувати та зберігати дані сну.";
  }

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

    appState.renderTodaySleep?.();
    if (appState.currentPage === "./pages/statistics.html") {
      appState.initStatisticsPage?.();
    }
    const profileView = document.getElementById("profile-view");
    if (profileView && !profileView.hidden) {
      appState.renderAuthOrProfile?.();
    }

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

export function initHealthAutoSync() {
  if (!isNativeHealthAvailable()) return;
  syncHealthConnect(true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      syncHealthConnect(true);
    }
  });
}
