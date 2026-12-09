import { appState } from "./state.js";

export const guestData = {
  last_test: null,
  recent_symbols: [],
  sleep_logs: [],
  sleep_stages: null,
  heart_rate: null,
  dream_journal: [],
};

export function getUsers() {
  try {
    return JSON.parse(localStorage.getItem("sleeper_users") || "[]");
  } catch {
    return [];
  }
}

export function saveUsers(users) {
  localStorage.setItem("sleeper_users", JSON.stringify(users));
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("sleeper_current_user") || "null");
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  if (user) {
    localStorage.setItem("sleeper_current_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("sleeper_current_user");
  }
}

export function getDataItem(key, fallback) {
  const user = getCurrentUser();
  if (!user) {
    return fallback;
  }
  try {
    const raw = localStorage.getItem(`sleeper_${user.email}_${key}`);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function setDataItem(key, value) {
  const user = getCurrentUser();
  if (!user) {
    return false;
  }
  localStorage.setItem(`sleeper_${user.email}_${key}`, JSON.stringify(value));
  scheduleCloudPush();
  return true;
}

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateDisplay(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
}

export function getSleepLogs() {
  return getDataItem("sleep_logs", []);
}

let cloudAuth = null;
let cloudDb = null;
let cloudPushTimer = null;

export function getCloudAuth() {
  return cloudAuth;
}

export function getCloudDb() {
  return cloudDb;
}

export function isCloudEnabled() {
  return Boolean(
    typeof firebase !== "undefined" &&
      window.SLEEPER_FIREBASE_CONFIG &&
      window.SLEEPER_FIREBASE_CONFIG.apiKey,
  );
}

export function initCloudSync() {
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

export function scheduleCloudPush() {
  if (!cloudDb) return;
  const user = getCurrentUser();
  if (!user || !user.uid) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => {
    pushUserToCloud();
  }, 400);
}

export async function pushUserToCloud() {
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
            dream_journal: getDataItem("dream_journal", []),
          },
          updatedAt: Date.now(),
        },
        { merge: true },
      );
    appState.cloudSyncNote = "Хмара: синхронізовано";
  } catch (err) {
    console.error("Cloud push error:", err);
    appState.cloudSyncNote = `Помилка хмари: ${err?.code || err?.message || "немає доступу"}`;
  }
}

export async function pullUserFromCloud(uid, emailFallback) {
  if (!cloudDb || !uid) return;
  try {
    const doc = await cloudDb.collection("users").doc(uid).get();
    if (!doc.exists) {
      await pushUserToCloud();
      return;
    }
    const remote = doc.data();
    appState.cloudSyncNote = "Хмара: синхронізовано";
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
      ["dream_journal", []],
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

    appState.applyGenderText?.();
    appState.renderTodaySleep?.();
    appState.syncTestAccess?.();
    if (appState.currentPage === "./pages/statistics.html") {
      appState.initStatisticsPage?.();
    }
    const profileView = document.getElementById("profile-view");
    if (profileView && !profileView.hidden) {
      appState.renderAuthOrProfile?.();
    }
  } catch (err) {
    console.error("Cloud pull error:", err);
    appState.cloudSyncNote = `Помилка хмари: ${err?.code || err?.message || "немає доступу"}`;
  }
}
