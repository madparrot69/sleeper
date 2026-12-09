import { appState } from "../core/state.js";
import { getCurrentUser, getDataItem, getSleepLogs, setDataItem } from "../core/storage.js";

const DEFAULT_DREAM_TEXT =
  "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Deserunt ea earum incidunt minima nihil. Blanditiis consectetur cumque debitis delectus dolor dolorem dolorum, eos laboriosam, modi nemo, quasi quos sint voluptatibus!";

const EMO_BASE = "./img/icon/mentality/emotions";

const MOOD_META = {
  happy: { label: "Радість", adj: "радісно", color: "#facc15", dark: "#b45309", icon: `${EMO_BASE}/happy.png` },
  calm: { label: "Спокій", adj: "спокійно", color: "#c9a9f2", dark: "#6d28d9", icon: `${EMO_BASE}/calm.png` },
  inlove: { label: "Закоханість", adj: "закохано", color: "#f472b6", dark: "#be185d", icon: `${EMO_BASE}/inlove.png` },
  surprised: { label: "Здивування", adj: "здивовано", color: "#38bdf8", dark: "#0284c7", icon: `${EMO_BASE}/surprised.png` },
  sleepy: { label: "Сонливість", adj: "сонно", color: "#818cf8", dark: "#4338ca", icon: `${EMO_BASE}/sleepy.png` },
  sad: { label: "Сум", adj: "сумно", color: "#3b82f6", dark: "#1d4ed8", icon: `${EMO_BASE}/sad.png` },
  depressed: { label: "Пригніченість", adj: "пригнічено", color: "#64748b", dark: "#334155", icon: `${EMO_BASE}/depressed.png` },
  angry: { label: "Злість", adj: "злісно", color: "#ef4444", dark: "#991b1b", icon: `${EMO_BASE}/angry.png` },
  disgusted: { label: "Огида", adj: "огидно", color: "#22c55e", dark: "#15803d", icon: `${EMO_BASE}/disgusted.png` },
  joy: { label: "Радість", adj: "радісно", color: "#facc15", dark: "#b45309", icon: `${EMO_BASE}/happy.png` },
  sadness: { label: "Сум", adj: "сумно", color: "#3b82f6", dark: "#1d4ed8", icon: `${EMO_BASE}/sad.png` },
  anger: { label: "Злість", adj: "злісно", color: "#ef4444", dark: "#991b1b", icon: `${EMO_BASE}/angry.png` },
  disgust: { label: "Огида", adj: "огидно", color: "#22c55e", dark: "#15803d", icon: `${EMO_BASE}/disgusted.png` },
  fear: { label: "Здивування", adj: "здивовано", color: "#a855f7", dark: "#6b21a8", icon: `${EMO_BASE}/surprised.png` },
  neutral: { label: "Спокій", adj: "спокійно", color: "#c9a9f2", dark: "#6d28d9", icon: `${EMO_BASE}/calm.png` },
};

const emotionImgCache = {};
function getEmotionImage(moodKey, onLoadCb) {
  const meta = MOOD_META[moodKey] || MOOD_META.neutral;
  if (emotionImgCache[meta.icon]) return emotionImgCache[meta.icon];
  const img = new Image();
  img.onload = () => onLoadCb?.();
  img.src = meta.icon;
  emotionImgCache[meta.icon] = img;
  return img;
}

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

export function initEnigmaWidget(widget) {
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

let jarAnimId = null;
let jarBalls = [];

function getCurrentMonthPrefix() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function pluralUkr(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

const MONTH_NAMES_NOM = [
  "Січень",
  "Лютий",
  "Березень",
  "Квітень",
  "Травень",
  "Червень",
  "Липень",
  "Серпень",
  "Вересень",
  "Жовтень",
  "Листопад",
  "Грудень",
];

function formatMonthLabel(ym) {
  if (ym === "all") return "Весь час";
  const [y, m] = ym.split("-");
  const name = MONTH_NAMES_NOM[Number(m) - 1] || ym;
  return `${name} ${y}`;
}

function normalizeMoodKey(moodKey) {
  return (
    {
      joy: "happy",
      sadness: "sad",
      anger: "angry",
      disgust: "disgusted",
      fear: "surprised",
      neutral: "calm",
    }[moodKey] ||
    (MOOD_META[moodKey] ? moodKey : "calm")
  );
}

function renderEmotionJar(entries, dropLatest = false, monthFilter = null) {
  const canvas = document.getElementById("emotion-jar-canvas");
  const countEl = document.getElementById("emotion-jar-count");
  if (!canvas) return;

  const activeFilter = monthFilter || getCurrentMonthPrefix();
  const monthEntries =
    activeFilter === "all"
      ? entries
      : entries.filter((e) => (e.createdAt || "").startsWith(activeFilter));

  if (countEl) {
    const n = monthEntries.length;
    const periodHint =
      activeFilter === "all"
        ? "за весь час"
        : activeFilter === getCurrentMonthPrefix()
          ? "цього місяця"
          : `за ${formatMonthLabel(activeFilter).toLowerCase()}`;
    countEl.textContent = `${n} ${pluralUkr(n, "марбл", "марбли", "марблів")} ${periodHint}`;
  }

  const statsEl = document.getElementById("emotion-jar-stats");
  if (statsEl) {
    const total = monthEntries.length;
    if (total === 0) {
      statsEl.innerHTML = `<p class="jar-stats-empty">Додайте запис, щоб побачити емоції у %</p>`;
    } else {
      const counts = {};
      monthEntries.forEach((e) => {
        const m = normalizeMoodKey(e.mood);
        counts[m] = (counts[m] || 0) + 1;
      });
      statsEl.innerHTML = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n], idx) => {
          const meta = MOOD_META[k] || MOOD_META.neutral;
          const pct = Math.round((n / total) * 100);
          return `
            <div class="jar-stat-row ${idx === 0 ? "is-top" : ""}" style="--mood-color: ${meta.color};">
              <img src="${meta.icon}" alt="" />
              <span class="jar-stat-name">${meta.label}</span>
              <strong class="jar-stat-pct">${pct}%</strong>
            </div>`;
        })
        .join("");
    }
  }

  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const R = monthEntries.length > 32 ? 13 : monthEntries.length > 18 ? 16 : 19;

  const targetList = monthEntries.slice(0, 45);
  targetList.forEach((e) => getEmotionImage(e.mood || "neutral"));

  if (dropLatest && jarBalls.length === targetList.length - 1 && targetList.length > 0) {
    const newest = targetList[0];
    jarBalls.push({
      x: W / 2 + (Math.random() - 0.5) * 48,
      y: 72,
      vx: (Math.random() - 0.5) * 2.8,
      vy: 1.5,
      angle: (Math.random() - 0.5) * 0.5,
      omega: (Math.random() - 0.5) * 0.16,
      r: R,
      mood: newest.mood || "neutral",
      entry: newest,
    });
  } else {
    jarBalls = targetList.map((entry, idx) => ({
      x: 48 + ((idx * 41) % (W - 96)) + (Math.random() - 0.5) * 8,
      y: 95 + Math.floor(idx / 5) * (R * 1.45) - (dropLatest && idx === 0 ? 40 : 0),
      vx: (Math.random() - 0.5) * 1.8,
      vy: 0,
      angle: (Math.random() - 0.5) * 0.45,
      omega: (Math.random() - 0.5) * 0.12,
      r: R,
      mood: entry.mood || "neutral",
      entry,
    }));
  }

  const tooltipEl = document.getElementById("emotion-jar-tooltip");
  if (tooltipEl) tooltipEl.hidden = true;

  function showBallTooltip(ball) {
    if (!tooltipEl || !ball?.entry) {
      if (tooltipEl) tooltipEl.hidden = true;
      return;
    }
    const e = ball.entry;
    const meta = MOOD_META[e.mood || "neutral"] || MOOD_META.neutral;
    const snippetRaw = (e.plainText || "").trim();
    const snippet =
      snippetRaw.length > 95 ? `${snippetRaw.slice(0, 95)}…` : snippetRaw;
    const dateStr = e.displayDate || e.createdAt?.slice(0, 10) || "";
    const extraPhoto = (e.photos || []).length > 0 ? " · 📷" : "";

    tooltipEl.innerHTML = `
      <div class="emotion-jar-tooltip__head">
        <img src="${meta.icon}" alt="" />
        <span>${meta.label} · ${dateStr}${extraPhoto}</span>
      </div>
      ${e.title ? `<strong>${e.title}</strong>` : ""}
      ${snippet ? `<p>${snippet}</p>` : ""}
    `;
    tooltipEl.hidden = false;
  }

  function findBallAtEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (ev.clientX - rect.left) * scaleX;
    const y = (ev.clientY - rect.top) * scaleY;
    for (let i = jarBalls.length - 1; i >= 0; i--) {
      const b = jarBalls[i];
      if (Math.hypot(b.x - x, b.y - y) <= b.r + 4) {
        return b;
      }
    }
    return null;
  }

  if (!canvas.dataset.tooltipBound) {
    canvas.dataset.tooltipBound = "1";
    canvas.addEventListener("mousemove", (ev) => {
      const ball = findBallAtEvent(ev);
      canvas.style.cursor = ball ? "pointer" : "default";
      showBallTooltip(ball);
    });
    canvas.addEventListener("mouseleave", () => {
      canvas.style.cursor = "default";
      const tip = document.getElementById("emotion-jar-tooltip");
      if (tip) tip.hidden = true;
    });
    canvas.addEventListener("click", (ev) => {
      const ball = findBallAtEvent(ev);
      showBallTooltip(ball);
    });
  }

  if (jarAnimId) cancelAnimationFrame(jarAnimId);
  let frames = 0;

  function getJarBounds(b) {
    const padX = b.r + 6;
    const padTop = b.r + 78;
    const padBottom = b.r + 10;
    const bottomCornerZone = H - 48;
    const topShoulderZone = padTop + 26;
    const bottomShrink = b.y > bottomCornerZone ? ((b.y - bottomCornerZone) / 36) * 14 : 0;
    const topShrink = b.y < topShoulderZone ? ((topShoulderZone - b.y) / 26) * 12 : 0;
    const shrink = Math.max(bottomShrink, topShrink);
    return {
      minX: padX + shrink,
      maxX: W - padX - shrink,
      minY: padTop,
      maxY: H - padBottom,
    };
  }

  function clampBallPosition(b) {
    const { minX, maxX, minY, maxY } = getJarBounds(b);
    if (b.x < minX) b.x = minX;
    if (b.x > maxX) b.x = maxX;
    if (b.y < minY) b.y = minY;
    if (b.y > maxY) b.y = maxY;
  }

  function step() {
    ctx.clearRect(0, 0, W, H);
    frames++;

    for (let i = 0; i < jarBalls.length; i++) {
      const b = jarBalls[i];
      b.vy += 0.36;
      b.vx *= 0.985;
      b.vy *= 0.985;
      b.x += b.vx;
      b.y += b.vy;
      b.angle = (b.angle || 0) + (b.omega || 0);
      b.omega = (b.omega || 0) * 0.92;
      if (Math.abs(b.omega) < 0.003) b.omega = 0;

      const { minX, maxX, minY, maxY } = getJarBounds(b);

      if (b.x < minX) {
        b.x = minX;
        b.vx = Math.abs(b.vx) * 0.4;
        if (Math.abs(b.vy) > 0.2) b.omega -= b.vy * 0.012;
      } else if (b.x > maxX) {
        b.x = maxX;
        b.vx = -Math.abs(b.vx) * 0.4;
        if (Math.abs(b.vy) > 0.2) b.omega += b.vy * 0.012;
      }
      if (b.y < minY) {
        b.y = minY;
        b.vy = Math.abs(b.vy) * 0.25;
      } else if (b.y > maxY) {
        b.y = maxY;
        b.vy = Math.abs(b.vy) > 0.35 ? -Math.abs(b.vy) * 0.28 : 0;
        b.vx *= 0.86;
        if (Math.abs(b.vx) < 0.06) b.vx = 0;
        if (Math.abs(b.vx) > 0.15) {
          b.omega = b.omega * 0.6 + (b.vx / Math.max(8, b.r)) * 0.4;
        } else {
          b.omega *= 0.8;
        }
      }
    }

    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < jarBalls.length; i++) {
        for (let j = i + 1; j < jarBalls.length; j++) {
          const a = jarBalls[i];
          const b = jarBalls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          const minDist = a.r + b.r + 1;
          if (dist < minDist) {
            const overlap = (minDist - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            if (iter === 0) {
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const sepVel = rvx * nx + rvy * ny;
              if (sepVel < -0.1) {
                const impulse = sepVel * 0.5;
                a.vx += impulse * nx;
                a.vy += impulse * ny;
                b.vx -= impulse * nx;
                b.vy -= impulse * ny;

                const tx = -ny;
                const ty = nx;
                const tangVel = rvx * tx + rvy * ty;
                if (Math.abs(tangVel) > 0.15) {
                  a.omega = (a.omega || 0) + (tangVel / Math.max(8, a.r)) * 0.18;
                  b.omega = (b.omega || 0) - (tangVel / Math.max(8, b.r)) * 0.18;
                }
              }
            }
          }
        }
      }
      for (let i = 0; i < jarBalls.length; i++) {
        clampBallPosition(jarBalls[i]);
      }
    }

    for (const b of jarBalls) {
      const meta = MOOD_META[b.mood] || MOOD_META.neutral;
      const img = getEmotionImage(b.mood || "neutral");
      if (img && img.complete && img.naturalWidth > 0) {
        const size = b.r * 2.05;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle || 0);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      } else {
        const grad = ctx.createRadialGradient(
          b.x - b.r * 0.32,
          b.y - b.r * 0.32,
          b.r * 0.12,
          b.x,
          b.y,
          b.r,
        );
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.28, meta.color);
        grad.addColorStop(1, meta.dark);

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    if (frames < 180) {
      jarAnimId = requestAnimationFrame(step);
    } else {
      jarAnimId = null;
    }
  }

  jarAnimId = requestAnimationFrame(step);
}

function sanitizeJournalHtml(html) {
  const allowed = new Set(["B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "BR", "P", "DIV", "IMG"]);
  const tpl = document.createElement("template");
  tpl.innerHTML = html || "";

  function cleanNode(node) {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!allowed.has(child.tagName)) {
          const span = document.createTextNode(child.textContent || "");
          child.replaceWith(span);
        } else if (child.tagName === "IMG") {
          const src = child.getAttribute("src") || "";
          if (!/^(data:image\/|https?:\/\/)/i.test(src)) {
            child.remove();
          } else {
            Array.from(child.attributes).forEach((attr) => {
              if (attr.name !== "src" && attr.name !== "alt") {
                child.removeAttribute(attr.name);
              }
            });
          }
        } else {
          Array.from(child.attributes).forEach((attr) => child.removeAttribute(attr.name));
          cleanNode(child);
        }
      }
    });
  }
  cleanNode(tpl.content);
  return tpl.innerHTML;
}

function compressJournalPhoto(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 560;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/webp", 0.78));
      };
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function getJournalEntries() {
  const list = getDataItem("dream_journal", []);
  return Array.isArray(list) ? list : [];
}

function syncRecapMonthOptions(entries, selectEl) {
  if (!selectEl) return getCurrentMonthPrefix();
  const currentYm = getCurrentMonthPrefix();
  const prevValue = selectEl.value || currentYm;
  const ymSet = new Set([currentYm]);
  entries.forEach((e) => {
    const ym = (e.createdAt || "").slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) ymSet.add(ym);
  });
  const sorted = Array.from(ymSet).sort().reverse();
  const optionsHtml = [
    ...sorted.map((ym) => `<option value="${ym}">${formatMonthLabel(ym)}</option>`),
    `<option value="all">Весь час</option>`,
  ].join("");
  selectEl.innerHTML = optionsHtml;
  if (prevValue === "all" || sorted.includes(prevValue)) {
    selectEl.value = prevValue;
  } else {
    selectEl.value = currentYm;
  }
  return selectEl.value;
}

const MOOD_WRAPPED = {
  happy: {
    nom: "радість",
    instr: "радістю",
    genAdj: "щасливим",
    verbPast: { m: "радів", f: "раділа", n: "радів(ла)" },
    archetype: {
      title: { m: "Сонячний оптиміст", f: "Сонячна оптимістка", n: "Сонячний оптиміст" },
      desc: "Твої сни заряджають теплом навіть похмурі ранки.",
    },
  },
  calm: {
    nom: "спокій",
    instr: "спокоєм",
    genAdj: "спокійним",
    verbPast: { m: "відчував спокій", f: "відчувала спокій", n: "відчував(ла) спокій" },
    archetype: {
      title: { m: "Тихий споглядач", f: "Тиха споглядальниця", n: "Тихий споглядач" },
      desc: "У твоїх снах панує рівновага й космічний дзен.",
    },
  },
  inlove: {
    nom: "закоханість",
    instr: "закоханістю",
    genAdj: "ніжним",
    verbPast: { m: "був закоханий", f: "була закохана", n: "був(ла) закоханим" },
    archetype: {
      title: { m: "Романтичний мрійник", f: "Романтична мрійниця", n: "Романтичний мрійник" },
      desc: "Серце веде сюжет — твої сни дихають ніжністю.",
    },
  },
  surprised: {
    nom: "здивування",
    instr: "здивуванням",
    genAdj: "дивовижним",
    verbPast: { m: "дивувався", f: "дивувалася", n: "дивувався(лась)" },
    archetype: {
      title: { m: "Шукач див", f: "Шукачка див", n: "Шукач див" },
      desc: "Кожна ніч для тебе — несподіваний поворот сюжету.",
    },
  },
  sleepy: {
    nom: "сонливість",
    instr: "сонливістю",
    genAdj: "тихим",
    verbPast: { m: "куняв", f: "куняла", n: "куняв(ла)" },
    archetype: {
      title: { m: "Хранитель затишку", f: "Хранителька затишку", n: "Хранитель затишку" },
      desc: "Твої сни — найтепліша ковдра цього сезону.",
    },
  },
  sad: {
    nom: "сум",
    instr: "сумом",
    genAdj: "чутливим",
    verbPast: { m: "сумував", f: "сумувала", n: "сумував(ла)" },
    archetype: {
      title: { m: "Нічний лірик", f: "Нічна лірикиня", n: "Нічний лірик" },
      desc: "Ти глибоко проживаєш почуття й перетворюєш їх на історії.",
    },
  },
  depressed: {
    nom: "пригніченість",
    instr: "пригніченістю",
    genAdj: "глибоким",
    verbPast: { m: "сумував", f: "сумувала", n: "сумував(ла)" },
    archetype: {
      title: { m: "Глибокий філософ", f: "Глибока філософиня", n: "Глибокий філософ" },
      desc: "Навіть у темних сюжетах ти шукаєш сенс і вихід.",
    },
  },
  angry: {
    nom: "злість",
    instr: "злістю",
    genAdj: "буремним",
    verbPast: { m: "злився", f: "злилася", n: "злився(лась)" },
    archetype: {
      title: { m: "Приборкувач бур", f: "Приборкувачка бур", n: "Приборкувач бур" },
      desc: "У снах виходить усе, що накипіло — і на ранок стає легше.",
    },
  },
  disgusted: {
    nom: "огида",
    instr: "огидою",
    genAdj: "гострим",
    verbPast: { m: "відчував огиду", f: "відчувала огиду", n: "відчував(ла) огиду" },
    archetype: {
      title: { m: "Тонкий естет", f: "Тонка естетка", n: "Тонкий естет" },
      desc: "Твоя інтуїція безпомилково відсіює все зайве.",
    },
  },
};

function getWrappedMoodInfo(moodKey) {
  const normalized =
    {
      joy: "happy",
      sadness: "sad",
      anger: "angry",
      disgust: "disgusted",
      fear: "surprised",
      neutral: "calm",
    }[moodKey] || moodKey;
  return MOOD_WRAPPED[normalized] || MOOD_WRAPPED.calm;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getDreamSnippet(entry, maxLen = 74) {
  const raw = (entry.plainText || entry.title || "").replace(/\s+/g, " ").trim();
  if (!raw) return "Запис без тексту";
  return raw.length > maxLen ? `${raw.slice(0, maxLen).trim()}…` : raw;
}

function formatEntryShortDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit" });
}

let wrappedSlideIdx = 0;
let wrappedTotalSlides = 1;

function setWrappedSlide(idx) {
  const track = document.getElementById("wrapped-track");
  const barsEl = document.getElementById("wrapped-bars");
  const counterEl = document.getElementById("wrapped-counter");
  const prevBtn = document.getElementById("wrapped-prev");
  const nextBtn = document.getElementById("wrapped-next");
  if (!track || wrappedTotalSlides <= 0) return;

  wrappedSlideIdx = Math.max(0, Math.min(idx, wrappedTotalSlides - 1));
  track.style.transform = `translateX(-${wrappedSlideIdx * 100}%)`;

  if (barsEl) {
    barsEl.querySelectorAll(".wrapped-bar").forEach((bar, i) => {
      bar.classList.toggle("passed", i < wrappedSlideIdx);
      bar.classList.toggle("active", i === wrappedSlideIdx);
    });
  }
  if (counterEl) {
    counterEl.textContent = `${wrappedSlideIdx + 1} / ${wrappedTotalSlides}`;
  }
  if (prevBtn) prevBtn.disabled = wrappedSlideIdx === 0;
  if (nextBtn) nextBtn.disabled = wrappedSlideIdx >= wrappedTotalSlides - 1;
}

function renderJournalRecap(entries, monthFilter = null) {
  const monthSelect = document.getElementById("journal-recap-month");
  const storyEl = document.getElementById("journal-recap-story");
  const metricsEl = document.getElementById("journal-recap-metrics");
  const trackEl = document.getElementById("wrapped-track");
  const barsEl = document.getElementById("wrapped-bars");
  const tagsWrapEl = document.getElementById("journal-recap-tags-wrap");
  const tagsEl = document.getElementById("journal-recap-tags");

  const activeFilter = monthFilter || syncRecapMonthOptions(entries, monthSelect);
  const filtered =
    activeFilter === "all"
      ? entries
      : entries.filter((e) => (e.createdAt || "").startsWith(activeFilter));

  const gender = getCurrentUser()?.gender;
  const pickGender = (obj) =>
    gender === "female" ? obj.f : gender === "male" ? obj.m : obj.n;

  const count = filtered.length;
  const totalWords = filtered.reduce((sum, e) => sum + (e.wordCount || 0), 0);
  const totalPhotos = filtered.reduce((sum, e) => sum + ((e.photos || []).length), 0);
  const tagCounts = {};
  const moodCounts = {};

  filtered.forEach((e) => {
    const m = normalizeMoodKey(e.mood);
    moodCounts[m] = (moodCounts[m] || 0) + 1;
    (e.tags || []).forEach((t) => {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });
  });

  const uniqueTags = Object.keys(tagCounts).length;

  if (storyEl && metricsEl) {
    const verbMade = pickGender({ m: "зробив", f: "зробила", n: "зробив(ла)" });
    const periodPhrase =
      activeFilter === "all"
        ? "За весь час"
        : activeFilter === getCurrentMonthPrefix()
          ? "За цей місяць"
          : `За ${formatMonthLabel(activeFilter).toLowerCase()}`;

    if (count === 0) {
      storyEl.textContent = `${periodPhrase} я ще не ${verbMade} жодного запису. Додайте перший сон — і кулька впаде у банку емоцій!`;
    } else {
      const sortedMoods = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
      const moodParts = sortedMoods.slice(0, 3).map(([k, n]) => {
        const meta = MOOD_META[k] || MOOD_META.neutral;
        return `мені було <b>${meta.adj}</b> ${n} ${pluralUkr(n, "раз", "рази", "разів")}`;
      });
      storyEl.innerHTML = `${periodPhrase} я ${verbMade} <b>${count}</b> ${pluralUkr(count, "запис", "записи", "записів")} (${totalWords} ${pluralUkr(totalWords, "слово", "слова", "слів")}): ${moodParts.join(", ")}.`;
    }

    metricsEl.innerHTML = `
      <div class="recap-metric"><strong>${count}</strong><span>${pluralUkr(count, "Запис", "Записи", "Записів")}</span></div>
      <div class="recap-metric"><strong>${totalWords}</strong><span>${pluralUkr(totalWords, "Слово", "Слова", "Слів")}</span></div>
      <div class="recap-metric"><strong>${totalPhotos}</strong><span>Фото</span></div>
      <div class="recap-metric"><strong>${uniqueTags}</strong><span>${pluralUkr(uniqueTags, "Тег", "Теги", "Тегів")}</span></div>
    `;
  }

  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  if (tagsWrapEl && tagsEl) {
    if (topTags.length === 0) {
      tagsWrapEl.hidden = true;
      tagsEl.innerHTML = "";
    } else {
      tagsWrapEl.hidden = false;
      tagsEl.innerHTML = topTags
        .map(
          ([tag, n]) =>
            `<button type="button" class="recap-tag-pill" data-recap-tag="${tag}">#${tag} <span>${n}</span></button>`,
        )
        .join("");
    }
  }

  if (!trackEl || !barsEl) return;
  const periodLabel =
    activeFilter === "all" ? "За весь час" : formatMonthLabel(activeFilter);

  const slides = [];

  if (count === 0) {
    const verbMade = pickGender({ m: "зробив", f: "зробила", n: "зробив(ла)" });
    slides.push(`
      <div class="wrapped-slide wrapped-slide--empty">
        <span class="wrapped-eyebrow">${escapeHtml(periodLabel)}</span>
        <h4>Твоя історія ще попереду</h4>
        <p>У цей період ти ще не ${verbMade} жодного запису. Додай перший сон — і кулька впаде у банку емоцій!</p>
      </div>
    `);
  } else {
    const sortedMoods = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
    const [topMoodKey, topMoodCount] = sortedMoods[0];
    const topMeta = MOOD_META[topMoodKey] || MOOD_META.neutral;
    const topInfo = getWrappedMoodInfo(topMoodKey);
    const topPct = Math.round((topMoodCount / count) * 100);

    slides.push(`
      <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: ${topMeta.color};">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">${escapeHtml(periodLabel)} · Головний вайб</span>
          <div class="wrapped-hero-row">
            <img class="wrapped-mood-icon" src="${topMeta.icon}" alt="${topMeta.label}" />
            <div class="wrapped-big-num">${topPct}%</div>
          </div>
          <h4>Переважала емоція: ${topMeta.label}</h4>
          <p>Твої сни дихали <b>${topInfo.instr}</b> — ця емоція звучала у ${topMoodCount} з ${count} ${pluralUkr(count, "сну", "снів", "снів")}.</p>
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/cat.png" alt="" aria-hidden="true" />
      </div>
    `);

    if (sortedMoods.length >= 2) {
      const [m1Key, m1Count] = sortedMoods[0];
      const [m2Key, m2Count] = sortedMoods[1];
      const info1 = getWrappedMoodInfo(m1Key);
      const info2 = getWrappedMoodInfo(m2Key);
      const barsHtml = sortedMoods
        .slice(0, 3)
        .map(([k, n]) => {
          const mm = MOOD_META[k] || MOOD_META.neutral;
          const pct = Math.max(10, Math.round((n / count) * 100));
          return `
            <div class="wrapped-mini-bar">
              <img src="${mm.icon}" alt="${mm.label}" />
              <div class="wrapped-mini-track">
                <span style="width: ${pct}%; background: ${mm.color};"></span>
              </div>
              <small>${n}</small>
            </div>
          `;
        })
        .join("");

      slides.push(`
        <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #f472b6;">
          <div class="wrapped-slide-content">
            <span class="wrapped-eyebrow">Емоційні гойдалки</span>
            <h4>Контрасти твоїх ночей</h4>
            <p>У цей час ти ${pickGender(info1.verbPast)} <b>${m1Count}</b> ${pluralUkr(m1Count, "раз", "рази", "разів")}, а ${pickGender(info2.verbPast)} — <b>${m2Count}</b> ${pluralUkr(m2Count, "раз", "рази", "разів")}.</p>
            <div class="wrapped-mini-bars">${barsHtml}</div>
          </div>
          <img class="wrapped-slide-art" src="./img/wrapped/flowers.png" alt="" aria-hidden="true" />
        </div>
      `);
    } else {
      slides.push(`
        <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: ${topMeta.color};">
          <div class="wrapped-slide-content">
            <span class="wrapped-eyebrow">Емоційна хвиля</span>
            <h4>Справжня стабільність</h4>
            <p>Усі <b>${count}</b> ${pluralUkr(count, "сон", "сни", "снів")} пройшли під знаком «${topMeta.label}» — жодних різких перепадів.</p>
          </div>
          <img class="wrapped-slide-art" src="./img/wrapped/flowers.png" alt="" aria-hidden="true" />
        </div>
      `);
    }

    const byWords = [...filtered].sort((a, b) => (b.wordCount || 0) - (a.wordCount || 0));
    const longest = byWords[0];
    const shortest = byWords[byWords.length - 1];
    const shortestHtml =
      count >= 2 && shortest.id !== longest.id
        ? `<div class="wrapped-quote wrapped-quote--compact">
             <span>Найкоротший · ${formatEntryShortDate(shortest.createdAt)} (${shortest.wordCount || 0} слів)</span>
             <p>«${escapeHtml(getDreamSnippet(shortest, 46))}»</p>
           </div>`
        : "";

    slides.push(`
      <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #38bdf8;">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">Рекорди щоденника</span>
          <div class="wrapped-quote">
            <span>Найдовший сон · ${formatEntryShortDate(longest.createdAt)} (${longest.wordCount || 0} слів)</span>
            <p>«${escapeHtml(getDreamSnippet(longest, 72))}»</p>
          </div>
          ${shortestHtml}
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/books.png" alt="" aria-hidden="true" />
      </div>
    `);

    const brightPriority = ["happy", "joy", "inlove", "surprised", "calm", "neutral"];
    let brightEntry = null;
    for (const pKey of brightPriority) {
      const matches = filtered.filter((e) => (e.mood || "neutral") === pKey);
      if (matches.length > 0) {
        brightEntry = matches.sort((a, b) => (b.wordCount || 0) - (a.wordCount || 0))[0];
        break;
      }
    }
    const highlightEntry = brightEntry || longest;
    const hMeta = MOOD_META[highlightEntry.mood || "neutral"] || MOOD_META.neutral;
    const isHappyHighlight = ["happy", "joy", "inlove"].includes(highlightEntry.mood);

    slides.push(`
      <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: ${hMeta.color};">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">${isHappyHighlight ? "Найщасливіший сон" : "Найяскравіший кадр"} · ${formatEntryShortDate(highlightEntry.createdAt)}</span>
          <div class="wrapped-highlight-badge">
            <img src="${hMeta.icon}" alt="${hMeta.label}" />
            <span>${hMeta.label}</span>
          </div>
          <div class="wrapped-quote">
            <p>«${escapeHtml(getDreamSnippet(highlightEntry, 88))}»</p>
          </div>
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/arch.png" alt="" aria-hidden="true" />
      </div>
    `);

    const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);
    if (sortedTags.length > 0) {
      const [leadTag, leadTagCount] = sortedTags[0];
      slides.push(`
        <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #a855f7;">
          <div class="wrapped-slide-content">
            <span class="wrapped-eyebrow">Головний сюжет</span>
            <h4>#${escapeHtml(leadTag)}</h4>
            <p>Цей образ не відпускав тебе й з’являвся у снах <b>${leadTagCount}</b> ${pluralUkr(leadTagCount, "раз", "рази", "разів")}.</p>
            <div class="wrapped-tag-cloud">
              ${sortedTags
                .slice(0, 4)
                .map(([t, n]) => `<span>#${escapeHtml(t)} · ${n}</span>`)
                .join("")}
            </div>
          </div>
          <img class="wrapped-slide-art" src="./img/wrapped/lighter.png" alt="" aria-hidden="true" />
        </div>
      `);
    }

    const daySet = new Set();
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
    const hourBuckets = { morning: 0, day: 0, evening: 0, night: 0 };
    let totalMinutes = 0;
    let validTimeCount = 0;

    filtered.forEach((e) => {
      const d = new Date(e.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const isoDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      daySet.add(isoDay);
      weekdayCounts[d.getDay()]++;

      const h = d.getHours();
      totalMinutes += h * 60 + d.getMinutes();
      validTimeCount++;
      if (h >= 5 && h < 12) hourBuckets.morning++;
      else if (h >= 12 && h < 18) hourBuckets.day++;
      else if (h >= 18 && h < 23) hourBuckets.evening++;
      else hourBuckets.night++;
    });

    const sortedDays = Array.from(daySet).sort();
    let maxStreak = sortedDays.length > 0 ? 1 : 0;
    let curStreak = 1;
    for (let i = 1; i < sortedDays.length; i++) {
      const prev = new Date(`${sortedDays[i - 1]}T00:00:00`);
      const curr = new Date(`${sortedDays[i]}T00:00:00`);
      const diffDays = Math.round((curr - prev) / 86400000);
      if (diffDays === 1) {
        curStreak++;
        if (curStreak > maxStreak) maxStreak = curStreak;
      } else {
        curStreak = 1;
      }
    }

    const weekdayNames = [
      "Неділя",
      "Понеділок",
      "Вівторок",
      "Середа",
      "Четвер",
      "П’ятниця",
      "Субота",
    ];
    let topWeekdayIdx = 0;
    weekdayCounts.forEach((c, idx) => {
      if (c > weekdayCounts[topWeekdayIdx]) topWeekdayIdx = idx;
    });

    slides.push(`
      <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #34d399;">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">Ритм щоденника</span>
          <h4>${daySet.size} ${pluralUkr(daySet.size, "активний день", "активні дні", "активних днів")}</h4>
          <p>Найдовша серія поспіль — <b>${maxStreak}</b> ${pluralUkr(maxStreak, "день", "дні", "днів")}. Найчастіше сни фіксувались у такий день, як <b>${weekdayNames[topWeekdayIdx].toLowerCase()}</b>.</p>
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/calender.png" alt="" aria-hidden="true" />
      </div>
    `);

    if (validTimeCount > 0) {
      const bucketLabels = [
        ["morning", "Ранкові спогади", "Одразу після пробудження"],
        ["day", "Денні нотатки", "У розпал дня"],
        ["evening", "Вечірні рефлексії", "Перед новим сном"],
        ["night", "Нічні записи", "По гарячих слідах серед ночі"],
      ];
      bucketLabels.sort((a, b) => hourBuckets[b[0]] - hourBuckets[a[0]]);
      const [, topBucketTitle, topBucketSub] = bucketLabels[0];
      const avgMin = Math.round(totalMinutes / validTimeCount);
      const avgTimeStr = `${String(Math.floor(avgMin / 60)).padStart(2, "0")}:${String(avgMin % 60).padStart(2, "0")}`;

      slides.push(`
        <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #818cf8;">
          <div class="wrapped-slide-content">
            <span class="wrapped-eyebrow">Час одкровень</span>
            <h4>${topBucketTitle}</h4>
            <p>${topBucketSub}. Твій середній час запису сну — близько <b>${avgTimeStr}</b>.</p>
          </div>
          <img class="wrapped-slide-art" src="./img/wrapped/cat_on_books.png" alt="" aria-hidden="true" />
        </div>
      `);
    }

    const lightMoods = new Set(["happy", "joy", "calm", "neutral", "inlove", "surprised", "sleepy"]);
    let lightCount = 0;
    filtered.forEach((e) => {
      if (lightMoods.has(e.mood || "neutral")) lightCount++;
    });
    const lightPct = Math.round((lightCount / count) * 100);
    const deepPct = 100 - lightPct;
    slides.push(`
      <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #f472b6;">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">Емоційний баланс</span>
          <h4>${lightPct}% світлих ночей</h4>
          <div class="wrapped-balance-bar">
            <span class="balance-light" style="width: ${lightPct}%;"></span>
            <span class="balance-deep" style="width: ${deepPct}%;"></span>
          </div>
          <p>Теплих і спокійних снів — <b>${lightCount}</b> (${lightPct}%), а напружених чи сумних — <b>${count - lightCount}</b> (${deepPct}%).</p>
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/scales.png" alt="" aria-hidden="true" />
      </div>
    `);

    const stopWords = new Set([
      "але", "або", "був", "була", "були", "було", "бути", "вам", "вас", "весь",
      "вона", "вони", "воно", "все", "вже", "від", "він", "для", "дуже", "його",
      "йому", "коли", "куди", "лише", "мене", "мені", "мій", "моє", "моя", "над",
      "нам", "нас", "наш", "неї", "ним", "ніж", "ось", "під", "потім", "про",
      "раз", "сам", "саме", "собі", "так", "також", "там", "тебе", "тобі", "того",
      "той", "тому", "тут", "уже", "хто", "цей", "цього", "щоб", "яка", "яке",
      "які", "якщо", "іще", "the", "and", "that", "was", "with", "for",
    ]);
    const wordFreq = {};
    filtered.forEach((e) => {
      const words = (e.plainText || "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s-]/gu, " ")
        .split(/\s+/);
      words.forEach((w) => {
        if (w.length >= 3 && !stopWords.has(w) && !/^\d+$/.test(w)) {
          wordFreq[w] = (wordFreq[w] || 0) + 1;
        }
      });
    });
    const topWords = Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    if (topWords.length > 0) {
      slides.push(`
        <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #38bdf8;">
          <div class="wrapped-slide-content">
            <span class="wrapped-eyebrow">Лексика твоїх снів</span>
            <h4>Слово №1 — «${escapeHtml(topWords[0][0])}»</h4>
            <p>Воно зустрічалося <b>${topWords[0][1]}</b> ${pluralUkr(topWords[0][1], "раз", "рази", "разів")}. Інші часті мотиви:</p>
            <div class="wrapped-tag-cloud">
              ${topWords.map(([w, n]) => `<span>${escapeHtml(w)} · ${n}</span>`).join("")}
            </div>
          </div>
          <img class="wrapped-slide-art" src="./img/wrapped/lighter.png" alt="" aria-hidden="true" />
        </div>
      `);
    }

    const avgWords = Math.round(totalWords / count);
    const titledCount = filtered.filter((e) => (e.title || "").trim().length > 0).length;
    const withPhotosCount = filtered.filter((e) => (e.photos || []).length > 0).length;
    slides.push(`
      <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #fb923c;">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">Детальність описів</span>
          <h4>~${avgWords} ${pluralUkr(avgWords, "слово", "слова", "слів")} на сон</h4>
          <p>Із заголовком — <b>${titledCount}</b> із ${count} записів, а з прикріпленими фото — <b>${withPhotosCount}</b>.</p>
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/open-diary.png" alt="" aria-hidden="true" />
      </div>
    `);

    const periodSleepLogs = getSleepLogs().filter((l) =>
      activeFilter === "all" ? true : (l.date || "").startsWith(activeFilter),
    );
    if (periodSleepLogs.length > 0) {
      const avgSleep =
        periodSleepLogs.reduce((s, l) => s + l.hours, 0) / periodSleepLogs.length;
      const avgH = Math.floor(avgSleep);
      const avgM = Math.round((avgSleep - avgH) * 60);
      const bestSleep = Math.max(...periodSleepLogs.map((l) => l.hours));

      slides.push(`
        <div class="wrapped-slide" style="--slide-accent: #c084fc;">
          <span class="wrapped-eyebrow">Сон у цифрах</span>
          <h4>${avgH}г ${avgM}хв у середньому</h4>
          <p>За цей період зафіксовано <b>${periodSleepLogs.length}</b> ${pluralUkr(periodSleepLogs.length, "ніч", "ночі", "ночей")}. Твій рекорд відновлення — <b>${bestSleep} год</b>.</p>
        </div>
      `);
    }

    const verbWrote = pickGender({ m: "написав", f: "написала", n: "написав(ла)" });
    const scaleComment =
      totalWords >= 250
        ? "Майже ціла глава власної книги!"
        : totalWords >= 60
          ? "Вже нагадує справжню міні-новелу!"
          : "Чудовий початок твого літопису снів!";

    slides.push(`
      <div class="wrapped-slide wrapped-slide--illustrated" style="--slide-accent: #facc15;">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">Твій літопис</span>
          <h4>${totalWords} ${pluralUkr(totalWords, "слово", "слова", "слів")} про сни</h4>
          <p>Ти ${verbWrote} <b>${count}</b> ${pluralUkr(count, "запис", "записи", "записів")} та ${pickGender({ m: "додав", f: "додала", n: "додав(ла)" })} <b>${totalPhotos}</b> фото. ${scaleComment}</p>
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/book.png" alt="" aria-hidden="true" />
      </div>
    `);

    slides.push(`
      <div class="wrapped-slide wrapped-slide--archetype wrapped-slide--illustrated" style="--slide-accent: ${topMeta.color};">
        <div class="wrapped-slide-content">
          <span class="wrapped-eyebrow">Твій архетип місяця</span>
          <div class="wrapped-archetype-head">
            <img src="${topMeta.icon}" alt="${topMeta.label}" />
            <h4>${pickGender(topInfo.archetype.title)}</h4>
          </div>
          <p>${topInfo.archetype.desc}</p>
          <div class="wrapped-archetype-footer">
            <span>${count} снів</span>
            <span>${totalWords} слів</span>
            <span>${uniqueTags} тегів</span>
          </div>
        </div>
        <img class="wrapped-slide-art" src="./img/wrapped/deer.png" alt="" aria-hidden="true" />
      </div>
    `);
  }

  wrappedTotalSlides = slides.length;
  trackEl.innerHTML = slides.join("");
  barsEl.innerHTML = slides
    .map(
      (_, i) =>
        `<button type="button" class="wrapped-bar" data-wrapped-bar="${i}" aria-label="Слайд ${i + 1}"></button>`,
    )
    .join("");

  barsEl.querySelectorAll("[data-wrapped-bar]").forEach((bar) => {
    bar.addEventListener("click", () => {
      setWrappedSlide(Number(bar.dataset.wrappedBar));
    });
  });

  setWrappedSlide(wrappedSlideIdx < wrappedTotalSlides ? wrappedSlideIdx : 0);
}

function initJournalPage() {
  const titleInput = document.getElementById("journal-title-input");
  const editor = document.getElementById("journal-editor");
  const toolBtns = document.querySelectorAll(".journal-toolbar .tool-btn[data-cmd]");
  const photoInput = document.getElementById("journal-photo-input");
  const photosPreview = document.getElementById("journal-photos-preview");
  const tagInput = document.getElementById("journal-tag-input");
  const addTagBtn = document.getElementById("journal-add-tag");
  const draftTagsEl = document.getElementById("journal-draft-tags");
  const moodBtns = document.querySelectorAll("#journal-mood-pills .mood-pill");
  const saveBtn = document.getElementById("journal-save-btn");
  const saveStatus = document.getElementById("journal-save-status");
  const searchInput = document.getElementById("journal-search-input");
  const entriesContainer = document.getElementById("journal-entries");
  const newBtn = document.getElementById("journal-new-btn");
  const activeDateEl = document.getElementById("journal-active-date");
  const deleteActiveBtn = document.getElementById("journal-delete-btn");

  if (!editor || !entriesContainer) return;

  let draftPhotos = [];
  let draftTags = [];
  let selectedMood = null;
  let editingEntryId = null;

  function resetDraftToNew() {
    editingEntryId = null;
    if (titleInput) titleInput.value = "";
    editor.innerHTML = "";
    draftPhotos = [];
    draftTags = [];
    selectedMood = null;
    moodBtns.forEach((b) => b.classList.remove("active"));
    if (activeDateEl) activeDateEl.textContent = "Новий запис";
    if (deleteActiveBtn) deleteActiveBtn.hidden = true;
    if (saveBtn) saveBtn.textContent = "Зберегти";
    renderDraftPhotos();
    renderDraftTags();
    entriesContainer.querySelectorAll(".notebook-entry-item").forEach((el) => {
      el.classList.remove("active");
    });
  }

  function loadEntryIntoEditor(entry) {
    if (!entry) return;
    editingEntryId = entry.id;
    if (titleInput) titleInput.value = entry.title || "";
    editor.innerHTML = sanitizeJournalHtml(entry.html || "");
    draftPhotos = [...(entry.photos || [])];
    draftTags = [...(entry.tags || [])];
    const normMood = normalizeMoodKey(entry.mood);
    selectedMood = entry.mood && entry.mood !== "neutral" ? normMood : null;
    moodBtns.forEach((b) => b.classList.toggle("active", b.dataset.mood === selectedMood));
    if (activeDateEl) activeDateEl.textContent = entry.displayDate || entry.createdAt || "Запис";
    if (deleteActiveBtn) deleteActiveBtn.hidden = false;
    if (saveBtn) saveBtn.textContent = "Оновити запис";
    renderDraftPhotos();
    renderDraftTags();
    entriesContainer.querySelectorAll(".notebook-entry-item").forEach((el) => {
      el.classList.toggle("active", el.dataset.selectEntry === entry.id);
    });
  }

  function renderDraftPhotos() {
    if (!photosPreview) return;
    if (draftPhotos.length === 0) {
      photosPreview.hidden = true;
      photosPreview.innerHTML = "";
      return;
    }
    photosPreview.hidden = false;
    photosPreview.innerHTML = draftPhotos
      .map(
        (src, i) => `
      <div class="journal-photo-thumb">
        <img src="${src}" alt="Фото сну" />
        <button type="button" data-remove-photo="${i}" aria-label="Видалити фото">×</button>
      </div>`,
      )
      .join("");
    photosPreview.querySelectorAll("[data-remove-photo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftPhotos.splice(Number(btn.dataset.removePhoto), 1);
        renderDraftPhotos();
      });
    });
  }

  function renderDraftTags() {
    if (!draftTagsEl) return;
    draftTagsEl.innerHTML = draftTags
      .map(
        (t, i) => `
      <span class="journal-tag-chip">#${t}
        <button type="button" data-remove-tag="${i}" aria-label="Видалити тег">×</button>
      </span>`,
      )
      .join("");
    draftTagsEl.querySelectorAll("[data-remove-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftTags.splice(Number(btn.dataset.removeTag), 1);
        renderDraftTags();
      });
    });
  }

  function addDraftTag() {
    const raw = (tagInput?.value || "").trim().replace(/^#+/, "").toLowerCase();
    if (!raw) return;
    if (!draftTags.includes(raw) && draftTags.length < 8) {
      draftTags.push(raw);
      renderDraftTags();
    }
    if (tagInput) tagInput.value = "";
  }

  toolBtns.forEach((btn) => {
    btn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      editor.focus();
      document.execCommand(btn.dataset.cmd, false, null);
    });
  });

  if (photoInput) {
    photoInput.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 3);
      for (const file of files) {
        if (draftPhotos.length >= 4) break;
        const compressed = await compressJournalPhoto(file);
        if (compressed) draftPhotos.push(compressed);
      }
      photoInput.value = "";
      renderDraftPhotos();
    });
  }

  if (addTagBtn) addTagBtn.addEventListener("click", addDraftTag);
  if (tagInput) {
    tagInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addDraftTag();
      }
    });
  }

  moodBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = btn.dataset.mood;
      selectedMood = selectedMood === m ? null : m;
      moodBtns.forEach((b) => b.classList.toggle("active", b.dataset.mood === selectedMood));
    });
  });

  const monthSelect = document.getElementById("journal-recap-month");

  function getActiveMonthFilter() {
    return monthSelect?.value || getCurrentMonthPrefix();
  }

  function renderEntriesList() {
    const entries = getJournalEntries();
    const activeFilter = syncRecapMonthOptions(entries, monthSelect);
    renderJournalRecap(entries, activeFilter);

    const tagsEl = document.getElementById("journal-recap-tags");
    tagsEl?.querySelectorAll("[data-recap-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (searchInput) {
          searchInput.value = `#${btn.dataset.recapTag}`;
          renderEntriesList();
          entriesContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    });

    const q = (searchInput?.value || "").trim().toLowerCase().replace(/^#/, "");
    const filtered = entries.filter((entry) => {
      if (!q) return true;
      const hay = `${entry.title || ""} ${entry.plainText || ""} ${(entry.tags || []).join(" ")}`.toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      entriesContainer.innerHTML = `<p class="journal-empty">${
        entries.length === 0
          ? "Ще немає жодного запису."
          : "Нічого не знайдено."
      }</p>`;
      return;
    }

    entriesContainer.innerHTML = filtered
      .map((entry) => {
        const meta = MOOD_META[normalizeMoodKey(entry.mood)] || MOOD_META.neutral;
        const dateStr = (entry.displayDate || entry.createdAt?.slice(0, 10) || "").split(" ")[0];
        const titleText = entry.title || getDreamSnippet(entry, 28);
        const isActive = editingEntryId === entry.id;

        return `
        <button type="button" class="notebook-entry-item ${isActive ? "active" : ""}" data-select-entry="${entry.id}">
          <img class="notebook-entry-item__icon" src="${meta.icon}" alt="" />
          <div class="notebook-entry-item__text">
            <strong>${escapeHtml(titleText)}</strong>
            <small>${dateStr} · ${meta.label}</small>
          </div>
        </button>`;
      })
      .join("");

    entriesContainer.querySelectorAll("[data-select-entry]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = getJournalEntries().find((e) => e.id === btn.dataset.selectEntry);
        if (found) loadEntryIntoEditor(found);
      });
    });
  }

  if (newBtn) {
    newBtn.addEventListener("click", resetDraftToNew);
  }

  if (deleteActiveBtn) {
    deleteActiveBtn.addEventListener("click", () => {
      if (!editingEntryId) return;
      const updated = getJournalEntries().filter((e) => e.id !== editingEntryId);
      setDataItem("dream_journal", updated);
      resetDraftToNew();
      renderEntriesList();
      renderEmotionJar(updated, false, getActiveMonthFilter());
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const plainText = (editor.innerText || "").trim();
      const rawHtml = sanitizeJournalHtml(editor.innerHTML);
      if (!plainText && draftPhotos.length === 0) {
        if (saveStatus) {
          saveStatus.hidden = false;
          saveStatus.textContent = "Напишіть текст або додайте фото.";
        }
        return;
      }

      const rawTitle = (titleInput?.value || "").trim();
      const title = rawTitle ? ucFirst(rawTitle) : "";
      const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
      const now = new Date();
      const createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const displayDate = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

      const existingEntries = getJournalEntries();
      let entries;
      const wasEditing = Boolean(editingEntryId);

      if (editingEntryId) {
        entries = existingEntries.map((e) =>
          e.id === editingEntryId
            ? {
                ...e,
                title,
                html: rawHtml,
                plainText: ucFirst(plainText),
                wordCount: words.length,
                tags: [...draftTags],
                photos: [...draftPhotos],
                mood: selectedMood || "calm",
              }
            : e,
        );
      } else {
        const newEntry = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title,
          html: rawHtml,
          plainText: ucFirst(plainText),
          wordCount: words.length,
          tags: [...draftTags],
          photos: [...draftPhotos],
          mood: selectedMood || "calm",
          createdAt,
          displayDate,
        };
        entries = [newEntry, ...existingEntries];
      }

      setDataItem("dream_journal", entries);
      resetDraftToNew();

      if (saveStatus) {
        saveStatus.hidden = false;
        saveStatus.textContent = wasEditing ? "Запис оновлено!" : "Збережено у щоденник!";
        setTimeout(() => {
          saveStatus.hidden = true;
        }, 2000);
      }

      renderEntriesList();
      renderEmotionJar(entries, !wasEditing, getActiveMonthFilter());
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", renderEntriesList);
  }

  const importInput = document.getElementById("journal-import-input");
  const importStatus = document.getElementById("journal-import-status");
  if (importInput && !importInput.dataset.bound) {
    importInput.dataset.bound = "1";
    const showImportStatus = (msg) => {
      if (!importStatus) return;
      importStatus.hidden = false;
      importStatus.textContent = msg;
      setTimeout(() => {
        importStatus.hidden = true;
      }, 3000);
    };

    importInput.addEventListener("change", async () => {
      const file = importInput.files?.[0];
      importInput.value = "";
      if (!file) return;

      try {
        const raw = (await file.text()).trim();
        if (!raw) {
          showImportStatus("Файл порожній");
          return;
        }

        const now = new Date();
        const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        const todayDisplay = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

        let rawItems = [];
        if (file.name.toLowerCase().endsWith(".json")) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) rawItems = parsed;
          else if (Array.isArray(parsed?.entries)) rawItems = parsed.entries;
          else if (Array.isArray(parsed?.items)) rawItems = parsed.items;
          else if (parsed && typeof parsed === "object") rawItems = [parsed];
        } else {
          const baseTitle = file.name.replace(/\.[^.]+$/, "");
          rawItems = [{ title: baseTitle, plainText: raw }];
        }

        const existingEntries = getJournalEntries();
        const existingIds = new Set(existingEntries.map((e) => e.id));

        const normalized = rawItems
          .map((item, idx) => {
            if (!item || typeof item !== "object") return null;
            const textSource = String(
              item.plainText || item.text || item.content || item.description || "",
            ).trim();
            const htmlSource = item.html
              ? sanitizeJournalHtml(String(item.html))
              : textSource
                ? `<p>${textSource.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n+/g, "</p><p>")}</p>`
                : "";
            const title = String(item.title || "").trim();
            if (!textSource && !htmlSource && !title) return null;

            const plain = ucFirst(textSource || title);
            const words = plain ? plain.split(/\s+/).filter(Boolean) : [];
            const createdAt =
              typeof item.createdAt === "string" && /^\d{4}-\d{2}-\d{2}/.test(item.createdAt)
                ? item.createdAt.slice(0, 10)
                : todayIso;
            const displayDate =
              typeof item.displayDate === "string" && item.displayDate.trim()
                ? item.displayDate.trim()
                : createdAt !== todayIso
                  ? createdAt.split("-").reverse().join(".")
                  : todayDisplay;

            let id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : "";
            if (!id || existingIds.has(id)) {
              id = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
            }
            existingIds.add(id);

            return {
              id,
              title,
              html: htmlSource,
              plainText: plain,
              wordCount: words.length,
              tags: Array.isArray(item.tags)
                ? item.tags.map((t) => String(t).trim()).filter(Boolean)
                : [],
              photos: Array.isArray(item.photos) ? item.photos : [],
              mood: normalizeMoodKey(item.mood || "calm"),
              createdAt,
              displayDate,
            };
          })
          .filter(Boolean);

        if (normalized.length === 0) {
          showImportStatus("Не вдалося знайти записи у файлі");
          return;
        }

        const merged = [...normalized, ...existingEntries];
        setDataItem("dream_journal", merged);
        renderEntriesList();
        renderEmotionJar(merged, true, getActiveMonthFilter());
        if (normalized.length === 1) {
          loadEntryIntoEditor(normalized[0]);
        }
        showImportStatus(`Імпортовано: ${normalized.length}`);
      } catch (err) {
        console.error("Import journal error:", err);
        showImportStatus("Помилка читання файлу");
      }
    });
  }

  const wrappedPrevBtn = document.getElementById("wrapped-prev");
  const wrappedNextBtn = document.getElementById("wrapped-next");
  const wrappedViewport = document.getElementById("wrapped-viewport");

  if (wrappedPrevBtn && !wrappedPrevBtn.dataset.bound) {
    wrappedPrevBtn.dataset.bound = "1";
    wrappedPrevBtn.addEventListener("click", () => {
      setWrappedSlide(wrappedSlideIdx - 1);
    });
  }

  if (wrappedNextBtn && !wrappedNextBtn.dataset.bound) {
    wrappedNextBtn.dataset.bound = "1";
    wrappedNextBtn.addEventListener("click", () => {
      setWrappedSlide(wrappedSlideIdx + 1);
    });
  }

  if (wrappedViewport && !wrappedViewport.dataset.bound) {
    wrappedViewport.dataset.bound = "1";
    let startX = 0;
    let isSwiping = false;
    wrappedViewport.addEventListener("pointerdown", (e) => {
      startX = e.clientX;
      isSwiping = true;
    });
    wrappedViewport.addEventListener("pointerup", (e) => {
      if (!isSwiping) return;
      isSwiping = false;
      const dx = e.clientX - startX;
      if (dx < -35) setWrappedSlide(wrappedSlideIdx + 1);
      else if (dx > 35) setWrappedSlide(wrappedSlideIdx - 1);
    });
    wrappedViewport.addEventListener("pointercancel", () => {
      isSwiping = false;
    });
  }

  if (monthSelect && !monthSelect.dataset.bound) {
    monthSelect.dataset.bound = "1";
    monthSelect.addEventListener("change", () => {
      wrappedSlideIdx = 0;
      const entries = getJournalEntries();
      const filter = getActiveMonthFilter();
      renderJournalRecap(entries, filter);
      renderEmotionJar(entries, false, filter);
    });
  }

  appState.renderJournalRecap = () => {
    renderJournalRecap(getJournalEntries(), getActiveMonthFilter());
  };

  const initialEntries = getJournalEntries();
  renderEntriesList();
  renderEmotionJar(initialEntries, false, getActiveMonthFilter());
}

function renderHomeJournalPreview() {
  const container = document.getElementById("home-journal-preview");
  if (!container) return;

  const entries = getJournalEntries().slice(0, 3);
  if (entries.length === 0) {
    container.innerHTML = `<p class="home-journal-empty">Записів ще немає. Відкрий щоденник, щоб зафіксувати перший сон ✨</p>`;
    return;
  }

  container.innerHTML = entries
    .map((entry) => {
      const moodKey = normalizeMoodKey(entry.mood);
      const meta = MOOD_META[moodKey] || MOOD_META.calm;
      const titleText = entry.title || (entry.plainText || "").slice(0, 38) || "Без назви";
      const snippet = (entry.plainText || "").slice(0, 72);
      const dateStr = (entry.displayDate || entry.createdAt || "").split(" ")[0];
      return `
        <button type="button" class="home-journal-item" style="--mood-color: ${meta.color};">
          <img class="home-journal-item__icon" src="${meta.icon}" alt="${meta.label}" />
          <div class="home-journal-item__body">
            <div class="home-journal-item__top">
              <strong>${escapeHtml(titleText)}</strong>
              <span>${escapeHtml(dateStr)}</span>
            </div>
            ${snippet ? `<p>${escapeHtml(snippet)}${(entry.plainText || "").length > 72 ? "…" : ""}</p>` : ""}
          </div>
        </button>`;
    })
    .join("");

  container.querySelectorAll(".home-journal-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const enigmaNavBtn = document.querySelector(
        '.sidebar .buttons button[data-page="./pages/enigma.html"]',
      );
      if (enigmaNavBtn) {
        appState.loadPage?.("./pages/enigma.html", enigmaNavBtn);
      }
    });
  });
}

export function initEnigmaPage() {
  initJournalPage();
  const pageWidget = document.querySelector(".home.enigma [data-enigma-widget]");
  initEnigmaWidget(pageWidget);
}

export function initHomeEnigma() {
  appState.initEnigmaPage = initEnigmaPage;
  appState.renderHomeJournalPreview = renderHomeJournalPreview;
  logTask2Console(DEFAULT_DREAM_TEXT);
  renderHomeJournalPreview();

  const openEnigmaPageBtn = document.getElementById("open-enigma-page");
  if (openEnigmaPageBtn) {
    openEnigmaPageBtn.addEventListener("click", () => {
      const enigmaNavBtn = document.querySelector(
        '.sidebar .buttons button[data-page="./pages/enigma.html"]',
      );
      if (enigmaNavBtn) {
        appState.loadPage?.("./pages/enigma.html", enigmaNavBtn);
      }
    });
  }
}
