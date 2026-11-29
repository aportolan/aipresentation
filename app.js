(() => {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  const currentEl = document.getElementById("current");
  const totalEl = document.getElementById("total");
  const progressEl = document.getElementById("progress");
  const sectionEl = document.getElementById("section-label");
  const overview = document.getElementById("overview");
  const overviewGrid = document.getElementById("overview-grid");
  const notes = document.getElementById("notes");
  const notesBody = document.getElementById("notes-body");

  let index = 0;
  let notesOpen = false;

  const pad = (n) => String(n).padStart(2, "0");

  function slideTitle(slide) {
    return slide.dataset.title || "";
  }

  function apply(i, push = true) {
    index = Math.max(0, Math.min(total - 1, i));
    slides.forEach((slide, n) => {
      slide.classList.toggle("is-active", n === index);
      slide.classList.toggle("is-before", n < index);
      slide.setAttribute("aria-hidden", n === index ? "false" : "true");
    });

    currentEl.textContent = pad(index + 1);
    totalEl.textContent = pad(total);
    progressEl.style.width = `${((index + 1) / total) * 100}%`;
    sectionEl.textContent = slideTitle(slides[index]);

    const note = slides[index].querySelector(".slide__notes");
    notesBody.innerHTML = note ? note.innerHTML : "<p>No notes for this slide.</p>";

    if (push) {
      const hash = `#${index + 1}`;
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }

    try {
      sessionStorage.setItem("if-slide", String(index + 1));
    } catch (_) { /* ignore */ }
  }

  function next() { apply(index + 1); }
  function prev() { apply(index - 1); }

  function openOverview() {
    buildOverview();
    overview.hidden = false;
    overview.querySelector("button")?.focus();
  }
  function closeOverview() { overview.hidden = true; }

  function buildOverview() {
    overviewGrid.innerHTML = "";
    slides.forEach((slide, n) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "overview-item";
      btn.innerHTML = `<span>${pad(n + 1)}</span><b>${slideTitle(slide)}</b>`;
      btn.addEventListener("click", () => {
        apply(n);
        closeOverview();
      });
      overviewGrid.appendChild(btn);
    });
  }

  function toggleNotes(force) {
    notesOpen = typeof force === "boolean" ? force : !notesOpen;
    notes.hidden = false;
    notes.classList.toggle("is-open", notesOpen);
    if (!notesOpen) {
      setTimeout(() => { if (!notesOpen) notes.hidden = true; }, 400);
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  /* initial slide: stored position, then hash */
  let start = 0;
  const hash = parseInt(location.hash.replace(/[^\d]/g, ""), 10);
  if (!Number.isNaN(hash) && hash >= 1) start = hash - 1;
  else {
    try {
      const saved = parseInt(sessionStorage.getItem("if-slide") || "0", 10);
      if (!Number.isNaN(saved) && saved >= 1) start = saved - 1;
    } catch (_) { /* ignore */ }
  }
  apply(start, false);
  totalEl.textContent = pad(total);

  /* controls */
  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-action]");
    if (!btn) {
      if (event.target === overview) closeOverview();
      return;
    }
    switch (btn.dataset.action) {
      case "next": next(); break;
      case "prev": prev(); break;
      case "overview": openOverview(); break;
      case "close-overview": closeOverview(); break;
      case "notes": toggleNotes(); break;
      case "close-notes": toggleNotes(false); break;
      case "fullscreen": toggleFullscreen(); break;
    }
  });

  /* keyboard */
  document.addEventListener("keydown", (event) => {
    const key = event.key;

    if (key === "Escape") {
      if (!overview.hidden) closeOverview();
      if (notesOpen) toggleNotes(false);
      return;
    }
    if (!overview.hidden) {
      if (key === "ArrowRight") next();
      if (key === "ArrowLeft") prev();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (["ArrowRight", "ArrowDown", " ", "PageDown", "Enter"].includes(key)) {
      event.preventDefault();
      next();
    } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(key)) {
      event.preventDefault();
      prev();
    } else if (key === "Home") {
      event.preventDefault();
      apply(0);
    } else if (key === "End") {
      event.preventDefault();
      apply(total - 1);
    } else if (key.toLowerCase() === "o") {
      event.preventDefault();
      overview.hidden ? openOverview() : closeOverview();
    } else if (key.toLowerCase() === "n") {
      event.preventDefault();
      toggleNotes();
    } else if (key.toLowerCase() === "f") {
      event.preventDefault();
      toggleFullscreen();
    }
  });

  /* swipe */
  let touchX = null;
  let touchY = null;
  document.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    touchX = event.touches[0].clientX;
    touchY = event.touches[0].clientY;
  }, { passive: true });
  document.addEventListener("touchend", (event) => {
    if (touchX === null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    const dy = event.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      dx < 0 ? next() : prev();
    }
    touchX = null;
    touchY = null;
  }, { passive: true });

  /* keep hash in sync when using browser back */
  window.addEventListener("hashchange", () => {
    const n = parseInt(location.hash.replace(/[^\d]/g, ""), 10);
    if (!Number.isNaN(n) && n - 1 !== index) apply(n - 1, false);
  });
})();
