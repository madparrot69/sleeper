import { appState } from "../core/state.js";

export function initMobileNav() {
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
      if (sidebarMatch) appState.loadPage?.(page, sidebarMatch);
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
      appState.openModal?.(btn.dataset.mobileModal);
    });
  });
}
