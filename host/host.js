(() => {
  const BASE_DATA = window.PORTFOLIO_DATA;
  if (!BASE_DATA) return;

  const DRAFT_KEY = "ea-host-draft-v1";
  const LAST_PUBLISHED_KEY = "ea-host-last-published-v1";
  const GH_CFG_KEY = "ea-gh-cfg-v1";
  const GH_TOKEN_KEY = "ea-gh-token-v1";

  const ALL_FILTERS = [
    { key: "edicion", label: "Edición" },
    { key: "camara", label: "Cámara" },
    { key: "videoclip", label: "Videoclip" },
    { key: "documental", label: "Documental" },
    { key: "cortometraje", label: "Cortometraje" },
    { key: "pelicula", label: "Película" },
    { key: "eventos", label: "Eventos" }
  ];

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function slugify(str) {
    return String(str || "item")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item";
  }

  function detectVideoProvider(rawUrl) {
    if (!rawUrl || !rawUrl.trim()) return "Sin video (se muestra la miniatura)";
    try {
      const u = new URL(rawUrl.trim());
      const h = u.hostname.replace(/^www\./, "");
      if (h === "youtu.be" || h === "youtube.com" || h === "m.youtube.com") {
        return "✓ Link de YouTube válido";
      }
      if (h === "vimeo.com" || h === "player.vimeo.com") {
        return "✓ Link de Vimeo válido";
      }
      return "Usá un enlace de youtube.com, youtu.be o vimeo.com";
    } catch {
      return "URL incompleta o inválida";
    }
  }

  function isValidPortfolioData(parsed) {
    return Boolean(parsed && parsed.hero && Array.isArray(parsed.projects) && Array.isArray(parsed.photoSeries));
  }

  function decodeBase64Utf8(b64) {
    const clean = String(b64 || "").replace(/\s+/g, "");
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }

  function parseCasesJs(source) {
    const match = String(source || "").match(/window\.PORTFOLIO_DATA\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if (!match) return null;
    try {
      const parsed = JSON.parse(match[1]);
      return isValidPortfolioData(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function loadRecentPublished() {
    try {
      const raw = localStorage.getItem(LAST_PUBLISHED_KEY);
      if (!raw) return null;
      const entry = JSON.parse(raw);
      if (!entry || !isValidPortfolioData(entry.data)) return null;
      // Usar copia recien publicada durante 20 min para evitar que el cache CDN (max-age=600) muestre datos viejos
      if (Date.now() - Number(entry.savedAt || 0) < 20 * 60 * 1000) {
        return entry;
      }
    } catch {
      /* noop */
    }
    return null;
  }

  let baseData = clone(BASE_DATA);
  let hasUnsavedChanges = false;
  let livePollSeq = 0;

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidPortfolioData(parsed)) {
          hasUnsavedChanges = true;
          return parsed;
        }
      }
    } catch {
      /* Ignorar borrador invalido */
    }
    const recent = loadRecentPublished();
    if (recent) {
      baseData = clone(recent.data);
      return clone(recent.data);
    }
    return clone(baseData);
  }

  let state = loadInitialState();
  let selectedProjIdx = 0;
  let selectedAlbumIdx = 0;
  // Archivos subidos en sesion pendientes de commit: path -> { dataUrl, base64, sizeKb }
  const pendingFiles = new Map();
  // Cache de vistas previas ya publicadas en esta sesion (evita imagenes rotas mientras GitHub Pages compila)
  const sessionMediaCache = new Map();

  const statusEl = document.getElementById("host-status");
  const previewFrame = document.getElementById("preview-frame");
  const previewStage = document.getElementById("preview-stage");

  if (window.location.protocol === "file:") {
    const warn = document.getElementById("file-protocol-warning");
    if (warn) warn.hidden = false;
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  // Tema sincronizado con la vista previa
  const root = document.documentElement;
  const themeBtn = document.getElementById("host-theme-toggle");
  const mediaDark = window.matchMedia("(prefers-color-scheme: dark)");

  function effectiveTheme() {
    const attr = root.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return mediaDark.matches ? "dark" : "light";
  }

  function syncTheme() {
    const isDark = effectiveTheme() === "dark";
    themeBtn?.setAttribute("aria-pressed", String(isDark));
    try {
      previewFrame?.contentWindow?.postMessage(
        { type: "PORTFOLIO_SET_THEME", theme: isDark ? "dark" : "light" },
        window.location.origin
      );
    } catch {
      /* Ignorar si file:// */
    }
  }

  try {
    const storedTheme = localStorage.getItem("ea-theme");
    if (storedTheme === "light" || storedTheme === "dark") {
      root.setAttribute("data-theme", storedTheme);
    }
  } catch {
    /* noop */
  }
  syncTheme();

  themeBtn?.addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("ea-theme", next);
    } catch {
      /* noop */
    }
    syncTheme();
  });

  // Comunicacion en vivo con el iframe de vista previa
  let previewTimer = 0;
  function buildPreviewMediaMap() {
    const map = {};
    sessionMediaCache.forEach((dataUrl, relPath) => {
      map[relPath] = dataUrl;
    });
    pendingFiles.forEach((fileObj, relPath) => {
      map[relPath] = fileObj.dataUrl;
    });
    return map;
  }

  function sendPreviewNow() {
    try {
      if (!previewFrame?.contentWindow) return;
      previewFrame.contentWindow.postMessage(
        { type: "PORTFOLIO_PREVIEW", data: state, media: buildPreviewMediaMap() },
        window.location.origin
      );
    } catch {
      /* Ignorar si file:// */
    }
  }

  function markDirty() {
    hasUnsavedChanges = true;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
    } catch {
      /* noop */
    }
    setStatus("Cambios sin publicar");
    window.clearTimeout(previewTimer);
    previewTimer = window.setTimeout(sendPreviewNow, 40);
  }

  previewFrame?.addEventListener("load", () => {
    sendPreviewNow();
    syncTheme();
  });

  // Navegacion por pestanas
  const tabs = Array.from(document.querySelectorAll("#host-tabs .host-tab"));
  const panels = Array.from(document.querySelectorAll(".host-panel"));

  function switchTab(tabName) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === tabName)));
    panels.forEach((p) => {
      p.hidden = p.dataset.panel !== tabName;
    });
  }

  tabs.forEach((t) => {
    t.addEventListener("click", () => switchTab(t.dataset.tab));
  });

  document.querySelectorAll("[data-scroll-preview]").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        previewFrame?.contentWindow?.postMessage(
          { type: "PORTFOLIO_SCROLL_TO", section: btn.dataset.scrollPreview },
          window.location.origin
        );
      } catch {
        /* noop */
      }
    });
  });

  // Selector escritorio / celular en vista previa
  const btnPrevDesk = document.getElementById("btn-prev-desktop");
  const btnPrevMob = document.getElementById("btn-prev-mobile");
  function setPreviewDevice(device) {
    if (previewStage) previewStage.dataset.device = device;
    btnPrevDesk?.setAttribute("aria-pressed", String(device === "desktop"));
    btnPrevMob?.setAttribute("aria-pressed", String(device === "mobile"));
  }
  btnPrevDesk?.addEventListener("click", () => setPreviewDevice("desktop"));
  btnPrevMob?.addEventListener("click", () => setPreviewDevice("mobile"));

  // Compresion de imagenes a WebP en el navegador (max 1600px)
  function compressImageToWebP(file, maxSide = 1600, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagen no compatible."));
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);

          const dataUrl = canvas.toDataURL("image/webp", quality);
          const base64 = dataUrl.split(",")[1];
          const sizeKb = Math.round((base64.length * 3) / 4 / 1024);
          resolve({ dataUrl, base64, sizeKb });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function readBinaryAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
      reader.onload = () => {
        const dataUrl = reader.result;
        const base64 = String(dataUrl).split(",")[1] || "";
        const sizeKb = Math.round(file.size / 1024);
        resolve({ dataUrl, base64, sizeKb });
      };
      reader.readAsDataURL(file);
    });
  }

  function mediaSrcForEditor(relPath) {
    if (!relPath) return "";
    const pending = pendingFiles.get(relPath);
    if (pending) return pending.dataUrl;
    const cached = sessionMediaCache.get(relPath);
    if (cached) return cached;
    if (/^(https?:|data:|blob:|\/)/.test(relPath)) return relPath;
    return `../${relPath}`;
  }

  // ---- TAB 1: TEXTOS Y PERFIL ----
  function renderHeroAndProfileTab() {
    const h = state.hero;
    const p = state.profile;
    const n = state.notes || (state.notes = {});

    const bindVal = (id, get, set) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = get() || "";
      el.oninput = () => {
        set(el.value);
        markDirty();
      };
    };

    bindVal("inp-hero-eyebrow", () => h.eyebrow, (v) => (h.eyebrow = v));
    bindVal("inp-hero-name", () => h.name, (v) => (h.name = v));
    bindVal("inp-hero-lead", () => h.lead, (v) => (h.lead = v));
    bindVal("inp-profile-lead", () => p.lead, (v) => (p.lead = v));
    bindVal("inp-profile-body", () => p.body, (v) => (p.body = v));
    bindVal("inp-note-perfil", () => n.perfil, (v) => (n.perfil = v));

    const specsEl = document.getElementById("hero-specs-list");
    if (specsEl) {
      specsEl.innerHTML = "";
      (h.specs || []).forEach((sp) => {
        const row = document.createElement("div");
        row.className = "stack-row";
        const lbl = document.createElement("input");
        lbl.type = "text";
        lbl.value = sp.label || "";
        lbl.placeholder = "Título";
        lbl.oninput = () => {
          sp.label = lbl.value;
          markDirty();
        };
        const val = document.createElement("input");
        val.type = "text";
        val.value = sp.value || "";
        val.placeholder = "Contenido";
        val.oninput = () => {
          sp.value = val.value;
          markDirty();
        };
        row.append(lbl, val, document.createElement("span"));
        specsEl.appendChild(row);
      });
    }

    const toolsEl = document.getElementById("profile-tools-list");
    if (toolsEl) {
      toolsEl.innerHTML = "";
      (p.tools || []).forEach((rowObj, idx) => {
        const row = document.createElement("div");
        row.className = "stack-row";
        const lbl = document.createElement("input");
        lbl.type = "text";
        lbl.value = rowObj.label || "";
        lbl.placeholder = "Área";
        lbl.oninput = () => {
          rowObj.label = lbl.value;
          markDirty();
        };
        const val = document.createElement("input");
        val.type = "text";
        val.value = rowObj.value || "";
        val.placeholder = "Herramientas / detalle";
        val.oninput = () => {
          rowObj.value = val.value;
          markDirty();
        };
        const del = document.createElement("button");
        del.type = "button";
        del.className = "host-mini-btn host-danger";
        del.textContent = "✕";
        del.title = "Quitar fila";
        del.onclick = () => {
          p.tools.splice(idx, 1);
          renderHeroAndProfileTab();
          markDirty();
        };
        row.append(lbl, val, del);
        toolsEl.appendChild(row);
      });
    }
  }

  document.getElementById("btn-add-tool")?.addEventListener("click", () => {
    state.profile.tools.push({ label: "Nueva área", value: "Detalle..." });
    renderHeroAndProfileTab();
    markDirty();
  });

  // ---- TAB 2: CONTACTO Y CV ----
  function renderContactTab() {
    const c = state.contact;
    const bind = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = c[key] || "";
      el.oninput = () => {
        c[key] = el.value;
        markDirty();
      };
    };
    bind("inp-contact-headline", "headline");
    bind("inp-contact-copy", "copy");
    bind("inp-contact-email", "email");
    bind("inp-contact-instagram", "instagram");
    bind("inp-contact-youtube", "youtube");
    bind("inp-contact-linkedin", "linkedin");

    const cvPath = document.getElementById("cv-current-path");
    if (cvPath) cvPath.textContent = c.cv || "assets/cv-emi-amorosi.pdf";
  }

  document.getElementById("inp-cv-file")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const status = document.getElementById("cv-upload-status");
    try {
      const bin = await readBinaryAsBase64(file);
      const targetPath = "assets/cv-emi-amorosi.pdf";
      pendingFiles.set(targetPath, bin);
      state.contact.cv = targetPath;
      renderContactTab();
      if (status) status.textContent = `CV listo (${bin.sizeKb} KB). Tocá Publicar para subirlo.`;
      markDirty();
    } catch (err) {
      if (status) status.textContent = err.message;
    }
  });

  // ---- TAB 3: SHOWREEL ----
  function renderReelTab() {
    const r = state.showreel;
    const n = state.notes;
    const isVisible = r.visible !== false;

    const visToggle = document.getElementById("inp-reel-visible");
    const visHint = document.getElementById("reel-visible-hint");
    const fieldsWrap = document.getElementById("reel-fields");
    const scrollBtn = document.getElementById("btn-scroll-reel");

    const syncVisUi = (vis) => {
      if (visHint) {
        visHint.textContent = vis
          ? "Visible en el portafolio y en la barra superior."
          : "Oculta en el sitio y en la barra superior (podés volver a activarla cuando quieras).";
      }
      if (fieldsWrap) fieldsWrap.classList.toggle("is-dimmed", !vis);
      if (scrollBtn) scrollBtn.disabled = !vis;
    };

    if (visToggle) {
      visToggle.checked = isVisible;
      syncVisUi(isVisible);
      visToggle.onchange = () => {
        r.visible = visToggle.checked;
        syncVisUi(r.visible);
        markDirty();
      };
    }

    const bind = (id, get, set, extra) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = get() || "";
      el.oninput = () => {
        set(el.value);
        if (extra) extra(el.value);
        markDirty();
      };
    };

    bind("inp-note-reel", () => n.reel, (v) => (n.reel = v));
    bind("inp-reel-title", () => r.title, (v) => (r.title = v));
    bind("inp-reel-year", () => r.year, (v) => (r.year = v));
    bind("inp-reel-duration", () => r.duration, (v) => (r.duration = v));
    bind("inp-reel-role", () => r.role, (v) => (r.role = v));
    bind("inp-reel-process", () => r.process, (v) => (r.process = v));
    bind("inp-reel-result", () => r.result, (v) => (r.result = v));
    bind(
      "inp-reel-tools",
      () => (r.tools || []).join(", "),
      (v) => (r.tools = v.split(",").map((s) => s.trim()).filter(Boolean))
    );

    const videoHint = document.getElementById("reel-video-hint");
    if (videoHint) videoHint.textContent = detectVideoProvider(r.videoUrl);
    bind(
      "inp-reel-video",
      () => r.videoUrl,
      (v) => (r.videoUrl = v),
      (v) => {
        if (videoHint) videoHint.textContent = detectVideoProvider(v);
      }
    );

    const thumbPrev = document.getElementById("reel-thumb-preview");
    if (thumbPrev) thumbPrev.src = mediaSrcForEditor(r.thumb);
  }

  document.getElementById("inp-reel-thumb-file")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const webp = await compressImageToWebP(file, 1400, 0.85);
    const relPath = `assets/img/showreel-${Date.now()}.webp`;
    pendingFiles.set(relPath, webp);
    state.showreel.thumb = relPath;
    renderReelTab();
    markDirty();
  });

  // ---- TAB 4: TRABAJOS ----
  function renumberProjects() {
    state.projects.forEach((p, i) => {
      p.code = String(i + 1).padStart(2, "0");
    });
  }

  function renderProjectsTab() {
    const n = state.notes;
    const noteEl = document.getElementById("inp-note-trabajos");
    if (noteEl) {
      noteEl.value = n.trabajos || "";
      noteEl.oninput = () => {
        n.trabajos = noteEl.value;
        markDirty();
      };
    }

    const selector = document.getElementById("projects-selector");
    const card = document.getElementById("project-editor-card");
    if (!state.projects.length) {
      if (selector) selector.innerHTML = "<p class='host-help'>Todavía no hay trabajos cargados.</p>";
      if (card) card.hidden = true;
      return;
    }

    selectedProjIdx = Math.min(Math.max(selectedProjIdx, 0), state.projects.length - 1);
    if (card) card.hidden = false;

    if (selector) {
      selector.innerHTML = "";
      state.projects.forEach((p, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "item-pill";
        btn.textContent = `${p.code} · ${p.title.slice(0, 26)}`;
        if (idx === selectedProjIdx) btn.setAttribute("aria-current", "true");
        btn.onclick = () => {
          selectedProjIdx = idx;
          renderProjectsTab();
        };
        selector.appendChild(btn);
      });
    }

    const proj = state.projects[selectedProjIdx];
    document.getElementById("proj-editor-heading").textContent = `Trabajo ${proj.code}`;

    const bind = (id, get, set, extra) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = get() || "";
      el.oninput = () => {
        set(el.value);
        if (extra) extra(el.value);
        markDirty();
      };
    };

    bind("inp-proj-title", () => proj.title, (v) => {
      proj.title = v;
      const pill = selector?.children[selectedProjIdx];
      if (pill) pill.textContent = `${proj.code} · ${v.slice(0, 26)}`;
    });
    bind("inp-proj-genre", () => proj.genre, (v) => (proj.genre = v));
    bind("inp-proj-year", () => proj.year, (v) => (proj.year = v));
    bind("inp-proj-duration", () => proj.duration, (v) => (proj.duration = v));
    bind("inp-proj-role", () => proj.role, (v) => (proj.role = v));
    bind("inp-proj-client", () => proj.client, (v) => (proj.client = v));
    bind("inp-proj-process", () => proj.process, (v) => (proj.process = v));
    bind("inp-proj-result", () => proj.result, (v) => (proj.result = v));
    bind("inp-proj-external", () => proj.externalUrl, (v) => (proj.externalUrl = v));
    bind(
      "inp-proj-tools",
      () => (proj.tools || []).join(", "),
      (v) => (proj.tools = v.split(",").map((s) => s.trim()).filter(Boolean))
    );

    const hint = document.getElementById("proj-video-hint");
    if (hint) hint.textContent = detectVideoProvider(proj.videoUrl);
    bind(
      "inp-proj-video",
      () => proj.videoUrl,
      (v) => (proj.videoUrl = v),
      (v) => {
        if (hint) hint.textContent = detectVideoProvider(v);
      }
    );

    const checks = document.getElementById("proj-filters-checks");
    if (checks) {
      checks.innerHTML = "";
      ALL_FILTERS.forEach((f) => {
        const lbl = document.createElement("label");
        lbl.className = "check-pill";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = (proj.filters || []).includes(f.key);
        cb.onchange = () => {
          const set = new Set(proj.filters || []);
          if (cb.checked) set.add(f.key);
          else set.delete(f.key);
          proj.filters = Array.from(set);
          markDirty();
        };
        const sp = document.createElement("span");
        sp.textContent = f.label;
        lbl.append(cb, sp);
        checks.appendChild(lbl);
      });
    }

    const thumbPrev = document.getElementById("proj-thumb-preview");
    if (thumbPrev) thumbPrev.src = mediaSrcForEditor(proj.thumb);
  }

  document.getElementById("btn-add-project")?.addEventListener("click", () => {
    const n = state.projects.length + 1;
    state.projects.push({
      slug: `proyecto-${n}-${Date.now().toString(36)}`,
      code: String(n).padStart(2, "0"),
      title: "Nuevo proyecto audiovisual",
      genre: "Videoclip",
      year: "2026",
      duration: "03:00",
      role: "Edición · Cámara",
      filters: ["edicion", "videoclip"],
      thumb: "assets/placeholders/videoclip-01.svg",
      thumbAlt: "Fotograma del proyecto",
      videoUrl: "",
      client: "",
      process: "",
      tools: ["DaVinci Resolve"],
      result: "",
      externalUrl: ""
    });
    renumberProjects();
    selectedProjIdx = state.projects.length - 1;
    renderProjectsTab();
    markDirty();
  });

  document.getElementById("btn-proj-up")?.addEventListener("click", () => {
    if (selectedProjIdx <= 0) return;
    const tmp = state.projects[selectedProjIdx - 1];
    state.projects[selectedProjIdx - 1] = state.projects[selectedProjIdx];
    state.projects[selectedProjIdx] = tmp;
    selectedProjIdx -= 1;
    renumberProjects();
    renderProjectsTab();
    markDirty();
  });

  document.getElementById("btn-proj-down")?.addEventListener("click", () => {
    if (selectedProjIdx >= state.projects.length - 1) return;
    const tmp = state.projects[selectedProjIdx + 1];
    state.projects[selectedProjIdx + 1] = state.projects[selectedProjIdx];
    state.projects[selectedProjIdx] = tmp;
    selectedProjIdx += 1;
    renumberProjects();
    renderProjectsTab();
    markDirty();
  });

  document.getElementById("btn-proj-del")?.addEventListener("click", () => {
    if (state.projects.length <= 1) return;
    state.projects.splice(selectedProjIdx, 1);
    renumberProjects();
    selectedProjIdx = Math.max(0, selectedProjIdx - 1);
    renderProjectsTab();
    markDirty();
  });

  document.getElementById("inp-proj-thumb-file")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const proj = state.projects[selectedProjIdx];
    if (!proj) return;
    const webp = await compressImageToWebP(file, 1280, 0.84);
    const relPath = `assets/img/${slugify(proj.slug)}-${Date.now().toString(36)}.webp`;
    pendingFiles.set(relPath, webp);
    proj.thumb = relPath;
    renderProjectsTab();
    markDirty();
  });

  // ---- TAB 5: ALBUMES DE FOTOGRAFIA ----
  function renumberAlbums() {
    state.photoSeries.forEach((a, i) => {
      a.code = `ÁLBUM ${String(i + 1).padStart(2, "0")}`;
    });
  }

  function renderAlbumsTab() {
    const n = state.notes;
    const noteEl = document.getElementById("inp-note-fotografia");
    if (noteEl) {
      noteEl.value = n.fotografia || "";
      noteEl.oninput = () => {
        n.fotografia = noteEl.value;
        markDirty();
      };
    }

    const selector = document.getElementById("albums-selector");
    const card = document.getElementById("album-editor-card");
    if (!state.photoSeries.length) {
      if (selector) selector.innerHTML = "<p class='host-help'>No hay álbumes creados.</p>";
      if (card) card.hidden = true;
      return;
    }

    selectedAlbumIdx = Math.min(Math.max(selectedAlbumIdx, 0), state.photoSeries.length - 1);
    if (card) card.hidden = false;

    if (selector) {
      selector.innerHTML = "";
      state.photoSeries.forEach((a, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "item-pill";
        btn.textContent = `${a.code} · ${a.title.slice(0, 22)}`;
        if (idx === selectedAlbumIdx) btn.setAttribute("aria-current", "true");
        btn.onclick = () => {
          selectedAlbumIdx = idx;
          renderAlbumsTab();
        };
        selector.appendChild(btn);
      });
    }

    const album = state.photoSeries[selectedAlbumIdx];
    document.getElementById("album-editor-heading").textContent = album.code;

    const bind = (id, get, set) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = get() || "";
      el.oninput = () => {
        set(el.value);
        markDirty();
      };
    };

    bind("inp-album-title", () => album.title, (v) => {
      album.title = v;
      const pill = selector?.children[selectedAlbumIdx];
      if (pill) pill.textContent = `${album.code} · ${v.slice(0, 22)}`;
    });
    bind("inp-album-category", () => album.category, (v) => (album.category = v));
    bind("inp-album-year", () => album.year, (v) => (album.year = v));
    bind("inp-album-specs", () => album.specs, (v) => (album.specs = v));
    bind("inp-album-desc", () => album.description, (v) => (album.description = v));

    const aspectSel = document.getElementById("inp-album-aspect");
    if (aspectSel) {
      aspectSel.value = album.aspect || "3/2";
      aspectSel.onchange = () => {
        album.aspect = aspectSel.value;
        markDirty();
      };
    }

    const photosList = document.getElementById("album-photos-list");
    if (photosList) {
      photosList.innerHTML = "";
      (album.images || []).forEach((imgObj, i) => {
        const tile = document.createElement("div");
        tile.className = "album-photo-tile";

        const im = document.createElement("img");
        im.src = mediaSrcForEditor(imgObj.src);
        im.alt = imgObj.caption || "";

        const act = document.createElement("div");
        act.className = "album-photo-actions";

        const isCover = album.cover === imgObj.src;
        const coverBtn = document.createElement("button");
        coverBtn.type = "button";
        coverBtn.className = "host-mini-btn";
        coverBtn.textContent = isCover ? "Portada ✓" : "Usar portada";
        if (isCover) coverBtn.setAttribute("aria-pressed", "true");
        coverBtn.onclick = () => {
          album.cover = imgObj.src;
          renderAlbumsTab();
          markDirty();
        };

        const leftBtn = document.createElement("button");
        leftBtn.type = "button";
        leftBtn.className = "host-mini-btn";
        leftBtn.textContent = "←";
        leftBtn.disabled = i === 0;
        leftBtn.onclick = () => {
          const t = album.images[i - 1];
          album.images[i - 1] = album.images[i];
          album.images[i] = t;
          renderAlbumsTab();
          markDirty();
        };

        const rightBtn = document.createElement("button");
        rightBtn.type = "button";
        rightBtn.className = "host-mini-btn";
        rightBtn.textContent = "→";
        rightBtn.disabled = i === album.images.length - 1;
        rightBtn.onclick = () => {
          const t = album.images[i + 1];
          album.images[i + 1] = album.images[i];
          album.images[i] = t;
          renderAlbumsTab();
          markDirty();
        };

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "host-mini-btn host-danger";
        delBtn.textContent = "✕";
        delBtn.onclick = () => {
          const removed = album.images.splice(i, 1)[0];
          if (removed && album.cover === removed.src && album.images[0]) {
            album.cover = album.images[0].src;
          }
          renderAlbumsTab();
          markDirty();
        };

        act.append(coverBtn, leftBtn, rightBtn, delBtn);
        tile.append(im, act);
        photosList.appendChild(tile);
      });
    }
  }

  document.getElementById("btn-add-album")?.addEventListener("click", () => {
    const n = state.photoSeries.length + 1;
    state.photoSeries.push({
      slug: `album-${n}-${Date.now().toString(36)}`,
      code: `ÁLBUM ${String(n).padStart(2, "0")}`,
      title: "Nuevo álbum fotográfico",
      category: "Fotografía",
      year: "2026",
      specs: "Lightroom",
      cover: "assets/placeholders/foto-rodaje.svg",
      aspect: "3/2",
      description: "",
      images: [
        { src: "assets/placeholders/foto-rodaje.svg", caption: "" }
      ]
    });
    renumberAlbums();
    selectedAlbumIdx = state.photoSeries.length - 1;
    renderAlbumsTab();
    markDirty();
  });

  document.getElementById("btn-album-up")?.addEventListener("click", () => {
    if (selectedAlbumIdx <= 0) return;
    const tmp = state.photoSeries[selectedAlbumIdx - 1];
    state.photoSeries[selectedAlbumIdx - 1] = state.photoSeries[selectedAlbumIdx];
    state.photoSeries[selectedAlbumIdx] = tmp;
    selectedAlbumIdx -= 1;
    renumberAlbums();
    renderAlbumsTab();
    markDirty();
  });

  document.getElementById("btn-album-down")?.addEventListener("click", () => {
    if (selectedAlbumIdx >= state.photoSeries.length - 1) return;
    const tmp = state.photoSeries[selectedAlbumIdx + 1];
    state.photoSeries[selectedAlbumIdx + 1] = state.photoSeries[selectedAlbumIdx];
    state.photoSeries[selectedAlbumIdx] = tmp;
    selectedAlbumIdx += 1;
    renumberAlbums();
    renderAlbumsTab();
    markDirty();
  });

  document.getElementById("btn-album-del")?.addEventListener("click", () => {
    if (state.photoSeries.length <= 1) return;
    state.photoSeries.splice(selectedAlbumIdx, 1);
    renumberAlbums();
    selectedAlbumIdx = Math.max(0, selectedAlbumIdx - 1);
    renderAlbumsTab();
    markDirty();
  });

  document.getElementById("inp-album-photos-file")?.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    const album = state.photoSeries[selectedAlbumIdx];
    if (!files.length || !album) return;

    setStatus("Optimizando fotos a WebP...");
    for (let i = 0; i < files.length; i += 1) {
      const webp = await compressImageToWebP(files[i], 1600, 0.84);
      const relPath = `assets/img/${slugify(album.slug)}-${Date.now().toString(36)}-${i + 1}.webp`;
      pendingFiles.set(relPath, webp);
      album.images.push({ src: relPath, caption: "" });
      if (album.cover?.startsWith("assets/placeholders/") || !album.cover) {
        album.cover = relPath;
      }
    }
    e.target.value = "";
    renderAlbumsTab();
    markDirty();
  });

  // ---- EXPORTAR Y PUBLICAR EN GITHUB ----
  function serializeCasesJs(data) {
    return (
      "/**\n" +
      " * Datos del portafolio de Emi Amorosi (generado desde /host/).\n" +
      " */\n" +
      "window.PORTFOLIO_DATA = " +
      JSON.stringify(data, null, 2) +
      ";\n"
    );
  }

  document.getElementById("btn-download-js")?.addEventListener("click", () => {
    const blob = new Blob([serializeCasesJs(state)], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cases.js";
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Descargado cases.js");
  });

  // Autodeteccion y persistencia de config de GitHub
  const ownerInp = document.getElementById("inp-gh-owner");
  const repoInp = document.getElementById("inp-gh-repo");
  const branchInp = document.getElementById("inp-gh-branch");
  const baseInp = document.getElementById("inp-gh-base");
  const tokenInp = document.getElementById("inp-gh-token");
  const msgInp = document.getElementById("inp-gh-message");
  const publishLog = document.getElementById("publish-log");

  function inferGithubDefaults() {
    let owner = "";
    let repo = "";
    if (window.location.hostname.endsWith(".github.io")) {
      owner = window.location.hostname.split(".")[0];
      const parts = window.location.pathname.split("/").filter(Boolean);
      const hostIdx = parts.indexOf("host");
      repo = hostIdx > 0 ? parts[0] : `${owner}.github.io`;
    }
    return { owner, repo, branch: "main", base: "" };
  }

  function loadGithubConfig() {
    const inferred = inferGithubDefaults();
    let cfg = inferred;
    try {
      const saved = JSON.parse(localStorage.getItem(GH_CFG_KEY) || "null");
      if (saved) cfg = { ...inferred, ...saved };
      const tok = localStorage.getItem(GH_TOKEN_KEY) || "";
      if (tokenInp) tokenInp.value = tok;
    } catch {
      /* noop */
    }
    if (ownerInp) ownerInp.value = cfg.owner || "";
    if (repoInp) repoInp.value = cfg.repo || "";
    if (branchInp) branchInp.value = cfg.branch || "main";
    if (baseInp) baseInp.value = cfg.base || "";
  }

  function saveGithubConfig() {
    try {
      localStorage.setItem(
        GH_CFG_KEY,
        JSON.stringify({
          owner: ownerInp?.value.trim() || "",
          repo: repoInp?.value.trim() || "",
          branch: branchInp?.value.trim() || "main",
          base: baseInp?.value.trim().replace(/^\/+|\/+$/g, "") || ""
        })
      );
      localStorage.setItem(GH_TOKEN_KEY, tokenInp?.value.trim() || "");
    } catch {
      /* noop */
    }
  }

  [ownerInp, repoInp, branchInp, baseInp, tokenInp].forEach((el) => {
    el?.addEventListener("input", saveGithubConfig);
  });

  document.getElementById("btn-toggle-token")?.addEventListener("click", (e) => {
    if (!tokenInp) return;
    const show = tokenInp.type === "password";
    tokenInp.type = show ? "text" : "password";
    e.currentTarget.textContent = show ? "Ocultar" : "Ver";
  });

  async function ghRequest(path, token, options = {}) {
    const res = await fetch(`https://api.github.com${path}`, {
      cache: "no-store",
      ...options,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.message || `Error HTTP ${res.status}`);
    }
    return json;
  }

  function collectReferencedLocalPaths() {
    const refs = new Set();
    if (state.contact?.cv) refs.add(state.contact.cv);
    if (state.showreel?.thumb) refs.add(state.showreel.thumb);
    (state.projects || []).forEach((p) => {
      if (p.thumb) refs.add(p.thumb);
    });
    (state.photoSeries || []).forEach((a) => {
      if (a.cover) refs.add(a.cover);
      (a.images || []).forEach((im) => {
        if (im.src) refs.add(im.src);
      });
    });
    return refs;
  }

  async function testGithubConnection() {
    const owner = ownerInp?.value.trim();
    const repo = repoInp?.value.trim();
    const branch = branchInp?.value.trim() || "main";
    const token = tokenInp?.value.trim();
    if (!owner || !repo || !token) {
      if (publishLog) publishLog.textContent = "Completá Usuario, Repositorio y Token antes de probar.";
      return;
    }
    if (publishLog) publishLog.textContent = "Probando conexión con GitHub...";
    try {
      const ref = await ghRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(branch)}`, token);
      if (publishLog) {
        publishLog.textContent = `✓ Conexión OK. Rama '${branch}' apunta a ${ref.object.sha.slice(0, 7)}.`;
      }
    } catch (err) {
      if (publishLog) publishLog.textContent = `Error: ${err.message}`;
    }
  }

  async function publishToGitHub() {
    const owner = ownerInp?.value.trim();
    const repo = repoInp?.value.trim();
    const branch = branchInp?.value.trim() || "main";
    const baseDir = (baseInp?.value.trim() || "").replace(/^\/+|\/+$/g, "");
    const token = tokenInp?.value.trim();
    const message = msgInp?.value.trim() || "Actualiza contenido desde /host";

    if (!owner || !repo || !token) {
      switchTab("publicar");
      if (publishLog) {
        publishLog.textContent = "Configurá primero tu Usuario, Repositorio y Token de GitHub acá abajo.";
      }
      return;
    }

    const prefix = baseDir ? `${baseDir}/` : "";
    const repoBase = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

    try {
      setStatus("Publicando...");
      if (publishLog) publishLog.textContent = "1/4 Leyendo estado actual del repositorio...";

      const refData = await ghRequest(`${repoBase}/git/ref/heads/${encodeURIComponent(branch)}`, token);
      const baseCommitSha = refData.object.sha;
      const commitData = await ghRequest(`${repoBase}/git/commits/${baseCommitSha}`, token);
      const baseTreeSha = commitData.tree.sha;

      const treeEntries = [];
      const referenced = collectReferencedLocalPaths();

      // Subir solo archivos pendientes que realmente quedaron referenciados
      const toUpload = Array.from(pendingFiles.entries()).filter(([rel]) => referenced.has(rel));
      if (publishLog && toUpload.length) {
        publishLog.textContent = `2/4 Subiendo ${toUpload.length} archivo(s) optimizado(s)...`;
      }

      for (const [relPath, fileObj] of toUpload) {
        const blob = await ghRequest(`${repoBase}/git/blobs`, token, {
          method: "POST",
          body: JSON.stringify({ content: fileObj.base64, encoding: "base64" })
        });
        treeEntries.push({
          path: `${prefix}${relPath}`,
          mode: "100644",
          type: "blob",
          sha: blob.sha
        });
      }

      if (publishLog) publishLog.textContent = "3/4 Guardando data/cases.js...";
      const jsBlob = await ghRequest(`${repoBase}/git/blobs`, token, {
        method: "POST",
        body: JSON.stringify({ content: serializeCasesJs(state), encoding: "utf-8" })
      });
      treeEntries.push({
        path: `${prefix}data/cases.js`,
        mode: "100644",
        type: "blob",
        sha: jsBlob.sha
      });

      if (publishLog) publishLog.textContent = "4/4 Creando commit en GitHub...";
      const newTree = await ghRequest(`${repoBase}/git/trees`, token, {
        method: "POST",
        body: JSON.stringify({ base_tree: baseTreeSha, tree: treeEntries })
      });
      const newCommit = await ghRequest(`${repoBase}/git/commits`, token, {
        method: "POST",
        body: JSON.stringify({ message, tree: newTree.sha, parents: [baseCommitSha] })
      });
      await ghRequest(`${repoBase}/git/refs/heads/${encodeURIComponent(branch)}`, token, {
        method: "PATCH",
        body: JSON.stringify({ sha: newCommit.sha })
      });

      // Conservar previews en memoria durante esta sesion mientras GitHub Pages compila
      pendingFiles.forEach((fileObj, relPath) => {
        if (fileObj?.dataUrl) sessionMediaCache.set(relPath, fileObj.dataUrl);
      });
      pendingFiles.clear();

      const publishedSnapshot = clone(state);
      const expectedJson = JSON.stringify(publishedSnapshot);
      const shortSha = newCommit.sha.slice(0, 7);
      baseData = publishedSnapshot;
      hasUnsavedChanges = false;
      try {
        localStorage.removeItem(DRAFT_KEY);
        localStorage.setItem(
          LAST_PUBLISHED_KEY,
          JSON.stringify({ sha: newCommit.sha, savedAt: Date.now(), data: publishedSnapshot })
        );
      } catch {
        /* noop */
      }
      setStatus("Guardado en GitHub ✓");
      if (publishLog) {
        publishLog.textContent = `✓ Guardado en GitHub (${shortSha}). Esperando que GitHub Pages compile el sitio (~30–60 s)...`;
      }
      waitForLiveDeploy(expectedJson, shortSha);
    } catch (err) {
      setStatus("Error al publicar");
      if (publishLog) publishLog.textContent = `Error: ${err.message}`;
    }
  }

  async function waitForLiveDeploy(expectedJson, shortSha) {
    if (window.location.protocol === "file:") return;
    const mySeq = ++livePollSeq;
    for (let attempt = 1; attempt <= 24; attempt += 1) {
      await new Promise((r) => window.setTimeout(r, 5000));
      if (mySeq !== livePollSeq) return;
      try {
        const res = await fetch(`../data/cases.js?v=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) continue;
        const parsed = parseCasesJs(await res.text());
        if (parsed && JSON.stringify(parsed) === expectedJson) {
          if (!hasUnsavedChanges) setStatus("Publicado y online ✓");
          if (publishLog) {
            publishLog.textContent = `✓ ¡Ya está online en tu portafolio! (commit ${shortSha}). Podés abrir o recargar el sitio.`;
          }
          return;
        }
      } catch {
        /* seguir intentando */
      }
    }
    if (mySeq === livePollSeq && publishLog) {
      publishLog.textContent = `✓ Guardado en GitHub (${shortSha}). GitHub Pages puede demorar un poco más en refrescar el caché; tus cambios están seguros en GitHub.`;
    }
  }

  function loadFreshScriptFallback() {
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = `../data/cases.js?v=${Date.now()}`;
      s.async = true;
      s.onload = () => {
        s.remove();
        resolve(isValidPortfolioData(window.PORTFOLIO_DATA) ? clone(window.PORTFOLIO_DATA) : null);
      };
      s.onerror = () => {
        s.remove();
        resolve(null);
      };
      document.head.appendChild(s);
    });
  }

  async function fetchLatestRemoteData() {
    const owner = ownerInp?.value.trim();
    const repo = repoInp?.value.trim();
    const branch = branchInp?.value.trim() || "main";
    const baseDir = (baseInp?.value.trim() || "").replace(/^\/+|\/+$/g, "");
    const token = tokenInp?.value.trim();

    // 1. Si hay token + repo configurados, leer directo de GitHub API (cero demora de CDN)
    if (owner && repo && token) {
      try {
        const prefix = baseDir ? `${baseDir}/` : "";
        const dataPath = `${prefix}data/cases.js`;
        const fileRes = await ghRequest(
          `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${dataPath}?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
          token
        );
        if (fileRes && fileRes.content) {
          const decoded = decodeBase64Utf8(fileRes.content);
          const parsed = parseCasesJs(decoded);
          if (parsed) return { data: parsed, source: "github" };
        }
      } catch {
        /* continuar con fallback HTTP */
      }
    }

    // 2. Fallback: leer ../data/cases.js sin cache del navegador
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch(`../data/cases.js?v=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const parsed = parseCasesJs(await res.text());
          if (parsed) return { data: parsed, source: "site" };
        }
      } catch {
        /* continuar con fallback script */
      }
      const scriptData = await loadFreshScriptFallback();
      if (scriptData) return { data: scriptData, source: "site" };
    }
    return null;
  }

  async function syncRemoteOnStartup(forceReplace = false) {
    const remote = await fetchLatestRemoteData();
    if (!remote) return;

    // Si hay una publicacion muy reciente y el CDN todavia sirve una copia vieja, no pisar con datos viejos
    const recent = loadRecentPublished();
    if (
      !forceReplace &&
      remote.source !== "github" &&
      recent &&
      JSON.stringify(remote.data) !== JSON.stringify(recent.data)
    ) {
      return;
    }

    baseData = clone(remote.data);
    if (remote.source === "github") {
      try {
        localStorage.setItem(
          LAST_PUBLISHED_KEY,
          JSON.stringify({ sha: "sync", savedAt: Date.now(), data: baseData })
        );
      } catch {
        /* noop */
      }
    }

    if (forceReplace || (!hasUnsavedChanges && !localStorage.getItem(DRAFT_KEY))) {
      state = clone(baseData);
      selectedProjIdx = Math.min(selectedProjIdx, Math.max(0, state.projects.length - 1));
      selectedAlbumIdx = Math.min(selectedAlbumIdx, Math.max(0, state.photoSeries.length - 1));
      renderAllTabs();
      sendPreviewNow();
      setStatus(remote.source === "github" ? "Sincronizado con GitHub ✓" : "Listo");
    }
  }

  document.getElementById("btn-test-gh")?.addEventListener("click", testGithubConnection);
  document.getElementById("btn-publish-main")?.addEventListener("click", publishToGitHub);
  document.getElementById("btn-publish-top")?.addEventListener("click", publishToGitHub);

  document.getElementById("btn-reset-draft")?.addEventListener("click", async () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* noop */
    }
    pendingFiles.clear();
    hasUnsavedChanges = false;
    state = clone(baseData);
    renderAllTabs();
    sendPreviewNow();
    setStatus("Borrador descartado");
    if (publishLog) publishLog.textContent = "Se restauró la última versión publicada.";
    await syncRemoteOnStartup(true);
  });

  function renderAllTabs() {
    renderHeroAndProfileTab();
    renderContactTab();
    renderReelTab();
    renderProjectsTab();
    renderAlbumsTab();
  }

  loadGithubConfig();
  renderAllTabs();
  if (localStorage.getItem(DRAFT_KEY)) {
    setStatus("Borrador local cargado");
  }
  syncRemoteOnStartup(false);
})();
