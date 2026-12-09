(() => {
  let DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;
  let previewMedia = {};

  function resolveMedia(src) {
    if (!src) return "";
    return previewMedia[src] || src;
  }

  function normalizeExternalUrl(raw) {
    const url = String(raw || "").trim();
    if (!url) return "";
    if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(url)) return url;
    return `https://${url}`;
  }

  function isShowreelVisible() {
    return DATA?.showreel?.visible !== false;
  }

  function getAllCases() {
    const list = [...(DATA.projects || [])];
    return isShowreelVisible() && DATA.showreel ? [DATA.showreel, ...list] : list;
  }

  // 1. Puerta de movimiento opcional (patron CSS scroll-driven)
  if (
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches &&
    typeof CSS !== "undefined" &&
    CSS.supports("animation-timeline: view()")
  ) {
    document.documentElement.setAttribute("data-live", "");
  }

  // 2. Tema Mesa de luz / Cuarto oscuro
  const themeBtn = document.getElementById("theme-toggle");
  const root = document.documentElement;
  const mediaDark = window.matchMedia("(prefers-color-scheme: dark)");

  function getStoredTheme() {
    try {
      return localStorage.getItem("ea-theme");
    } catch {
      return null;
    }
  }

  function setStoredTheme(val) {
    try {
      localStorage.setItem("ea-theme", val);
    } catch {
      /* Ignorar si storage esta bloqueado */
    }
  }

  function effectiveTheme() {
    const attr = root.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return mediaDark.matches ? "dark" : "light";
  }

  function syncThemeButton() {
    if (!themeBtn) return;
    const isDark = effectiveTheme() === "dark";
    const label = isDark ? "Cambiar a mesa de luz" : "Cambiar a cuarto oscuro";
    themeBtn.setAttribute("aria-pressed", String(isDark));
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
  }

  const initialStored = getStoredTheme();
  if (initialStored === "light" || initialStored === "dark") {
    root.setAttribute("data-theme", initialStored);
  }
  syncThemeButton();

  let themeTimer = 0;
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      root.classList.add("is-theme-switching");
      window.clearTimeout(themeTimer);
      themeTimer = window.setTimeout(() => {
        root.classList.remove("is-theme-switching");
      }, 500);

      const next = effectiveTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      setStoredTheme(next);
      syncThemeButton();
    });
  }

  // 2b. Pildora deslizante y contraccion suave de barra superior al scrollear
  const topbar = document.querySelector(".topbar");
  const topbarInner = document.querySelector(".topbar-inner");
  const navTrack = document.getElementById("nav-track");
  const navPill = document.getElementById("nav-pill");
  const navLinks = Array.from(document.querySelectorAll("#nav-track a[data-section]"));
  const sections = navLinks
    .map((link) => ({
      id: link.dataset.section,
      link,
      el: document.getElementById(link.dataset.section)
    }))
    .filter((s) => s.el);

  let currentSectionId = "";
  let scrollSpyRaf = 0;

  function getVisibleSections() {
    return sections.filter((s) => !s.el.hidden && !s.link.hidden);
  }

  function measureCompactBar() {
    if (!topbar || !navTrack) return;
    const visLinks = navLinks.filter((a) => !a.hidden);
    const linksW = visLinks.reduce((sum, a) => sum + a.offsetWidth, 0);
    const gapsW = Math.max(0, visLinks.length - 1) * 2;
    const compactW = Math.ceil(linksW + gapsW + 22);
    topbar.style.setProperty("--bar-compact-w", `${compactW}px`);
  }

  function updateCompactBar() {
    if (!topbar) return;
    const y = window.scrollY;
    const isCompact = topbar.classList.contains("is-compact");
    if (!isCompact && y >= 56) {
      topbar.classList.add("is-compact");
    } else if (isCompact && y <= 24) {
      topbar.classList.remove("is-compact");
    }
  }

  function moveNavPill(link, scrollTrack) {
    if (!navPill || !navTrack || !link || link.hidden) return;
    const w = link.offsetWidth;
    const x = link.offsetLeft;
    navPill.style.width = `${w}px`;
    navPill.style.transform = `translate3d(${x}px, 0, 0)`;
    navPill.classList.add("is-ready");

    if (scrollTrack && navTrack.scrollWidth > navTrack.clientWidth) {
      const targetScroll = Math.max(0, x - (navTrack.clientWidth - w) / 2);
      navTrack.scrollTo({ left: targetScroll, behavior: "smooth" });
    }
  }

  function setActiveSection(id, scrollTrack = true) {
    const visible = getVisibleSections();
    const match = visible.find((s) => s.id === id) || visible[0];
    if (!match) return;
    const changed = currentSectionId !== match.id;
    currentSectionId = match.id;
    navLinks.forEach((a) => {
      if (a === match.link) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    moveNavPill(match.link, changed && scrollTrack);
  }

  function detectActiveSection() {
    updateCompactBar();
    const visible = getVisibleSections();
    if (!visible.length) return;
    if (window.scrollY < 70) {
      setActiveSection(visible[0].id);
      return;
    }
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 28;
    if (atBottom) {
      setActiveSection(visible[visible.length - 1].id);
      return;
    }

    const probe = window.innerHeight * 0.34;
    let active = visible[0];
    for (const sec of visible) {
      if (sec.el.getBoundingClientRect().top <= probe) {
        active = sec;
      }
    }
    setActiveSection(active.id);
  }

  const syncCurrentPill = () => {
    measureCompactBar();
    const visible = getVisibleSections();
    const match = visible.find((s) => s.id === currentSectionId) || visible[0];
    if (match) moveNavPill(match.link, false);
  };

  if (sections.length) {
    measureCompactBar();
    detectActiveSection();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncCurrentPill);
    }
    window.addEventListener("load", syncCurrentPill);
    if (typeof ResizeObserver !== "undefined" && navTrack) {
      new ResizeObserver(syncCurrentPill).observe(navTrack);
    }
    topbarInner?.addEventListener("transitionend", (e) => {
      if (e.propertyName === "max-width") syncCurrentPill();
    });

    window.addEventListener(
      "scroll",
      () => {
        if (scrollSpyRaf) return;
        scrollSpyRaf = requestAnimationFrame(() => {
          scrollSpyRaf = 0;
          detectActiveSection();
        });
      },
      { passive: true }
    );

    window.addEventListener("resize", syncCurrentPill);

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        setActiveSection(link.dataset.section, true);
      });
    });
  }

  // 3. Sincronizacion completa desde DATA (soporta vista previa en vivo desde /host/)
  const FILTER_DEFS = [
    { key: "", label: "Todos" },
    { key: "edicion", label: "Edición" },
    { key: "camara", label: "Cámara" },
    { key: "videoclip", label: "Videoclip" },
    { key: "documental", label: "Documental" },
    { key: "cortometraje", label: "Cortometraje" },
    { key: "pelicula", label: "Película" },
    { key: "eventos", label: "Eventos" }
  ];
  let activeFilter = "";
  let copyEmailBound = false;

  function syncHeroAndProfile() {
    const h = DATA.hero || {};
    const n = DATA.notes || {};
    const p = DATA.profile || {};

    const eyebrow = document.getElementById("hero-eyebrow");
    const heroName = document.getElementById("hero-name");
    const heroLead = document.getElementById("hero-lead");
    const brandName = document.querySelector(".brand span:last-child");
    const specsWrap = document.getElementById("hero-specs");

    if (eyebrow && h.eyebrow !== undefined) eyebrow.textContent = h.eyebrow;
    if (heroName && h.name !== undefined) heroName.textContent = h.name;
    if (brandName && h.name) brandName.textContent = h.name;
    if (heroLead && h.lead !== undefined) heroLead.textContent = h.lead;

    if (specsWrap && Array.isArray(h.specs)) {
      specsWrap.innerHTML = "";
      h.specs.forEach((sp) => {
        const div = document.createElement("div");
        div.className = "spec-item";
        const h2 = document.createElement("h2");
        h2.textContent = sp.label || "";
        const par = document.createElement("p");
        par.textContent = sp.value || "";
        div.append(h2, par);
        specsWrap.appendChild(div);
      });
    }

    const reelNote = document.getElementById("reel-note");
    const workNote = document.getElementById("work-note");
    const photoNote = document.getElementById("photo-note");
    const profileNote = document.getElementById("profile-note");
    if (reelNote && n.reel !== undefined) reelNote.textContent = n.reel;
    if (workNote && n.trabajos !== undefined) workNote.textContent = n.trabajos;
    if (photoNote && n.fotografia !== undefined) photoNote.textContent = n.fotografia;
    if (profileNote && n.perfil !== undefined) profileNote.textContent = n.perfil;

    const aboutLead = document.getElementById("about-lead");
    const aboutBody = document.getElementById("about-body");
    const toolsTable = document.getElementById("tools-table");
    if (aboutLead && p.lead !== undefined) aboutLead.textContent = p.lead;
    if (aboutBody && p.body !== undefined) aboutBody.textContent = p.body;

    if (toolsTable && Array.isArray(p.tools)) {
      toolsTable.innerHTML = "";
      p.tools.forEach((row) => {
        const wrap = document.createElement("div");
        wrap.className = "tools-row";
        const dt = document.createElement("dt");
        dt.textContent = row.label || "";
        const dd = document.createElement("dd");
        dd.textContent = row.value || "";
        wrap.append(dt, dd);
        toolsTable.appendChild(wrap);
      });
    }
  }

  function syncContact() {
    const c = DATA.contact || {};
    const headline = document.getElementById("contact-headline");
    const copy = document.getElementById("contact-copy");
    const emailLink = document.getElementById("contact-email-link");
    const emailText = document.getElementById("contact-email-text");
    const copyEmailBtn = document.getElementById("copy-email-btn");
    const cvLink = document.getElementById("hero-cv");

    if (headline && c.headline !== undefined) headline.textContent = c.headline;
    if (copy && c.copy !== undefined) copy.textContent = c.copy;
    if (emailLink && c.email) emailLink.href = `mailto:${c.email}`;
    if (emailText && c.email) emailText.textContent = c.email;
    if (cvLink && c.cv) cvLink.href = resolveMedia(c.cv);

    if (copyEmailBtn && !copyEmailBound) {
      copyEmailBound = true;
      copyEmailBtn.addEventListener("click", async () => {
        const currentEmail = DATA.contact?.email || "";
        if (!currentEmail) return;
        try {
          await navigator.clipboard.writeText(currentEmail);
          const prev = copyEmailBtn.textContent;
          copyEmailBtn.textContent = "Copiado";
          setTimeout(() => {
            copyEmailBtn.textContent = prev;
          }, 1800);
        } catch {
          window.location.href = `mailto:${currentEmail}`;
        }
      });
    }

    const socialMap = {
      "contact-instagram": c.instagram,
      "contact-youtube": c.youtube,
      "contact-linkedin": c.linkedin
    };

    Object.entries(socialMap).forEach(([id, url]) => {
      const el = document.getElementById(id);
      const norm = normalizeExternalUrl(url);
      if (el && norm) el.href = norm;
    });
  }

  function applyFilter(filter) {
    activeFilter = filter;
    const workItems = Array.from(document.querySelectorAll("#work-list .work-item"));
    const filterButtons = Array.from(document.querySelectorAll("#work-filters .chip"));
    const workCount = document.getElementById("work-count");

    let visible = 0;
    workItems.forEach((li) => {
      const tags = (li.dataset.filters || "").split(",");
      const match = !filter || tags.includes(filter);
      li.hidden = !match;
      if (match) visible += 1;
    });
    if (workCount) {
      workCount.textContent = String(visible).padStart(2, "0");
    }
    filterButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filter === filter));
    });
  }

  function syncWorksAndFilters() {
    const projects = DATA.projects || [];
    const filtersEl = document.getElementById("work-filters");
    const workListEl = document.getElementById("work-list");

    if (filtersEl) {
      filtersEl.innerHTML = "";
      let activeStillExists = activeFilter === "";
      FILTER_DEFS.forEach((f) => {
        const count = f.key
          ? projects.filter((p) => (p.filters || []).includes(f.key)).length
          : projects.length;
        if (f.key && count === 0) return;
        if (f.key === activeFilter) activeStillExists = true;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip";
        btn.dataset.filter = f.key;
        btn.setAttribute("aria-pressed", String(f.key === activeFilter));
        btn.innerHTML = `${f.label} <span>${String(count).padStart(2, "0")}</span>`;
        btn.addEventListener("click", () => applyFilter(f.key));
        filtersEl.appendChild(btn);
      });
      if (!activeStillExists) activeFilter = "";
    }

    if (workListEl) {
      workListEl.innerHTML = "";
      projects.forEach((item) => {
        const li = document.createElement("li");
        li.className = "work-item";
        li.dataset.filters = (item.filters || []).join(",");

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "work-row";
        btn.dataset.project = item.slug;
        const thumbSrc = resolveMedia(item.thumb);
        btn.dataset.thumb = thumbSrc;
        btn.dataset.thumbAlt = item.thumbAlt || item.title;

        const code = document.createElement("span");
        code.className = "work-code";
        code.textContent = item.code || "";

        const main = document.createElement("span");
        main.className = "work-main";
        const title = document.createElement("span");
        title.className = "work-title";
        title.textContent = item.title || "";
        const genre = document.createElement("span");
        genre.className = "work-genre";
        genre.textContent = item.genre || "";
        main.append(title, genre);

        const role = document.createElement("span");
        role.className = "work-role";
        role.textContent = item.role || "";

        const year = document.createElement("span");
        year.className = "work-year";
        year.textContent = item.year || "";

        const mobWrap = document.createElement("span");
        mobWrap.className = "work-mobile-thumb";
        const mobImg = document.createElement("img");
        mobImg.src = thumbSrc;
        mobImg.alt = item.thumbAlt || item.title || "";
        mobImg.loading = "lazy";
        mobImg.width = 640;
        mobImg.height = 360;
        mobWrap.appendChild(mobImg);

        btn.append(code, main, role, year, mobWrap);
        li.appendChild(btn);
        workListEl.appendChild(li);
      });
    }

    applyFilter(activeFilter);
  }

  function syncPhotoAlbums() {
    const series = DATA.photoSeries || [];
    const photoGrid = document.getElementById("photo-grid");
    const photoCount = document.getElementById("photo-count");
    if (photoCount) {
      photoCount.textContent = String(series.length).padStart(2, "0");
    }
    if (!photoGrid) return;

    photoGrid.innerHTML = "";
    series.forEach((serie) => {
      const card = document.createElement("article");
      card.className = "photo-card";
      card.dataset.aspect = serie.aspect || "3/2";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "photo-trigger album-card";
      btn.dataset.serie = serie.slug;

      const stack = document.createElement("div");
      stack.className = "album-stack";

      const back = document.createElement("div");
      back.className = "album-stack-photo";
      const img = document.createElement("img");
      img.src = resolveMedia(serie.cover);
      img.alt = serie.title || "";
      img.loading = "lazy";
      back.appendChild(img);

      const glass = document.createElement("div");
      glass.className = "album-stack-glass";

      const top = document.createElement("div");
      top.className = "album-glass-top";
      const code = document.createElement("span");
      code.className = "eyebrow photo-code";
      const count = String((serie.images || []).length).padStart(2, "0");
      code.textContent = `${serie.code} · ${count} FOTOS`;
      const arrow = document.createElement("span");
      arrow.className = "album-open";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      top.append(code, arrow);

      const bottom = document.createElement("div");
      bottom.className = "album-glass-bottom";
      const h3 = document.createElement("h3");
      h3.className = "photo-title";
      h3.textContent = serie.title || "";
      const specs = document.createElement("p");
      specs.className = "photo-specs";
      specs.textContent = serie.specs || "";
      bottom.append(h3, specs);

      glass.append(top, bottom);
      stack.append(back, glass);
      btn.appendChild(stack);
      card.appendChild(btn);
      photoGrid.appendChild(card);
    });
  }

  function syncDomFromData() {
    syncHeroAndProfile();
    syncContact();

    // Sincronizar Showreel principal y su visibilidad
    const reel = DATA.showreel || {};
    const showReel = isShowreelVisible();
    const reelSection = document.getElementById("reel");
    const reelNavLink = document.querySelector('#nav-track a[data-section="reel"]');
    if (reelSection) reelSection.hidden = !showReel;
    if (reelNavLink) reelNavLink.hidden = !showReel;

    const reelImg = document.getElementById("reel-thumb");
    const reelTitle = document.getElementById("reel-title");
    const reelRole = document.getElementById("reel-role");
    const reelTrigger = document.getElementById("reel-open");
    if (reelImg) {
      reelImg.src = resolveMedia(reel.thumb);
      reelImg.alt = reel.thumbAlt || reel.title || "";
    }
    if (reelTitle) reelTitle.textContent = reel.title || "";
    if (reelRole) reelRole.textContent = `${reel.role || ""} · ${reel.duration || ""}`;
    if (reelTrigger) reelTrigger.dataset.project = reel.slug || "";

    syncWorksAndFilters();
    syncPhotoAlbums();
    detectActiveSection();
    syncCurrentPill();
  }

  // 5. Preview flotante en indice (desktop puntero fino, lerp que frena solo)
  const previewBox = document.getElementById("cursor-preview");
  const previewImg = previewBox ? previewBox.querySelector("img") : null;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (previewBox && previewImg && finePointer) {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;
    let active = false;

    function renderPreview() {
      curX += (targetX - curX) * 0.2;
      curY += (targetY - curY) * 0.2;
      previewBox.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;

      if (Math.abs(targetX - curX) < 0.3 && Math.abs(targetY - curY) < 0.3) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(renderPreview);
    }

    function moveTarget(clientX, clientY) {
      const boxW = 300;
      const boxH = 169;
      const flipLeft = clientX > window.innerWidth * 0.6;
      targetX = flipLeft ? clientX - boxW - 22 : clientX + 22;
      targetY = Math.min(Math.max(16, clientY - boxH * 0.5), window.innerHeight - boxH - 16);

      if (!active) {
        curX = targetX;
        curY = targetY;
      }
      if (!rafId) {
        rafId = requestAnimationFrame(renderPreview);
      }
    }

    const workList = document.getElementById("work-list");
    if (workList) {
      workList.addEventListener("pointerover", (e) => {
        const row = e.target.closest(".work-row");
        if (!row) return;
        const src = row.dataset.thumb;
        if (!src) return;
        if (previewImg.getAttribute("src") !== src) {
          previewImg.src = src;
          previewImg.alt = row.dataset.thumbAlt || "";
        }
        moveTarget(e.clientX, e.clientY);
        active = true;
        previewBox.classList.add("is-visible");
      });

      workList.addEventListener("pointermove", (e) => {
        if (!active) return;
        moveTarget(e.clientX, e.clientY);
      });

      workList.addEventListener("pointerleave", () => {
        active = false;
        previewBox.classList.remove("is-visible");
      });
    }
  }

  // 6. Utilidad para embeds de YouTube / Vimeo
  function toEmbedUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return null;
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;

    try {
      const u = new URL(trimmed);
      const host = u.hostname.replace(/^www\./, "");

      if (host === "youtu.be") {
        const id = u.pathname.split("/").filter(Boolean)[0];
        return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0` : null;
      }

      if (host === "youtube.com" || host === "m.youtube.com") {
        if (u.pathname.startsWith("/shorts/")) {
          const id = u.pathname.split("/")[2];
          return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0` : null;
        }
        const v = u.searchParams.get("v");
        return v ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?rel=0` : null;
      }

      if (host === "vimeo.com" || host === "player.vimeo.com") {
        const parts = u.pathname.split("/").filter(Boolean);
        const id = parts[parts.length - 1];
        return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
      }
    } catch {
      return null;
    }
    return null;
  }

  // 7. Visor de casos en <dialog> con ?project=slug
  const caseModal = document.getElementById("case-modal");
  const photoModal = document.getElementById("photo-modal");
  const lightboxModal = document.getElementById("lightbox-modal");
  let currentCaseIndex = -1;

  function lockBackgroundScroll() {
    if (!root.classList.contains("has-modal-open")) {
      const sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      root.style.setProperty("--scrollbar-w", `${sbw}px`);
      root.classList.add("has-modal-open");
    }
  }

  function syncScrollLock() {
    const anyOpen = Boolean(caseModal?.open || photoModal?.open || lightboxModal?.open);
    if (anyOpen) {
      lockBackgroundScroll();
    } else {
      root.classList.remove("has-modal-open");
      root.style.removeProperty("--scrollbar-w");
    }
  }

  [caseModal, photoModal, lightboxModal].forEach((dlg) => {
    dlg?.addEventListener("close", () => {
      dlg.classList.remove("is-open", "is-closing");
      syncScrollLock();
    });
  });

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dialogCloseTimers = new WeakMap();

  function openDialogAnimated(dlg) {
    if (!dlg) return;
    const pending = dialogCloseTimers.get(dlg);
    if (pending) {
      window.clearTimeout(pending);
      dialogCloseTimers.delete(dlg);
    }
    dlg.classList.remove("is-closing");
    lockBackgroundScroll();
    if (!dlg.open) dlg.showModal();

    if (prefersReducedMotion.matches) {
      dlg.classList.add("is-open");
      return;
    }

    dlg.classList.remove("is-open");
    void dlg.offsetWidth;
    requestAnimationFrame(() => {
      dlg.classList.add("is-open");
    });
  }

  function closeDialogAnimated(dlg, onClosed) {
    if (!dlg || !dlg.open) {
      if (onClosed) onClosed();
      syncScrollLock();
      return;
    }
    const pending = dialogCloseTimers.get(dlg);
    if (pending) window.clearTimeout(pending);

    if (prefersReducedMotion.matches) {
      dlg.classList.remove("is-open", "is-closing");
      dlg.close();
      if (onClosed) onClosed();
      syncScrollLock();
      return;
    }

    dlg.classList.remove("is-open");
    dlg.classList.add("is-closing");

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      dialogCloseTimers.delete(dlg);
      dlg.classList.remove("is-closing");
      if (dlg.open) dlg.close();
      if (onClosed) onClosed();
      syncScrollLock();
    };

    const onEnd = (e) => {
      if (e.target === dlg) {
        dlg.removeEventListener("transitionend", onEnd);
        finish();
      }
    };
    dlg.addEventListener("transitionend", onEnd);
    const timer = window.setTimeout(() => {
      dlg.removeEventListener("transitionend", onEnd);
      finish();
    }, 280);
    dialogCloseTimers.set(dlg, timer);
  }

  function setUrlParam(key, value) {
    const url = new URL(window.location.href);
    if (value) {
      url.searchParams.set(key, value);
    } else {
      url.searchParams.delete(key);
    }
    window.history.replaceState({}, "", url.toString());
  }

  const casePrevBtn = document.getElementById("case-prev");
  const caseNextBtn = document.getElementById("case-next");

  function renderCaseModal(index) {
    const cases = getAllCases();
    const maxCase = cases.length - 1;
    const clamped = Math.min(Math.max(index, 0), maxCase);
    const item = cases[clamped];
    if (!item || !caseModal) return;
    currentCaseIndex = clamped;

    if (casePrevBtn) casePrevBtn.disabled = currentCaseIndex <= 0;
    if (caseNextBtn) caseNextBtn.disabled = currentCaseIndex >= maxCase;

    document.getElementById("case-eyebrow").textContent =
      `CUADRO ${item.code} · ${item.genre} · ${item.year} · ${item.duration}`;
    document.getElementById("case-title").textContent = item.title;
    document.getElementById("case-role").textContent = item.role;
    document.getElementById("case-client").textContent = item.client;
    document.getElementById("case-process").textContent = item.process;
    document.getElementById("case-result").textContent = item.result;

    const toolsList = document.getElementById("case-tools");
    toolsList.innerHTML = "";
    (item.tools || []).forEach((tool) => {
      const li = document.createElement("li");
      li.textContent = tool;
      toolsList.appendChild(li);
    });

    const stage = document.getElementById("case-stage");
    stage.innerHTML = "";
    const embed = toEmbedUrl(item.videoUrl);

    if (embed) {
      const iframe = document.createElement("iframe");
      iframe.src = embed;
      iframe.title = item.title;
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      stage.appendChild(iframe);
    } else {
      const img = document.createElement("img");
      img.src = resolveMedia(item.thumb);
      img.alt = item.thumbAlt || item.title;
      stage.appendChild(img);

      const note = document.createElement("div");
      note.className = "stage-note";
      note.textContent =
        "Vista previa placeholder. Pegá un link de YouTube o Vimeo en data/cases.js (campo videoUrl) para reproducir acá.";
      stage.appendChild(note);
    }

    const extWrap = document.getElementById("case-external-wrap");
    const extLink = document.getElementById("case-external-link");
    const extUrl = normalizeExternalUrl(item.externalUrl);
    if (extUrl) {
      extWrap.hidden = false;
      extLink.href = extUrl;
    } else {
      extWrap.hidden = true;
      extLink.href = "#";
    }

    setUrlParam("project", item.slug);
    if (!caseModal.open || caseModal.classList.contains("is-closing")) {
      openDialogAnimated(caseModal);
    }
    const body = caseModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
  }

  function closeCaseModal() {
    if (!caseModal) return;
    setUrlParam("project", null);
    closeDialogAnimated(caseModal, () => {
      const stage = document.getElementById("case-stage");
      if (stage) stage.innerHTML = ""; // Detener reproduccion al terminar animacion
    });
  }

  function openProjectBySlug(slug) {
    const idx = getAllCases().findIndex((c) => c.slug === slug);
    if (idx >= 0) renderCaseModal(idx);
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-project]");
    if (trigger) {
      openProjectBySlug(trigger.dataset.project);
    }
  });

  if (caseModal) {
    document.getElementById("case-close")?.addEventListener("click", closeCaseModal);
    casePrevBtn?.addEventListener("click", () => {
      if (currentCaseIndex > 0) renderCaseModal(currentCaseIndex - 1);
    });
    caseNextBtn?.addEventListener("click", () => {
      if (currentCaseIndex < getAllCases().length - 1) renderCaseModal(currentCaseIndex + 1);
    });

    caseModal.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeCaseModal();
    });
    caseModal.addEventListener("click", (e) => {
      if (e.target === caseModal) closeCaseModal();
    });
  }

  // 8. Galeria de albumes (<dialog id="photo-modal">) y visor individual (<dialog id="lightbox-modal">)
  const albumGalleryEl = document.getElementById("album-gallery");
  const photoPrevBtn = document.getElementById("photo-prev");
  const photoNextBtn = document.getElementById("photo-next");
  const photoBodyEl = document.getElementById("photo-modal-body");

  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxPrevBtn = document.getElementById("lightbox-prev");
  const lightboxNextBtn = document.getElementById("lightbox-next");

  let activeAlbumIndex = -1;
  let activePhotoIdx = 0;

  function activeAlbum() {
    return DATA.photoSeries[activeAlbumIndex] || null;
  }

  function renderLightbox(idx) {
    const album = activeAlbum();
    if (!album || !album.images.length || !lightboxModal) return;
    const maxIdx = album.images.length - 1;
    activePhotoIdx = Math.min(Math.max(idx, 0), maxIdx);
    const frame = album.images[activePhotoIdx];

    if (lightboxImg) {
      lightboxImg.src = resolveMedia(frame.src);
      lightboxImg.alt = frame.caption || album.title;
    }
    if (lightboxPrevBtn) lightboxPrevBtn.disabled = activePhotoIdx <= 0;
    if (lightboxNextBtn) lightboxNextBtn.disabled = activePhotoIdx >= maxIdx;

    if (!lightboxModal.open || lightboxModal.classList.contains("is-closing")) {
      openDialogAnimated(lightboxModal);
    }
  }

  function closeLightbox() {
    closeDialogAnimated(lightboxModal);
  }

  let albumLayoutRaf = 0;

  function layoutAlbumGallery() {
    if (!albumGalleryEl) return;
    const containerWidth = albumGalleryEl.clientWidth;
    if (containerWidth < 40) return;

    const items = Array.from(albumGalleryEl.querySelectorAll(".album-item"));
    if (!items.length) return;

    const gap = 12;
    let targetH = 260;
    let maxH = 380;
    if (containerWidth < 460) {
      targetH = 165;
      maxH = 270;
    } else if (containerWidth < 700) {
      targetH = 210;
      maxH = 320;
    }

    const entries = items.map((el) => {
      const im = el.querySelector("img");
      let ratio = 1.33;
      if (im && im.naturalWidth > 0 && im.naturalHeight > 0) {
        ratio = Math.min(Math.max(im.naturalWidth / im.naturalHeight, 0.35), 3.5);
      }
      return { el, ratio };
    });

    const rows = [];
    let currentRow = [];
    let ratioSum = 0;

    for (const entry of entries) {
      currentRow.push(entry);
      ratioSum += entry.ratio;

      const totalGaps = gap * (currentRow.length - 1);
      const rowWidthAtTarget = ratioSum * targetH + totalGaps;

      if (rowWidthAtTarget >= containerWidth * 0.92) {
        const hWith = (containerWidth - totalGaps) / ratioSum;
        if (currentRow.length > 1 && hWith < targetH * 0.72) {
          const popped = currentRow.pop();
          const prevRatioSum = ratioSum - popped.ratio;
          rows.push({ items: currentRow, ratioSum: prevRatioSum, justify: true });
          currentRow = [popped];
          ratioSum = popped.ratio;
        } else {
          rows.push({ items: currentRow, ratioSum, justify: true });
          currentRow = [];
          ratioSum = 0;
        }
      }
    }

    if (currentRow.length) {
      const totalGaps = gap * (currentRow.length - 1);
      const naturalW = ratioSum * targetH + totalGaps;
      const justifyLast = naturalW >= containerWidth * 0.68;
      rows.push({ items: currentRow, ratioSum, justify: justifyLast });
    }

    rows.forEach((row) => {
      const totalGaps = gap * (row.items.length - 1);
      const availW = Math.max(80, containerWidth - totalGaps);
      const uncappedH = availW / row.ratioSum;
      const isFlush = row.justify && uncappedH <= maxH;
      const rowH = row.justify
        ? Math.min(maxH, uncappedH)
        : Math.min(targetH, uncappedH);
      const roundedH = Math.max(90, Math.round(rowH));

      let usedW = 0;
      row.items.forEach((entry, idx) => {
        const isLast = idx === row.items.length - 1;
        let w = Math.max(56, Math.round(entry.ratio * rowH));
        if (isFlush && isLast) {
          w = Math.max(56, availW - usedW);
        } else if (usedW + w > availW) {
          w = Math.max(56, availW - usedW);
        }
        usedW += w;
        entry.el.style.width = `${w}px`;
        entry.el.style.height = `${roundedH}px`;
      });
    });
  }

  function scheduleAlbumLayout() {
    if (albumLayoutRaf) return;
    albumLayoutRaf = requestAnimationFrame(() => {
      albumLayoutRaf = 0;
      layoutAlbumGallery();
    });
  }

  if (typeof ResizeObserver !== "undefined" && albumGalleryEl) {
    new ResizeObserver(scheduleAlbumLayout).observe(albumGalleryEl);
  }
  window.addEventListener("resize", scheduleAlbumLayout);

  function renderAlbumModal(index) {
    const maxAlbum = DATA.photoSeries.length - 1;
    const clamped = Math.min(Math.max(index, 0), maxAlbum);
    const album = DATA.photoSeries[clamped];
    if (!album || !photoModal) return;
    activeAlbumIndex = clamped;

    const total = String((album.images || []).length).padStart(2, "0");
    document.getElementById("photo-eyebrow").textContent =
      `${album.code} · ${album.category} · ${album.year} · ${total} FOTOS`;
    document.getElementById("photo-modal-title").textContent = album.title;
    document.getElementById("photo-modal-desc").textContent = album.description;
    document.getElementById("photo-modal-specs").textContent = album.specs || "";

    if (photoPrevBtn) photoPrevBtn.disabled = activeAlbumIndex <= 0;
    if (photoNextBtn) photoNextBtn.disabled = activeAlbumIndex >= maxAlbum;

    if (albumGalleryEl) {
      albumGalleryEl.innerHTML = "";
      (album.images || []).forEach((imgObj, i) => {
        const itemBtn = document.createElement("button");
        itemBtn.type = "button";
        itemBtn.className = "album-item";
        itemBtn.setAttribute("aria-label", `Abrir foto ${i + 1} de ${album.title}`);

        const im = document.createElement("img");
        im.decoding = "async";
        im.addEventListener("load", scheduleAlbumLayout);
        im.addEventListener("error", scheduleAlbumLayout);
        im.src = resolveMedia(imgObj.src);
        im.alt = imgObj.caption || album.title;
        itemBtn.appendChild(im);

        itemBtn.addEventListener("click", () => renderLightbox(i));
        albumGalleryEl.appendChild(itemBtn);
      });
    }

    setUrlParam("album", album.slug);
    setUrlParam("serie", null);
    if (!photoModal.open || photoModal.classList.contains("is-closing")) {
      openDialogAnimated(photoModal);
    }
    if (photoBodyEl) photoBodyEl.scrollTop = 0;
    scheduleAlbumLayout();
  }

  function openPhotoSerie(slug) {
    const idx = DATA.photoSeries.findIndex((s) => s.slug === slug);
    if (idx >= 0) renderAlbumModal(idx);
  }

  function closePhotoModal() {
    if (lightboxModal?.open) closeLightbox();
    if (!photoModal) return;
    setUrlParam("album", null);
    setUrlParam("serie", null);
    closeDialogAnimated(photoModal);
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-serie]");
    if (trigger) openPhotoSerie(trigger.dataset.serie);
  });

  if (photoModal) {
    document.getElementById("photo-close")?.addEventListener("click", closePhotoModal);
    photoPrevBtn?.addEventListener("click", () => {
      if (activeAlbumIndex > 0) renderAlbumModal(activeAlbumIndex - 1);
    });
    photoNextBtn?.addEventListener("click", () => {
      if (activeAlbumIndex < DATA.photoSeries.length - 1) renderAlbumModal(activeAlbumIndex + 1);
    });
    photoModal.addEventListener("cancel", (e) => {
      e.preventDefault();
      closePhotoModal();
    });
    photoModal.addEventListener("click", (e) => {
      if (e.target === photoModal) closePhotoModal();
    });
  }

  if (lightboxModal) {
    document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
    lightboxPrevBtn?.addEventListener("click", () => {
      if (activePhotoIdx > 0) renderLightbox(activePhotoIdx - 1);
    });
    lightboxNextBtn?.addEventListener("click", () => {
      const album = activeAlbum();
      if (album && activePhotoIdx < album.images.length - 1) renderLightbox(activePhotoIdx + 1);
    });
    lightboxModal.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeLightbox();
    });
    lightboxModal.addEventListener("click", (e) => {
      if (e.target === lightboxModal) closeLightbox();
    });
  }

  // Navegacion con flechas dentro de los modales (con tope en albumes y fotos)
  document.addEventListener("keydown", (e) => {
    if (lightboxModal?.open) {
      const album = activeAlbum();
      if (e.key === "ArrowLeft" && activePhotoIdx > 0) {
        renderLightbox(activePhotoIdx - 1);
      } else if (e.key === "ArrowRight" && album && activePhotoIdx < album.images.length - 1) {
        renderLightbox(activePhotoIdx + 1);
      }
      return;
    }

    if (caseModal?.open) {
      if (e.key === "ArrowLeft" && currentCaseIndex > 0) {
        renderCaseModal(currentCaseIndex - 1);
      } else if (e.key === "ArrowRight" && currentCaseIndex < getAllCases().length - 1) {
        renderCaseModal(currentCaseIndex + 1);
      }
    } else if (photoModal?.open) {
      if (e.key === "ArrowLeft" && activeAlbumIndex > 0) {
        renderAlbumModal(activeAlbumIndex - 1);
      } else if (e.key === "ArrowRight" && activeAlbumIndex < DATA.photoSeries.length - 1) {
        renderAlbumModal(activeAlbumIndex + 1);
      }
    }
  });

  // 9. Receptor de vista previa en vivo desde /host/ (mismo origen)
  window.addEventListener("message", (e) => {
    if (e.origin !== window.location.origin) return;
    const msg = e.data;
    if (!msg || typeof msg !== "object") return;

    if (msg.type === "PORTFOLIO_PREVIEW" && msg.data) {
      const prevSlug = caseModal?.open ? getAllCases()[currentCaseIndex]?.slug : null;
      DATA = msg.data;
      previewMedia = msg.media || {};
      syncDomFromData();
      if (caseModal?.open && currentCaseIndex >= 0) {
        const nextIdx = prevSlug ? getAllCases().findIndex((c) => c.slug === prevSlug) : currentCaseIndex;
        if (nextIdx >= 0) renderCaseModal(nextIdx);
        else closeCaseModal();
      }
      if (photoModal?.open && activeAlbumIndex >= 0) {
        renderAlbumModal(activeAlbumIndex);
      }
      if (lightboxModal?.open && activePhotoIdx >= 0) {
        renderLightbox(activePhotoIdx);
      }
    } else if (msg.type === "PORTFOLIO_SET_THEME" && (msg.theme === "light" || msg.theme === "dark")) {
      root.setAttribute("data-theme", msg.theme);
      syncThemeButton();
    } else if (msg.type === "PORTFOLIO_SCROLL_TO" && msg.section) {
      const target = document.getElementById(msg.section);
      if (target && !target.hidden) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // Inicializar estado
  syncDomFromData();

  // Abrir modal directo si viene ?project=slug o ?album=slug (?serie=slug) en la URL
  const params = new URLSearchParams(window.location.search);
  const initialProject = params.get("project");
  const initialAlbum = params.get("album") || params.get("serie");
  if (initialProject) openProjectBySlug(initialProject);
  else if (initialAlbum) openPhotoSerie(initialAlbum);

  // Evitar cache viejo de GitHub Pages (max-age=600) recargando data/cases.js sin cache en segundo plano
  if (window.location.protocol !== "file:" && window.self === window.top) {
    const freshScript = document.createElement("script");
    freshScript.src = `data/cases.js?v=${Date.now()}`;
    freshScript.async = true;
    freshScript.onload = () => {
      freshScript.remove();
      if (!window.PORTFOLIO_DATA) return;
      const prevJson = JSON.stringify(DATA);
      const nextJson = JSON.stringify(window.PORTFOLIO_DATA);
      if (prevJson !== nextJson) {
        DATA = window.PORTFOLIO_DATA;
        syncDomFromData();
        if (initialProject && !caseModal?.open) openProjectBySlug(initialProject);
        else if (initialAlbum && !photoModal?.open) openPhotoSerie(initialAlbum);
      }
    };
    freshScript.onerror = () => freshScript.remove();
    document.head.appendChild(freshScript);
  }
})();
