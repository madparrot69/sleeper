import { appState } from "../core/state.js";
import { getCurrentUser, getDataItem, setDataItem } from "../core/storage.js";

export const DREAM_SYMBOLS = {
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

const SYMBOL_GENDER_NUANCE = {
  falling: {
    female: "Для жінок цей сон часто сигналізує про емоційне перевантаження або страх втратити підтримку близьких.",
    male: "Для чоловіків падіння уві сні нерідко пов'язане з тиском відповідальності, кар'єрними викликами чи страхом втрати контролю.",
  },
  wing: {
    female: "У жіночих снах політ зазвичай символізує легкість, творче натхнення та вихід за межі чужих очікувань.",
    male: "У чоловічих снах політ частіше відображає амбіції, прагнення прориву та впевненість у власному курсі.",
  },
  house: {
    female: "Для жінки дім уві сні тісно пов'язаний із відчуттям затишку, особистих кордонів і гармонії у стосунках.",
    male: "Для чоловіка дім уві сні символізує опору, статус, внутрішній фундамент та бажання стабільності.",
  },
  key: {
    female: "Жінкам ключ уві сні часто віщує відкриття нового етапу в особистому житті або важливе внутрішнє осяяння.",
    male: "Чоловікам ключ уві сні частіше підказує нестандартний вихід із робочої чи життєвої задачі.",
  },
  love: {
    female: "Для жінок цей образ відображає потребу в ніжності, взаємності й глибокому емоційному зв'язку.",
    male: "Для чоловіків сон про кохання нерідко показує приховану вразливість або прагнення щирого прийняття.",
  },
  snake: {
    female: "У жіночих снах змія символізує сильну інтуїцію, трансформацію або приховане суперництво.",
    male: "У чоловічих снах змія попереджає про прихованого опонента, ризик у справах чи внутрішній конфлікт.",
  },
  spider: {
    female: "Жінкам павук може вказувати на втому від дрібних турбот або токсичний вплив у колі спілкування.",
    male: "Чоловікам павук частіше символізує заплутані проєкти, де потрібна витримка й чіткий план.",
  },
  teeth: {
    female: "Для жінок сон про зуби часто пов'язаний із переживанням за власну привабливість, слова чи самооцінку.",
    male: "Для чоловіків цей сон зазвичай відображає страх втратити авторитет, рішучість або позицію.",
  },
  train: {
    female: "У жіночих снах потяг відображає очікування змін у житті чи страх прогавити важливу зустріч.",
    male: "У чоловічих снах потяг найчастіше символізує рух до великої цілі, дедлайни та життєву стратегію.",
  },
  water: {
    female: "Для жінок вода особливо чутливо передає глибину почуттів, інтуїцію та емоційне оновлення.",
    male: "Для чоловіків вода уві сні показує рівень внутрішньої напруги: тиха гладь — зібраність, шторм — накопичений стрес.",
  },
};

function getDreamGenderCtx() {
  const gender = getCurrentUser()?.gender;
  if (gender === "female") {
    return {
      gender: "female",
      saw: "бачила",
      felt: "відчувала",
      fallbackHint:
        "З погляду жіночої психології снів, цей образ підсвічує важливі емоційні зв'язки, інтуїцію та особисті межі.",
    };
  }
  if (gender === "male") {
    return {
      gender: "male",
      saw: "бачив",
      felt: "відчував",
      fallbackHint:
        "З погляду чоловічої психології снів, цей символ частіше стосується рішень, викликів, контролю та самореалізації.",
    };
  }
  return {
    gender: "neutral",
    saw: "бачив(ла)",
    felt: "відчував(ла)",
    fallbackHint: "",
  };
}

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
  const tokens = q.split(/[\s,.;:!?«»"'()]+/).filter(Boolean);
  for (const [key, item] of Object.entries(DREAM_SYMBOLS)) {
    const titleBase = item.title.toLowerCase().replace(" у сні", "").trim();
    if (q === titleBase || tokens.includes(titleBase)) {
      return key;
    }
    const triggers = item.triggers || [];
    if (
      triggers.some((t) => {
        const tl = t.toLowerCase();
        return q === tl || tokens.includes(tl);
      })
    ) {
      return key;
    }
  }
  return null;
}

async function fetchWikiSummary(query) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const searchUrl = `https://uk.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*`;
    const searchRes = await fetch(searchUrl, { signal: controller.signal });
    const searchData = await searchRes.json();
    const topTitle = searchData?.query?.search?.[0]?.title;
    if (!topTitle) return null;

    const summaryRes = await fetch(
      `https://uk.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`,
      { signal: controller.signal },
    );
    if (!summaryRes.ok) return null;
    return await summaryRes.json();
  } finally {
    clearTimeout(timer);
  }
}

function buildDreamPrompt(query) {
  const user = getCurrentUser();
  const contextNote = user?.gender
    ? `Користувач: ${user.gender === "female" ? "жінка" : "чоловік"}. `
    : "";
  return `${contextNote}Користувач бачив уві сні: "${query}". Дай коротке, унікальне та змістовне тлумачення саме того, що цей образ означає УВІ СНІ (у сновидінні), українською мовою у форматі суворого JSON без markdown: {"title": "Назва образу у сні (2-4 слова)", "meaningShort": "3 ключові слова через кому", "emotion": "1-2 емоційні стани через кому", "text": "Основне психологічне та символічне значення цього конкретного образу уві сні (2-3 речення)", "coincidence": "Чому трапляється збіг: (1-2 речення саме про цей образ)", "examples": ["Конкретний приклад сюжету з цим образом 1 (до 10 слів)", "Конкретний приклад сюжету з цим образом 2 (до 10 слів)", "Конкретний приклад сюжету з цим образом 3 (до 10 слів)"]}`;
}

function parseAiJson(rawText) {
  const cleaned = String(rawText || "")
    .replace(/```json|```/g, "")
    .trim();
  const jsonStart = cleaned.indexOf("{");
  const jsonEnd = cleaned.lastIndexOf("}");
  const slice =
    jsonStart !== -1 && jsonEnd > jsonStart
      ? cleaned.slice(jsonStart, jsonEnd + 1)
      : cleaned;
  return JSON.parse(slice);
}

async function fetchGeminiDream(query, apiKey) {
  const prompt = buildDreamPrompt(query);
  const models = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
    "gemini-flash-latest",
  ];
  const isVertexKey = apiKey.startsWith("AQ.");
  const payload = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json" },
  });

  let lastErr = null;
  for (const model of models) {
    const endpoint = isVertexKey
      ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: payload,
      });
      clearTimeout(timer);
      if (!res.ok) {
        lastErr = new Error(`Gemini API ${model}: ${res.status}`);
        continue;
      }
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      return parseAiJson(raw);
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
    }
  }

  throw lastErr || new Error("Gemini API unavailable");
}

async function fetchPollinationsDream(query) {
  const prompt = buildDreamPrompt(query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 11000);
  const seed = Math.abs([...query].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
  try {
    const url = `https://text.pollinations.ai/${encodeURIComponent(prompt)}?seed=${seed}&json=true`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`Pollinations ${res.status}`);
    const raw = await res.text();
    return parseAiJson(raw);
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

function buildSmartDreamFallback(clean, gCtx, wiki = null) {
  const q = clean.toLowerCase();
  const capClean = clean[0].toUpperCase() + clean.slice(1);
  const tail = gCtx.fallbackHint ? ` ${gCtx.fallbackHint}` : "";

  if (/(лава|вулкан|магм|полум|пожеж|пекл|іскр|вибух)/.test(q)) {
    return {
      iconSrc: "./img/icon/light-bulb.svg",
      title: `${capClean} у сні`,
      text: `Стихія «${clean}» уособлює потужні стримувані емоції, внутрішнє напруження або пристрасть, яка ось-ось вирветься назовні. Якщо ти ${gCtx.saw} її на безпечній відстані — це сигнал величезної життєвої енергії й рішучих змін.${tail}`,
      coincidence: `Чому трапляється збіг: накопичені сильні переживання чи невисловлений гнів вдень часто трансформуються вночі у розпечену стихію на кшталт «${clean}».`,
      meaningShort: "Пристрасть, напруга, очищення",
      emotion: "Енергія, тривога або запал",
      examples: [
        `Ти спостерігаєш «${clean}» здалеку й залишаєшся у безпеці.`,
        `Потік «${clean}» перекриває дорогу, змушуючи шукати новий шлях.`,
        `Ти відчуваєш жар від «${clean}» і різкий прилив сил.`,
      ],
    };
  }

  if (/(нефертіт|ніфертіт|клеопатр|цариц|цар|корол|принц|імперат|фараон)/.test(q)) {
    return {
      iconSrc: "./img/icon/star.svg",
      title: `${capClean} у сні`,
      text: `Величний історичний чи царський образ «${clean}» символізує внутрішню гідність, красу, вплив та бажання визнання. Такий сон підказує сміливіше заявляти про себе й не применшувати власну цінність.${tail}`,
      coincidence: `Чому трапляється збіг: думки про самооцінку, статус, мистецтво чи історичні образи легко набувають у сні форми постаті «${clean}».`,
      meaningShort: "Велич, харизма, самоцінність",
      emotion: "Натхнення, впевненість",
      examples: [
        `Ти бачиш величну постать «${clean}» у стародавньому залі.`,
        `«${clean}» дає тобі мовчазний знак або символ влади.`,
        `Ти відчуваєш захоплення й повагу поруч із образом «${clean}».`,
      ],
    };
  }

  if (/(кішк|кіт|кот|киц|собак|пес|вовк|ведм|птах|ворон|голуб|сов|риб|лис|миш|коров|кін|лев|тигр|звір)/.test(q)) {
    return {
      iconSrc: "./img/icon/meaning.svg",
      title: `${capClean} у сні`,
      text: `Тваринний образ «${clean}» у сні відображає природні інстинкти, інтуїцію та твою справжню реакцію на людей поруч. Спокійна поведінка істоти свідчить про внутрішню гармонію, а неспокійна — про приховану настороженість.${tail}`,
      coincidence: `Чому трапляється збіг: мозок вдень тонко зчитує поведінку й емоції оточення і вночі втілює їх через живий образ «${clean}».`,
      meaningShort: "Інтуїція, інстинкти, характер",
      emotion: "Чутливість, спостережливість",
      examples: [
        `Лагідна чи спокійна «${clean}» поруч із тобою у сні.`,
        `«${clean}» щось шукає або веде тебе незнайомою стежкою.`,
        `Несподівана зустріч, де «${clean}» привертає всю твою увагу.`,
      ],
    };
  }

  if (/(картопл|хліб|яблук|їж|страв|торт|цук|кав|чай|м'яс|суп|борщ|овоч|фрукт|пиріг|каш|ягід)/.test(q)) {
    return {
      iconSrc: "./img/icon/meaning.svg",
      title: `${capClean} у сні`,
      text: `Сон, у якому фігурує «${clean}», символізує життєву енергію, результати докладених зусиль та емоційне насичення. Свіжа або смачна їжа віщує заслужену винагороду й комфорт, а нестача — потребу подбати про власний ресурс.${tail}`,
      coincidence: `Чому трапляється збіг: фізична втома або прагнення затишку й відновлення часто проєктуються вночі у прості земні образи на кшталт «${clean}».`,
      meaningShort: "Достаток, ресурс, плоди праці",
      emotion: "Тепло, потреба в турботі",
      examples: [
        `Ти готуєш або тримаєш «${clean}» у затишній атмосфері.`,
        `Спільна трапеза чи щедрий урожай, пов'язаний із «${clean}».`,
        `Пошук «${clean}» або відчуття насичення після важкого дня.`,
      ],
    };
  }

  if (/(лок|тор|бог|відьм|маг|ангел|демон|герой|персонаж|привид|дракон|леприкон)/.test(q)) {
    return {
      iconSrc: "./img/icon/meaning.svg",
      title: `${capClean} у сні`,
      text: `Міфічний чи яскравий персонаж «${clean}» уособлює приховану грань твоєї особистості, хитрість, харизму або несподіваний поворот подій. Такий сон підказує не сприймати ситуацію занадто буквально й шукати нестандартний хід.${tail}`,
      coincidence: `Чому трапляється збіг: історії, фільми, читання чи сильні враження перед сном пробуджують в уяві архетип «${clean}».`,
      meaningShort: "Харизма, гра розуму, несподіванка",
      emotion: "Інтрига, азарт",
      examples: [
        `«${clean}» з'являється як загадковий супутник і дає підказку.`,
        `Ти ведеш діалог або змагаєшся у кмітливості з образом «${clean}».`,
        `Фантастичний сюжет, де «${clean}» миттєво змінює правила гри.`,
      ],
    };
  }

  const wikiDesc =
    wiki?.description &&
    !/вікімед|значення|епізод|серія|сімпсони/i.test(wiki.description)
      ? wiki.description.trim()
      : "";
  const wikiHint = wikiDesc ? ` («${wikiDesc}»)` : "";

  return {
    iconSrc: "./img/icon/meaning.svg",
    title: `${capClean} у сні`,
    text: `Сон, у якому ти ${gCtx.saw} «${clean}»${wikiHint}, відображає фокус твоєї уваги на новій темі, прихованих переживаннях або незавершеній думці дня.${tail}`,
    coincidence: `Чому трапляється збіг: події останніх днів, розмови чи емоції навколо поняття «${clean}» повертаються вночі у вигляді символу.`,
    meaningShort: "Особистий фокус, зміни, знак",
    emotion: "Зацікавленість, передчуття",
    examples: [
      `Ти бачиш «${clean}» здалеку у спокійній обстановці.`,
      `«${clean}» несподівано з'являється поруч і змінює сюжет сну.`,
      `Ти взаємодієш із цим образом і ${gCtx.felt} сильний емоційний відгук.`,
    ],
  };
}

export async function initMeaningPage() {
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

    const gCtx = getDreamGenderCtx();
    const genderNuance =
      gCtx.gender !== "neutral"
        ? SYMBOL_GENDER_NUANCE[key]?.[gCtx.gender] || ""
        : "";
    const fullText = genderNuance ? `${data.text} ${genderNuance}` : data.text;

    renderDetailCard({
      iconSrc: data.icon || "./img/icon/meaning.svg",
      title: data.title,
      text: fullText,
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

    renderDetailCard({
      iconSrc: "./img/icon/light-bulb.svg",
      title: `Аналіз сну: «${clean}»`,
      text: "Розшифровуємо символи та підсвідомі зв'язки...",
      coincidence: "Зачекай кілька секунд.",
      meaningShort: "Аналізуємо...",
      emotion: "Визначаємо...",
    });

    if (apiKey) {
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
        console.warn("Gemini fallback to public AI:", err);
      }
    }

    try {
      const publicAi = await fetchPollinationsDream(clean);
      renderDetailCard({
        iconSrc: "./img/icon/light-bulb.svg",
        title: publicAi.title || clean,
        text: publicAi.text || "",
        coincidence: publicAi.coincidence || "",
        meaningShort: publicAi.meaningShort || "Персональний розбір",
        emotion: publicAi.emotion || "Підсвідомий відгук",
        examples: Array.isArray(publicAi.examples) ? publicAi.examples : [],
      });
      return;
    } catch (err) {
      console.warn("Public AI fallback to smart templates:", err);
    }

    let wiki = null;
    try {
      wiki = await fetchWikiSummary(clean);
    } catch {
      wiki = null;
    }

    const gCtx = getDreamGenderCtx();
    renderDetailCard(buildSmartDreamFallback(clean, gCtx, wiki));
  }

  document.querySelectorAll(".meaning-extras .extra-card").forEach((card) => {
    card.addEventListener("click", () => {
      const target = card.dataset.extra;
      if (target === "stats") {
        const btn = document.querySelector(
          '.sidebar .buttons button[data-page="./pages/statistics.html"]',
        );
        if (btn) appState.loadPage?.("./pages/statistics.html", btn);
      } else if (target === "enigma") {
        const btn = document.querySelector(
          '.sidebar .buttons button[data-page="./pages/enigma.html"]',
        );
        if (btn) appState.loadPage?.("./pages/enigma.html", btn);
      } else if (target === "home") {
        const btn = document.querySelector(
          '.sidebar .buttons button[data-page="home"]',
        );
        if (btn) appState.loadPage?.("home", btn);
      } else if (target === "sleep-info") {
        appState.openModal?.("sleep-info-modal");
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

  renderSymbol(appState.pendingMeaningSymbol || "falling");
  appState.pendingMeaningSymbol = null;
}

export function openSymbolInMeaning(symbolKey) {
  let recent = getDataItem("recent_symbols", []);
  recent = [symbolKey, ...recent.filter((k) => k !== symbolKey)].slice(0, 4);
  setDataItem("recent_symbols", recent);
  appState.pendingMeaningSymbol = symbolKey;

  const meaningNavBtn = document.querySelector(
    '.sidebar .buttons button[data-page="./pages/meaning.html"]',
  );
  if (meaningNavBtn) {
    appState.loadPage?.("./pages/meaning.html", meaningNavBtn);
  }
}

appState.initMeaningPage = initMeaningPage;
appState.openSymbolInMeaning = openSymbolInMeaning;
