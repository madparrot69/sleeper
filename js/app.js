import { initHealthAutoSync } from "./core/health.js?v=10";
import { appState } from "./core/state.js?v=10";
import { initCloudSync } from "./core/storage.js?v=10";
import { initHomeEnigma } from "./features/enigma.js?v=10";
import { initHomeCarousel } from "./features/home-carousel.js?v=10";
import { initHomeDaily } from "./features/home-daily.js?v=10";
import { initHomeSearch } from "./features/home-search.js?v=10";
import { initMeaningPage } from "./features/meaning.js?v=10";
import { initMobileNav } from "./features/mobile-nav.js?v=10";
import { initModals } from "./features/modals.js?v=10";
import { initStatisticsPage } from "./features/statistics.js?v=10";

const mainContainer = document.querySelector("main");
const navButtons = document.querySelectorAll(".sidebar .buttons button[data-page]");
const factsPanel = document.querySelector(".additional-content .interesting-facts");
const advisePanel = document.querySelector(".additional-content .advise");
const emotionJarPanel = document.getElementById("emotion-jar-panel");
const asideRecapPanel = document.getElementById("aside-recap-panel");
let homeNodes = mainContainer ? Array.from(mainContainer.childNodes) : [];

function updateAsideForPage(page) {
  const isJournal = page === "./pages/enigma.html";
  document.body.classList.toggle("is-journal-page", isJournal);
  if (factsPanel) factsPanel.hidden = isJournal;
  if (advisePanel) advisePanel.hidden = isJournal;
  if (emotionJarPanel) emotionJarPanel.hidden = !isJournal;
  if (asideRecapPanel) asideRecapPanel.hidden = !isJournal;
}

async function loadPage(page, clickedBtn) {
  if (!mainContainer || page === appState.currentPage) return;

  navButtons.forEach((btn) => btn.classList.remove("active"));
  clickedBtn.classList.add("active");

  if (appState.currentPage === "home") {
    homeNodes = Array.from(mainContainer.childNodes);
  }

  if (page === "home") {
    mainContainer.className = "home";
    mainContainer.replaceChildren(...homeNodes);
    appState.currentPage = "home";
    updateAsideForPage("home");
    appState.applyGenderText?.();
    appState.renderTodaySleep?.();
    appState.syncTestAccess?.();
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

    updateAsideForPage(page);

    if (page === "./pages/meaning.html") {
      initMeaningPage();
    } else if (page === "./pages/statistics.html") {
      initStatisticsPage();
    } else if (page === "./pages/enigma.html") {
      appState.initEnigmaPage?.();
    }

    appState.currentPage = page;
  } catch (err) {
    console.error(`Не вдалося завантажити ${page}:`, err);
  }
}

appState.loadPage = loadPage;

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    loadPage(btn.dataset.page, btn);
  });
});

initHomeCarousel();
initMobileNav();
initModals();
initHomeDaily();
initHomeEnigma();
initHomeSearch();
initCloudSync();
initHealthAutoSync();
