(() => {
  "use strict";

  const CARTAGO_CENTER = { lat: 4.7469, lng: -75.9119 };
  const MAX_AUDIO_SECONDS = 30;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 18; // r = 18
  const OFFLINE_QUEUE_KEY = "yaguarundi_offline_queue_v1";
  const SEEN_REPLIES_KEY = "yaguarundi_seen_authority_replies_v1";
  const POLL_INTERVAL_MS = 10000;

  const CATEGORY_SVGS = {
    fauna: `<svg viewBox="0 0 32 32" fill="none"><path d="M8.5 11.5C7.2 8 8.2 5.2 10.6 5.2c1.6 0 2.9 1.3 3.7 2.8a9 9 0 0 1 3.4 0c.8-1.5 2.1-2.8 3.7-2.8 2.4 0 3.4 2.8 2.1 6.3 1.5 1.8 2.2 4 2 6.4-.4 4.8-4.5 8.1-9.5 8.1s-9.1-3.3-9.5-8.1c-.2-2.4.5-4.6 2-6.4Z" fill="#F2A65A" stroke="#F5F4F1" stroke-width="1.3" stroke-linejoin="round"/><path d="M10.2 10.2c-.4-1.5-.1-2.6.7-2.6.7 0 1.4.8 1.9 1.7M21.8 10.2c.4-1.5.1-2.6-.7-2.6-.7 0-1.4.8-1.9 1.7" fill="#F5F4F1"/><circle cx="12.2" cy="15.8" r="2.1" fill="#153629"/><circle cx="19.8" cy="15.8" r="2.1" fill="#153629"/><circle cx="11.5" cy="15" r="0.75" fill="#F5F4F1"/><circle cx="19.1" cy="15" r="0.75" fill="#F5F4F1"/><ellipse cx="10.2" cy="18.6" rx="1.6" ry="0.9" fill="#F5F4F1" fill-opacity="0.7"/><ellipse cx="21.8" cy="18.6" rx="1.6" ry="0.9" fill="#F5F4F1" fill-opacity="0.7"/><path d="M14.6 18.6h2.8L16 20.3l-1.4-1.7Z" fill="#153629"/><path d="M14.4 21.4c.5.7 1.1.9 1.6.4.5.5 1.1.3 1.6-.4" stroke="#153629" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.2 17.5l2.8.3M6 19.8l2.8-.2M25.8 17.5l-2.8.3M26 19.8l-2.8-.2" stroke="#F5F4F1" stroke-width="1.2" stroke-linecap="round"/></svg>`,
    residuos: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 9h14l-1.4 15.5a2 2 0 0 1-2 1.8H10.4a2 2 0 0 1-2-1.8L7 9Z" fill="#F2A65A"/><path d="M5.5 7.5h17M11 4.5h6" stroke="#F5F4F1" stroke-width="2.2" stroke-linecap="round"/><path d="M12.5 14l2-2 2 2m-4.5 3.5l1.5 2.5h3l1.5-2.5" stroke="#153629" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 15.5c1.8-2 4.5-1.5 5 1 .4 2-1.2 4.2-3 5.5 2.5.8 3.5 3.2 2.8 5-.6 1.5-2.5 2-4.8 2s-4-.5-4.5-2c-.5-1.5.5-3.8 2.5-4.8" fill="#F5F4F1"/><circle cx="7.5" cy="24.5" r="2.2" fill="#F5F4F1"/><circle cx="7.5" cy="24.5" r=".9" fill="#153629"/></svg>`,
    vertimiento: `<svg viewBox="0 0 32 32" fill="none"><rect x="3" y="6" width="11" height="8" rx="2" fill="#F2A65A"/><ellipse cx="14" cy="10" rx="2.5" ry="4" fill="#F5F4F1" stroke="#F2A65A" stroke-width="1.5"/><path d="M14 9c3.5 0 5.5 3.5 5.8 10.5M12.5 12c2.5 0 4 2.8 4.2 7.5" stroke="#F5F4F1" stroke-width="2.2" stroke-linecap="round"/><path d="M24.5 7.5s3.5 4.2 3.5 6.5a3.5 3.5 0 0 1-7 0c0-2.3 3.5-6.5 3.5-6.5Z" fill="#F5F4F1"/><path d="M4 23.5c2.5-1.6 5-1.6 7.5 0s5 1.6 7.5 0 5-1.6 7.5 0M6 27.5c2.5-1.4 5-1.4 7.5 0s5 1.4 7.5 0 5-1.4 6.5 0" stroke="#F5F4F1" stroke-width="2" stroke-linecap="round"/></svg>`,
    arbolado: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 3.5a7.5 7.5 0 0 0-7.1 9.8A5.5 5.5 0 0 0 10 24h12a5.5 5.5 0 0 0 1.1-10.7A7.5 7.5 0 0 0 16 3.5Z" fill="#F2A65A"/><path d="M16 15.5v13M16 20l-4-3.2M16 18.5l4-2.8" stroke="#153629" stroke-width="2.4" stroke-linecap="round"/><path d="M16 15.5v13" stroke="#F5F4F1" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="6.5" cy="21" rx="2" ry="1" transform="rotate(-25 6.5 21)" fill="#F5F4F1"/><ellipse cx="25.5" cy="19" rx="2" ry="1" transform="rotate(20 25.5 19)" fill="#F5F4F1"/></svg>`,
    emergencia: `<svg viewBox="0 0 32 32" fill="none"><path d="M15 4 3.5 25.5a1.5 1.5 0 0 0 1.3 2.2h20.4a1.5 1.5 0 0 0 1.3-2.2L15 4Z" fill="#F5F4F1" stroke="#F2A65A" stroke-width="2.4"/><path d="M15 11.5c2.2 2.5 3.6 4.6 3.6 6.8a3.6 3.6 0 1 1-7.2 0c0-2.2 1.4-4.3 3.6-6.8Z" fill="#F2A65A"/><path d="M27.5 7.5v7" stroke="#F5F4F1" stroke-width="2.4" stroke-linecap="round"/><circle cx="27.5" cy="18" r="1.4" fill="#F2A65A"/></svg>`
  };

  const CATEGORY_META = {
    fauna: { label: "Fauna", icon: "🐆", svg: CATEGORY_SVGS.fauna, color: "#153629" },
    residuos: { label: "Residuos", icon: "🗑️", svg: CATEGORY_SVGS.residuos, color: "#153629" },
    vertimiento: { label: "Vertimiento", icon: "💧", svg: CATEGORY_SVGS.vertimiento, color: "#153629" },
    arbolado: { label: "Arbolado", icon: "🌳", svg: CATEGORY_SVGS.arbolado, color: "#153629" },
    emergencia: { label: "Emergencia", icon: "🔥", svg: CATEGORY_SVGS.emergencia, color: "#153629" }
  };

  const SEVERITY_META = {
    baja: { label: "Baja" },
    media: { label: "Media" },
    alta: { label: "Alta" },
    critica: { label: "Crítica" }
  };

  const CORRIDOR_COLORS = {
    bosque_seco: "#15803d",
    rio: "#0284c7",
    quebrada: "#0891b2",
    corredor_urbano: "#059669"
  };

  const state = {
    reports: [],
    corridorHealthIndex: 100,
    activeClusters: 0,
    totalReports: 0,
    stats: null,
    activeTab: "report",
    currentReport: null,
    resetConfirmPending: false,
    resetConfirmTimerId: null,
    isSyncingOffline: false,
    selectedLat: CARTAGO_CENTER.lat,
    selectedLng: CARTAGO_CENTER.lng,
    locationSource: "Cartago centro (respaldo)",
    photoFile: null,
    audioBlob: null,
    audioUrl: null,
    mediaRecorder: null,
    mediaStream: null,
    audioChunks: [],
    audioSeconds: 0,
    audioTimerId: null,
    speechRecognition: null,
    noteBeforeVoice: "",
    isPickingOnMap: false,
    pickerMarker: null,
    corridorsGeoJSON: null,
    corridorsLayer: null,
    markersLayer: null,
    map: null,
    isSpeaking: false,
    speechQueueId: 0,
    currentUtterance: null,
    autoSpokenIds: new Set(),
    followUpAdviceById: {},
    toastTimerId: null,
    seenReplyKeys: new Set(),
    unreadReplyCount: 0,
    pollTimerId: null,
    lastReportsSignature: "",
    pendingAlertReportId: null
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSafePhotoUrl(report) {
    const raw = String(report?.photoUrl || "").trim();
    if (!raw || !raw.startsWith("uploads/") || raw.includes("..")) return "";
    return raw;
  }

  function getFaunaSpeciesMeta(report) {
    const txt = `${report?.title || ""} ${report?.summary || ""} ${report?.formalDraft || ""}`;
    if (/zarig[uü]e|chucha|fara/i.test(txt)) {
      return {
        src: "assets/zariguella-thumb.jpg",
        badge: "🐾 Avistamiento de zarigüeya",
        desc: "Ilustración de zarigüeya registrada en el corredor."
      };
    }
    if (/iguana|lagart|reptil/i.test(txt)) {
      return {
        src: "assets/iguana-thumb.jpg",
        badge: "🦎 Avistamiento de iguana",
        desc: "Ilustración de iguana registrada en el corredor."
      };
    }
    if (/ave|p[aá]jaro|b[uú]ho|lechuza|garza|loro|guacamay|tuc[aá]n|halc[oó]n|[aá]guila|barranquero|motmot/i.test(txt)) {
      return {
        src: "assets/ave-thumb.jpg",
        badge: "🦜 Avistamiento de ave silvestre",
        desc: "Ilustración de ave silvestre registrada en el corredor."
      };
    }
    if (/serpiente|culebra|v[ií]bora|boa|coral/i.test(txt)) {
      return {
        src: "assets/serpiente-thumb.jpg",
        badge: "🐍 Avistamiento de serpiente",
        desc: "Ilustración de serpiente registrada en el corredor."
      };
    }
    return {
      src: "assets/yaguarundi-thumb.jpg",
      badge: "🐾 Avistamiento de fauna",
      desc: "Imagen pública del ejemplar registrado en el corredor."
    };
  }

  function getCategoryThumbnailMeta(report) {
    const safeUploaded = getSafePhotoUrl(report);
    const cat = report?.category;

    if (cat === "fauna") {
      const species = getFaunaSpeciesMeta(report);
      return {
        src: safeUploaded || species.src,
        badge: species.badge,
        desc: safeUploaded ? "Fotografía del ejemplar registrado en el corredor." : species.desc,
        ringClass: "thumb-fauna"
      };
    }
    if (cat === "residuos") {
      return {
        src: safeUploaded || "assets/residuos-thumb.jpg",
        badge: "🗑️ Residuos / Escombros",
        desc: "Evidencia visual del punto crítico reportado.",
        ringClass: "thumb-residuos"
      };
    }
    if (cat === "vertimiento") {
      return {
        src: safeUploaded || "assets/vertimiento-thumb.jpg",
        badge: "💧 Afectación hídrica",
        desc: "Registro visual de descarga o alteración en cauce.",
        ringClass: "thumb-vertimiento"
      };
    }
    if (cat === "arbolado") {
      return {
        src: safeUploaded || "assets/arbolado-thumb.jpg",
        badge: "🌳 Arbolado urbano",
        desc: "Estado de cobertura vegetal o rama reportada.",
        ringClass: "thumb-arbolado"
      };
    }
    if (cat === "emergencia") {
      const txt = `${report?.title || ""} ${report?.summary || ""}`;
      const isFlood = /inund|desbord|creciente|avalanch|desliz|derrumbe|río|rio|quebrada|agua/i.test(txt);
      return {
        src: safeUploaded || (isFlood ? "assets/inundacion-thumb.jpg" : "assets/incendio-thumb.jpg"),
        badge: isFlood ? "🌊 Emergencia por creciente / inundación" : "🔥 Emergencia por incendio",
        desc: isFlood
          ? "Alerta por desbordamiento o deslizamiento en corredor."
          : "Alerta por quema o incendio de cobertura vegetal.",
        ringClass: "thumb-emergencia"
      };
    }
    return null;
  }

  function showToast(message, options = {}) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    toast.classList.toggle("toast-interactive", Boolean(options.onClick));
    toast.onclick = options.onClick
      ? () => {
          toast.classList.add("hidden");
          toast.onclick = null;
          options.onClick();
        }
      : null;
    clearTimeout(state.toastTimerId);
    state.toastTimerId = setTimeout(() => {
      toast.classList.add("hidden");
      toast.onclick = null;
    }, options.duration || 3200);
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("es-CO", {
        dateStyle: "short",
        timeStyle: "short"
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function formatTimeShort(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("es-CO", {
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(iso));
    } catch {
      return "";
    }
  }

  function renderTimelineHtml(timeline) {
    if (!Array.isArray(timeline) || timeline.length === 0) return "";
    return timeline
      .map(
        (ev) => `
          <li class="timeline-item tl-${escapeHtml(ev.type || "created")}">
            <div class="timeline-meta">
              <span class="timeline-time">${escapeHtml(formatTimeShort(ev.timestamp))}</span>
              <span class="timeline-actor">${escapeHtml(ev.actor || "Sistema")}</span>
            </div>
            <div class="timeline-msg">${escapeHtml(ev.message || "")}</div>
          </li>
        `
      )
      .join("");
  }

  function buildMailtoHref(report) {
    const email = report.authority?.email || "";
    const cat = CATEGORY_META[report.category]?.label || report.category;
    const corridor = report.nearestCorridor?.name || "Cartago";
    const subject = `[Ojo del Yaguarundí] Reporte ${cat} (${report.severity}) - ${corridor}`;
    const bodyLines = [
      report.formalDraft || report.summary || "",
      "",
      "--- Detalles del reporte ciudadano ---",
      `ID: ${report.id}`,
      `Categoría: ${cat} | Severidad: ${report.severity}`,
      `Coordenadas: ${report.lat}, ${report.lng}`,
      `Corredor más cercano: ${corridor} (${report.nearestCorridor?.distanceMeters ?? "-"} m)`,
      `Cluster detectado (<400m): ${report.clusterDetected ? "Sí" : "No"}`
    ];
    return `mailto:${email.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
  }

  // ============ HEALTH BAR ============
  function renderHealthBar() {
    const score = Math.max(0, Math.min(100, Number(state.corridorHealthIndex) || 0));
    const activeCount = state.reports.filter((r) => r.status !== "Atendido").length;

    $("healthScore").textContent = String(score);
    $("activeReportsCount").textContent = String(activeCount);
    $("totalReportsCount").textContent = String(state.totalReports || state.reports.length);
    $("activeClustersCount").textContent = String(state.activeClusters);

    const clusterPill = $("clusterPill");
    clusterPill.classList.toggle("has-clusters", state.activeClusters > 0);

    const ring = $("healthRingFill");
    const offset = RING_CIRCUMFERENCE * (1 - score / 100);
    ring.style.strokeDasharray = String(RING_CIRCUMFERENCE.toFixed(2));
    ring.style.strokeDashoffset = String(offset.toFixed(2));

    let label = "Salud óptima";
    let strokeColor = "#34d399";
    if (score < 55) {
      label = "Estado crítico";
      strokeColor = "#f87171";
    } else if (score < 80) {
      label = "En alerta";
      strokeColor = "#fbbf24";
    }
    ring.style.stroke = strokeColor;
    $("healthLabel").textContent = label;
  }

  // ============ NAVIGATION ============
  function switchTab(tab) {
    state.activeTab = tab;
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;

    document.querySelectorAll(".mobile-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      const activeDesktopTab = tab === "seguimiento" ? "seguimiento" : "report";
      btn.classList.toggle("active", btn.dataset.tab === activeDesktopTab);
    });

    const workspaceGrid = $("workspaceGrid");
    const tabReport = $("tab-report");
    const tabMap = $("tab-map");
    const tabSeguimiento = $("tab-seguimiento");

    tabReport.classList.toggle("active-mobile", tab === "report");
    tabMap.classList.toggle("active-mobile", tab === "map");
    tabSeguimiento.classList.toggle("active-mobile", tab === "seguimiento");

    if (isDesktop) {
      const showSeguimiento = tab === "seguimiento";
      workspaceGrid.classList.toggle("hidden-desktop", showSeguimiento);
      tabSeguimiento.classList.toggle("hidden-desktop", !showSeguimiento);
    } else {
      workspaceGrid.classList.remove("hidden-desktop");
      tabSeguimiento.classList.remove("hidden-desktop");
    }

    if ((tab === "map" || isDesktop) && state.map) {
      setTimeout(() => state.map.invalidateSize(), 120);
    }

    if (tab === "seguimiento") {
      clearUnreadReplyBadge();
    }
  }

  // ============ GEOLOCATION ============
  function updateCoords(lat, lng, sourceLabel, isGpsSuccess = false) {
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return;

    state.selectedLat = Number(numLat.toFixed(6));
    state.selectedLng = Number(numLng.toFixed(6));
    state.locationSource = sourceLabel;

    $("latInput").value = String(state.selectedLat);
    $("lngInput").value = String(state.selectedLng);
    $("coordsDisplay").textContent = `${state.selectedLat.toFixed(5)}, ${state.selectedLng.toFixed(5)}`;
    $("locationSourceHint").textContent = sourceLabel;

    const badge = $("gpsStatusBadge");
    badge.textContent = isGpsSuccess ? "GPS activo" : sourceLabel.includes("mapa") ? "Pin en mapa" : "Respaldo Cartago";
    badge.classList.toggle("fallback", !isGpsSuccess && !sourceLabel.includes("mapa"));
  }

  function isNearCartago(lat, lng) {
    return Math.abs(lat - CARTAGO_CENTER.lat) <= 0.35 && Math.abs(lng - CARTAGO_CENTER.lng) <= 0.35;
  }

  function requestGeolocation(silent = false) {
    const badge = $("gpsStatusBadge");
    if (!navigator.geolocation) {
      updateCoords(CARTAGO_CENTER.lat, CARTAGO_CENTER.lng, "Cartago centro (sin GPS)", false);
      if (!silent) showToast("Tu navegador no soporta GPS; usando Cartago centro.");
      return;
    }

    badge.textContent = "Buscando GPS…";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (!isNearCartago(latitude, longitude)) {
          updateCoords(CARTAGO_CENTER.lat, CARTAGO_CENTER.lng, "Cartago centro (GPS fuera de zona)", false);
          if (!silent) {
            showToast("Tu dispositivo reportó ubicación fuera de Cartago; mapa centrado en Cartago.");
          }
          if (state.map && !state.isPickingOnMap) {
            state.map.setView([CARTAGO_CENTER.lat, CARTAGO_CENTER.lng], 13);
          }
          return;
        }
        updateCoords(latitude, longitude, "Capturado por GPS del dispositivo", true);
        if (!silent) showToast("Ubicación GPS actualizada.");
        if (state.map && !state.isPickingOnMap) {
          state.map.setView([state.selectedLat, state.selectedLng], 15);
        }
      },
      () => {
        updateCoords(CARTAGO_CENTER.lat, CARTAGO_CENTER.lng, "Cartago centro (respaldo GPS)", false);
        if (!silent) showToast("No se obtuvo permiso GPS; usando coordenadas de Cartago.");
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }

  // ============ PHOTO CAPTURE ============
  function setupPhotoInput() {
    const input = $("photoInput");
    const previewWrap = $("photoPreviewWrap");
    const previewImg = $("photoPreviewImg");
    const fileName = $("photoFileName");

    input.addEventListener("change", () => {
      const file = input.files?.[0] || null;
      if (!file) {
        clearPhoto();
        return;
      }
      state.photoFile = file;
      fileName.textContent = file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImg.src = e.target.result;
        previewWrap.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });

    $("clearPhotoBtn").addEventListener("click", clearPhoto);
  }

  function clearPhoto() {
    state.photoFile = null;
    $("photoInput").value = "";
    $("photoPreviewImg").removeAttribute("src");
    $("photoPreviewWrap").classList.add("hidden");
  }

  // ============ AUDIO RECORDER (15-30s) ============
  function formatSeconds(sec) {
    const s = Math.max(0, Math.min(MAX_AUDIO_SECONDS, sec));
    return `00:${String(s).padStart(2, "0")} / 00:${String(MAX_AUDIO_SECONDS).padStart(2, "0")}`;
  }

  function detectCategoryFromText(text) {
    const txt = String(text || "").toLowerCase();
    if (!txt.trim()) return null;
    if (/incend|fuego|quema|humo|desbord|creciente|inund|avalanch|desliz|derrumbe/.test(txt)) return "emergencia";
    if (/yaguarund|fauna|animal|zarig|iguana|ave|serpiente|perro|gato/.test(txt)) return "fauna";
    if (/vertim|agua|quebrada|rio|río|espuma|aceite|olor/.test(txt)) return "vertimiento";
    if (/árbol|arbol|tala|rama|poda|caída|caida/.test(txt)) return "arbolado";
    if (/residu|basura|escombr|plástic|plastic|bolsa/.test(txt)) return "residuos";
    return null;
  }

  function highlightPresetByCategory(category) {
    const chips = document.querySelectorAll(".chip[data-preset]");
    chips.forEach((chip) => {
      const label = chip.querySelector(".chip-lbl")?.textContent?.toLowerCase() || "";
      chip.classList.toggle("selected", Boolean(category) && label === category);
    });
  }

  function stopVoiceTranscription() {
    if (state.speechRecognition) {
      try {
        state.speechRecognition.stop();
      } catch {
        // ignorar si ya detuvo
      }
      state.speechRecognition = null;
    }
  }

  function startVoiceTranscription() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    stopVoiceTranscription();
    state.noteBeforeVoice = $("noteInput").value.trim();

    try {
      const rec = new SpeechRec();
      rec.lang = "es-CO";
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0]?.transcript || "";
        }
        const clean = transcript.trim();
        if (!clean) return;
        const combined = state.noteBeforeVoice ? `${state.noteBeforeVoice} ${clean}` : clean;
        $("noteInput").value = combined.slice(0, 500);
        const detected = detectCategoryFromText(combined);
        if (detected) highlightPresetByCategory(detected);
      };

      rec.onerror = () => {
        // Si no hay reconocimiento de voz disponible, MediaRecorder sigue grabando normal
      };

      rec.onend = () => {
        state.speechRecognition = null;
      };

      rec.start();
      state.speechRecognition = rec;
    } catch {
      state.speechRecognition = null;
    }
  }

  function stopMediaTracks() {
    if (state.mediaStream) {
      state.mediaStream.getTracks().forEach((t) => t.stop());
      state.mediaStream = null;
    }
  }

  async function toggleAudioRecording() {
    const btn = $("recordAudioBtn");
    if (state.mediaRecorder && state.mediaRecorder.state === "recording") {
      state.mediaRecorder.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      showToast("Grabación de audio no soportada en este navegador.");
      return;
    }

    try {
      clearAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.mediaStream = stream;
      state.audioChunks = [];
      state.audioSeconds = 0;

      let options = {};
      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        options = { mimeType: "audio/webm;codecs=opus" };
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        options = { mimeType: "audio/webm" };
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        options = { mimeType: "audio/mp4" };
      }

      const recorder = new MediaRecorder(stream, options);
      state.mediaRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          state.audioChunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        clearInterval(state.audioTimerId);
        state.audioTimerId = null;
        stopVoiceTranscription();
        btn.classList.remove("recording");
        $("audioBtnTitle").textContent = "Grabar audio";
        $("audioStatusText").textContent = "Audio listo para enviar";

        if (state.audioChunks.length > 0) {
          const mimeType = recorder.mimeType || "audio/webm";
          state.audioBlob = new Blob(state.audioChunks, { type: mimeType });
          state.audioUrl = URL.createObjectURL(state.audioBlob);
          $("audioPreviewPlayer").src = state.audioUrl;
          $("audioPreviewWrap").classList.remove("hidden");
        }
        stopMediaTracks();
      };

      recorder.start();
      startVoiceTranscription();
      btn.classList.add("recording");
      $("audioBtnTitle").textContent = "Detener grabación";
      $("audioStatusText").textContent = "Grabando y transcribiendo voz…";
      $("audioTimer").textContent = formatSeconds(0);

      state.audioTimerId = setInterval(() => {
        state.audioSeconds += 1;
        $("audioTimer").textContent = formatSeconds(state.audioSeconds);
        if (state.audioSeconds >= MAX_AUDIO_SECONDS && recorder.state === "recording") {
          recorder.stop();
          showToast("Se alcanzó el límite de 30 segundos.");
        }
      }, 1000);
    } catch {
      stopMediaTracks();
      showToast("No se pudo acceder al micrófono. Verifica los permisos.");
    }
  }

  function clearAudio() {
    clearInterval(state.audioTimerId);
    state.audioTimerId = null;
    stopVoiceTranscription();
    if (state.audioUrl) {
      URL.revokeObjectURL(state.audioUrl);
      state.audioUrl = null;
    }
    state.audioBlob = null;
    state.audioChunks = [];
    state.audioSeconds = 0;
    $("audioPreviewPlayer").removeAttribute("src");
    $("audioPreviewWrap").classList.add("hidden");
    $("audioTimer").textContent = formatSeconds(0);
    $("audioStatusText").textContent = "Máx. 30 segundos";
    $("audioBtnTitle").textContent = "Grabar audio";
    $("recordAudioBtn").classList.remove("recording");
  }

  // ============ SPEECH SYNTHESIS ============
  function stopSpeaking() {
    state.speechQueueId += 1;
    state.currentUtterance = null;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    state.isSpeaking = false;
    const btn = $("speakProtocolBtn");
    if (btn) {
      btn.classList.remove("speaking");
      $("speakProtocolLabel").textContent = "Escuchar protocolo";
    }
  }

  function pickFriendlySpanishVoice(voices) {
    if (!Array.isArray(voices) || voices.length === 0) return null;
    const spanish = voices.filter((v) => v.lang?.toLowerCase().startsWith("es"));
    if (spanish.length === 0) return null;

    const scoreVoice = (v) => {
      const name = (v.name || "").toLowerCase();
      const lang = (v.lang || "").toLowerCase();
      let score = 0;
      if (/natural|neural|online|google/.test(name)) score += 30;
      if (/salome|salomé|dalia|sabina|paloma|helena|laura|sofia|sofía|monica|mónica|camila|paulina|elena|carmen/.test(name)) {
        score += 25;
      }
      if (lang === "es-co") score += 20;
      else if (lang === "es-419" || lang === "es-mx") score += 12;
      else if (lang === "es-es") score += 8;
      if (/microsoft|compact/.test(name) && !/natural|online/.test(name)) score -= 5;
      return score;
    };

    return [...spanish].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
  }

  function getFirstSentence(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return "";
    const dotIdx = clean.indexOf(".");
    return dotIdx !== -1 ? clean.slice(0, dotIdx + 1) : `${clean}.`;
  }

  function buildFriendlyAdvice(rawProtocol, report, isFollowUp = false) {
    const clean = getFirstSentence(rawProtocol);
    if (!clean) return "";
    if (isFollowUp) {
      return `Gracias por avisar ese detalle. ${clean} Cuídate mucho.`;
    }
    const cat = report?.category;
    const intro =
      cat === "emergencia"
        ? "Atención, por favor cuídate mucho en la zona. Ten presente este consejo: "
        : "¡Qué buena acción reportar esto! Para cuidarte en el lugar, ten en cuenta este consejo: ";
    return `${intro}${clean} Cuídate mucho.`;
  }

  function splitSpeechChunks(fullText) {
    const parts = String(fullText || "")
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length > 0 ? parts : [fullText];
  }

  function speakText(text, { isAuto = false, report = null, isFollowUp = false } = {}) {
    if (!("speechSynthesis" in window)) {
      if (!isAuto) showToast("Tu navegador no soporta lectura por voz.");
      return;
    }

    if (state.isSpeaking) {
      if (!isAuto) stopSpeaking();
      return;
    }

    const spokenText = buildFriendlyAdvice(text, report, isFollowUp);
    if (!spokenText) return;

    const chunks = splitSpeechChunks(spokenText);
    const queueId = state.speechQueueId + 1;
    state.speechQueueId = queueId;

    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }

    const voices = window.speechSynthesis.getVoices();
    const preferred = pickFriendlySpanishVoice(voices);

    const speakNext = (idx) => {
      if (state.speechQueueId !== queueId || idx >= chunks.length) {
        if (state.speechQueueId === queueId) stopSpeaking();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[idx]);
      state.currentUtterance = utterance;

      if (preferred) {
        utterance.voice = preferred;
        utterance.lang = preferred.lang;
      } else {
        utterance.lang = "es-CO";
      }
      utterance.rate = 0.96;
      utterance.pitch = 1.06;
      utterance.volume = 1.0;

      utterance.onstart = () => {
        if (state.speechQueueId !== queueId) return;
        state.isSpeaking = true;
        $("speakProtocolBtn").classList.add("speaking");
        $("speakProtocolLabel").textContent = "Detener voz";
      };

      utterance.onend = () => {
        if (state.speechQueueId !== queueId) return;
        speakNext(idx + 1);
      };

      utterance.onerror = () => {
        if (state.speechQueueId !== queueId) return;
        stopSpeaking();
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        stopSpeaking();
      }
    };

    setTimeout(() => {
      if (state.speechQueueId === queueId) {
        speakNext(0);
      }
    }, 60);
  }

  // ============ WOW RESULT CARD ============
  function renderResultCard(report, scrollToCard = true) {
    stopSpeaking();
    state.currentReport = report;

    const catMeta = CATEGORY_META[report.category] || { label: report.category, icon: "🌿" };
    const sevMeta = SEVERITY_META[report.severity] || { label: report.severity };

    const caseBadge = $("resultCaseCodeBadge");
    if (report.caseCode) {
      caseBadge.textContent = report.caseCode;
      caseBadge.classList.remove("hidden");
    } else {
      caseBadge.classList.add("hidden");
    }

    const catBadge = $("resultCategoryBadge");
    catBadge.className = `badge badge-cat-${report.category}`;
    catBadge.innerHTML = `${catMeta.svg ? `<span class="badge-ico" aria-hidden="true">${catMeta.svg}</span>` : ""}<span>${escapeHtml(catMeta.label)}</span>`;

    const sevBadge = $("resultSeverityBadge");
    sevBadge.className = `badge badge-sev-${report.severity}`;
    sevBadge.textContent = `Severidad ${sevMeta.label}`;

    const clusterAlert = $("resultClusterAlert");
    clusterAlert.classList.toggle("hidden", !report.clusterDetected);
    if (report.clusterDetected) {
      const radius = report.clusterRadiusMeters || 400;
      const nearby = Number(report.clusterCount || 0);
      $("resultClusterTitle").textContent = `¡Alerta de Cluster Detectado (< ${radius} m)!`;
      $("resultClusterDesc").textContent =
        nearby > 0
          ? `Se detectaron ${nearby} reporte(s) activo(s) a menos de ${radius} m de este punto. Se recomienda intervención prioritaria.`
          : "Existen otros reportes activos muy cerca de este punto. Se recomienda intervención prioritaria.";
    }
    $("resultTitle").textContent = report.title || "Reporte ambiental";
    $("resultSummary").textContent = report.summary || "";

    const photoWrap = $("resultPhotoWrap");
    const photoImg = $("resultPhotoImg");
    const thumbMeta = getCategoryThumbnailMeta(report);
    photoWrap.classList.remove("thumb-fauna", "thumb-residuos", "thumb-vertimiento", "thumb-arbolado", "thumb-emergencia");
    if (thumbMeta) {
      photoImg.src = thumbMeta.src;
      photoWrap.classList.add(thumbMeta.ringClass);
      $("resultPhotoBadge").textContent = thumbMeta.badge;
      $("resultPhotoDesc").textContent = thumbMeta.desc;
      photoWrap.classList.remove("hidden");
    } else {
      photoImg.removeAttribute("src");
      photoWrap.classList.add("hidden");
    }

    $("resultCorridorName").textContent = report.nearestCorridor?.name || "Corredor Cartago";
    $("resultCorridorDist").textContent = String(report.nearestCorridor?.distanceMeters ?? "-");

    $("resultSafetyProtocol").textContent = report.safetyProtocol || "Mantén distancia segura del punto reportado.";

    const followUpBox = $("followUpBox");
    const followUpErr = $("followUpError");
    followUpErr.classList.add("hidden");
    $("followUpQuestionText").textContent =
      report.followUpQuestion ||
      "¿Deseas agregar algún detalle adicional o riesgo cercano (ej. fauna, cables o heridos)?";
    $("followUpAnswerInput").value = "";
    followUpBox.classList.remove("hidden");

    const adviceBox = $("followUpAdviceBox");
    const savedAdvice = report._followUpAdvice || state.followUpAdviceById[report.id] || "";
    if (savedAdvice) {
      $("followUpAdviceText").textContent = savedAdvice;
      adviceBox.classList.remove("hidden");
    } else {
      adviceBox.classList.add("hidden");
    }

    $("resultAuthorityName").textContent = report.authority?.name || "Autoridad ambiental Cartago";
    $("resultAuthorityPhone").textContent = report.authority?.phone || "";
    $("resultFormalDraft").textContent = report.formalDraft || "";

    $("radicarMailtoBtn").href = buildMailtoHref(report);
    const tlBox = $("resultTimelineBox");
    const tlList = $("resultTimelineList");
    const tlHtml = renderTimelineHtml(report.timeline);
    if (tlHtml) {
      tlList.innerHTML = tlHtml;
      tlBox.classList.remove("hidden");
    } else {
      tlList.innerHTML = "";
      tlBox.classList.add("hidden");
    }
    const pqrBtn = $("radicarPqrBtn");
    if (report.authority?.pqrUrl) {
      pqrBtn.href = report.authority.pqrUrl;
      pqrBtn.classList.remove("hidden");
    } else {
      pqrBtn.classList.add("hidden");
    }

    const card = $("resultCard");
    card.classList.remove("hidden");
    if (scrollToCard) {
      card.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ============ OFFLINE QUEUE (CARTAGO RURAL) ============
  function loadOfflineQueue() {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveOfflineQueue(queue) {
    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
      return true;
    } catch {
      return false;
    }
  }

  function renderOfflineQueueBanner() {
    const queue = loadOfflineQueue();
    const banner = $("offlineQueueBanner");
    const badge = $("offlineQueueBadge");
    const hint = $("offlineQueueHint");
    const syncBtn = $("syncOfflineBtn");

    if (queue.length === 0) {
      banner.classList.add("hidden");
      return;
    }

    badge.textContent = `Pendientes offline (${queue.length})`;
    hint.textContent = navigator.onLine
      ? "Conexión disponible. Listo para sincronizar con el servidor."
      : "Sin señal. Se enviarán automáticamente al volver la conexión.";
    syncBtn.disabled = state.isSyncingOffline || !navigator.onLine;
    syncBtn.textContent = state.isSyncingOffline ? "Sincronizando…" : "Sincronizar ahora";
    banner.classList.remove("hidden");
  }

  function compressImageToDataUrl(file, maxDim = 960, quality = 0.72) {
    return new Promise((resolve) => {
      if (!file || !file.type?.startsWith("image/")) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          try {
            const dataUrl = canvas.toDataURL("image/jpeg", quality);
            resolve(dataUrl.length <= 900000 ? dataUrl : null);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = reader.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  function dataUrlToBlob(dataUrl) {
    const [header, base64] = String(dataUrl).split(",");
    const mimeMatch = header.match(/data:([^;]+);base64/);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  async function enqueueOfflineReport({ note, lat, lng, photoFile }) {
    const queue = loadOfflineQueue();
    const photoDataUrl = photoFile ? await compressImageToDataUrl(photoFile) : null;
    const item = {
      id: `offline-${Date.now()}`,
      note,
      lat,
      lng,
      photoDataUrl,
      photoName: photoFile ? photoFile.name : null,
      createdAt: new Date().toISOString()
    };
    queue.push(item);
    if (!saveOfflineQueue(queue) && item.photoDataUrl) {
      item.photoDataUrl = null;
      saveOfflineQueue(queue);
    }
    renderOfflineQueueBanner();
  }

  function applyAnalyzedReport(data) {
    state.reports = [data, ...state.reports.filter((r) => r.id !== data.id)];
    state.totalReports = state.reports.length;
    state.corridorHealthIndex = data.corridorHealthIndex ?? state.corridorHealthIndex;
    state.activeClusters = state.reports.filter((r) => r.clusterDetected && r.status !== "Atendido").length;

    renderHealthBar();
    renderMapMarkers();
    populateAuthorityFilter();
    renderAuthoritiesStats();
    renderAuthoritiesList();
    renderResultCard(data, true);

    if (state.map) {
      state.map.setView([data.lat, data.lng], 15);
    }
  }

  async function syncOfflineQueue(isAuto = false) {
    if (state.isSyncingOffline) return;
    const queue = loadOfflineQueue();
    if (queue.length === 0) {
      renderOfflineQueueBanner();
      return;
    }
    if (!navigator.onLine) {
      renderOfflineQueueBanner();
      if (!isAuto) showToast("Sigue sin conexión. Se sincronizará cuando vuelva la señal.");
      return;
    }

    state.isSyncingOffline = true;
    renderOfflineQueueBanner();

    const remaining = [];
    let syncedCount = 0;

    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i];
      const fd = new FormData();
      fd.append("lat", String(item.lat));
      fd.append("lng", String(item.lng));
      fd.append("note", item.note || "");
      if (item.photoDataUrl) {
        try {
          const blob = dataUrlToBlob(item.photoDataUrl);
          fd.append("photo", blob, item.photoName || "offline-foto.jpg");
        } catch {
          // Omitir foto corrupta y conservar texto/coordenadas
        }
      }

      try {
        const res = await fetch("api/analyze", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Error del servidor");
        applyAnalyzedReport(data);
        syncedCount += 1;
      } catch (err) {
        if (!navigator.onLine || err instanceof TypeError) {
          remaining.push(...queue.slice(i));
          break;
        }
        remaining.push(item);
      }
    }

    saveOfflineQueue(remaining);
    state.isSyncingOffline = false;
    renderOfflineQueueBanner();

    if (syncedCount > 0) {
      showToast(`Se sincronizaron ${syncedCount} reporte(s) pendiente(s).`);
    } else if (!isAuto && remaining.length > 0) {
      showToast("No se pudieron sincronizar los reportes pendientes.");
    }
  }

  // ============ SUBMIT REPORT ============
  function setupFormSubmit() {
    const form = $("reportForm");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = $("formError");
      errBox.classList.add("hidden");

      const note = $("noteInput").value.trim();
      if (!state.photoFile && !state.audioBlob && !note) {
        errBox.textContent = "Adjunta una foto, graba un audio o escribe una nota corta para analizar el reporte.";
        errBox.classList.remove("hidden");
        return;
      }

      if (state.mediaRecorder && state.mediaRecorder.state === "recording") {
        state.mediaRecorder.stop();
        await new Promise((r) => setTimeout(r, 250));
      }

      const submitBtn = $("submitReportBtn");
      submitBtn.disabled = true;
      $("submitSpinner").classList.remove("hidden");
      $("submitBtnText").textContent = "Analizando evidencia con IA…";

      if (!navigator.onLine) {
        try {
          await enqueueOfflineReport({
            note: note || (state.audioBlob ? "Reporte con audio grabado sin conexión" : "Evidencia fotográfica sin conexión"),
            lat: state.selectedLat,
            lng: state.selectedLng,
            photoFile: state.photoFile
          });
          $("noteInput").value = "";
          clearPhoto();
          clearAudio();
          showToast("Sin conexión: reporte guardado en cola local para sincronizar.");
        } finally {
          submitBtn.disabled = false;
          $("submitSpinner").classList.add("hidden");
          $("submitBtnText").textContent = "Analizar y enviar reporte";
        }
        return;
      }

      const formData = new FormData();
      if (state.photoFile) {
        formData.append("photo", state.photoFile, state.photoFile.name);
      }
      if (state.audioBlob) {
        const ext = state.audioBlob.type.includes("mp4") ? "m4a" : "webm";
        formData.append("audio", state.audioBlob, `reporte-voz.${ext}`);
      }
      formData.append("lat", String(state.selectedLat));
      formData.append("lng", String(state.selectedLng));
      formData.append("note", note);

      try {
        const res = await fetch("api/analyze", {
          method: "POST",
          body: formData
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Error al procesar el reporte.");
        }

        applyAnalyzedReport(data);

        if (data?.safetyProtocol && data?.id && !state.autoSpokenIds.has(data.id)) {
          state.autoSpokenIds.add(data.id);
          speakText(data.safetyProtocol, { isAuto: true, report: data });
        }

        // Limpiar formulario para el siguiente reporte
        $("noteInput").value = "";
        highlightPresetByCategory(null);
        clearPhoto();
        clearAudio();
        showToast("Reporte analizado y registrado en el mapa.");
      } catch (err) {
        if (!navigator.onLine || err instanceof TypeError) {
          await enqueueOfflineReport({
            note: note || (state.audioBlob ? "Reporte con audio grabado sin conexión" : "Evidencia fotográfica sin conexión"),
            lat: state.selectedLat,
            lng: state.selectedLng,
            photoFile: state.photoFile
          });
          $("noteInput").value = "";
          clearPhoto();
          clearAudio();
          showToast("Conexión perdida: reporte guardado en cola offline.");
        } else {
          errBox.textContent = err.message || "No se pudo enviar el reporte. Verifica la conexión con el servidor.";
          errBox.classList.remove("hidden");
        }
      } finally {
        submitBtn.disabled = false;
        $("submitSpinner").classList.add("hidden");
        $("submitBtnText").textContent = "Analizar y enviar reporte";
      }
    });
  }

  // ============ LEAFLET LIVE MAP ============
  function initMap() {
    if (typeof L === "undefined") {
      console.error("Leaflet no cargó desde el CDN.");
      return;
    }

    const map = L.map("map", {
      center: [CARTAGO_CENTER.lat, CARTAGO_CENTER.lng],
      zoom: 13,
      zoomControl: true
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(map);

    state.map = map;
    state.markersLayer = L.layerGroup().addTo(map);

    map.on("click", (ev) => {
      if (!state.isPickingOnMap) return;
      setPickerPosition(ev.latlng.lat, ev.latlng.lng);
    });

    $("centerCartagoBtn").addEventListener("click", () => {
      map.setView([CARTAGO_CENTER.lat, CARTAGO_CENTER.lng], 13);
    });

    $("corridorsToggle").addEventListener("change", (ev) => {
      toggleCorridorsLayer(ev.target.checked);
    });

    // Cargar corredores si el toggle inicia activo
    if ($("corridorsToggle").checked) {
      toggleCorridorsLayer(true);
    }
  }

  function createReportIcon(report) {
    const meta = CATEGORY_META[report.category] || { icon: "📍", svg: "", color: "#153629" };
    const isUrgent = report.severity === "alta" || report.severity === "critica" || report.clusterDetected;
    const isDone = report.status === "Atendido";

    const inner = meta.svg
      ? `<span class="pin-svg">${meta.svg}</span>`
      : `<span>${meta.icon}</span>`;

    return L.divIcon({
      className: "custom-pin-wrapper",
      html: `<div class="custom-pin ${isUrgent && !isDone ? "pin-urgent" : ""} ${isDone ? "pin-done" : ""}" style="background:${meta.color}">${inner}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -30]
    });
  }

  function renderMapMarkers() {
    if (!state.markersLayer) return;
    state.markersLayer.clearLayers();

    for (const report of state.reports) {
      if (!Number.isFinite(Number(report.lat)) || !Number.isFinite(Number(report.lng))) continue;

      const cat = CATEGORY_META[report.category] || { label: report.category, icon: "🌿" };
      const sev = SEVERITY_META[report.severity] || { label: report.severity };
      const mailto = buildMailtoHref(report);
      const statusClass = report.status === "En verificación" ? "En" : report.status;
      const thumbMeta = getCategoryThumbnailMeta(report);

      const popupHtml = `
        <div class="popup-card">
          <div class="popup-badges">
            <span class="badge badge-cat-${escapeHtml(report.category)}">${cat.svg ? `<span class="badge-ico" aria-hidden="true">${cat.svg}</span>` : ""}${escapeHtml(cat.label)}</span>
            <span class="badge badge-sev-${escapeHtml(report.severity)}">${escapeHtml(sev.label)}</span>
            <span class="badge badge-status-${escapeHtml(statusClass)}">${escapeHtml(report.status)}</span>
          </div>
          <h4>${escapeHtml(report.title)}</h4>
          ${thumbMeta ? `<img class="popup-photo ${escapeHtml(thumbMeta.ringClass)}" src="${escapeHtml(thumbMeta.src)}" loading="lazy" alt="${escapeHtml(thumbMeta.badge)}" />` : ""}
          <p>${escapeHtml(report.summary)}</p>
          <div class="popup-meta">
            🌿 ${escapeHtml(report.nearestCorridor?.name || "Cartago")} (${escapeHtml(report.nearestCorridor?.distanceMeters ?? "-")} m)
            ${report.clusterDetected ? " · ⚠️ Cluster &lt;400m" : ""}
          </div>
          <div class="popup-actions">
            <a href="${mailto}" class="popup-btn popup-btn-primary">✉️ Radicar</a>
            <button type="button" class="popup-btn popup-btn-light" data-open-report="${escapeHtml(report.id)}">Ver detalle</button>
          </div>
        </div>
      `;

      const marker = L.marker([report.lat, report.lng], {
        icon: createReportIcon(report)
      }).bindPopup(popupHtml);

      marker.on("popupopen", () => {
        const detailBtn = document.querySelector(`[data-open-report="${CSS.escape(report.id)}"]`);
        if (detailBtn) {
          detailBtn.addEventListener("click", () => {
            renderResultCard(report, true);
            if (!window.matchMedia("(min-width: 1024px)").matches) {
              switchTab("report");
            }
          });
        }
      });

      marker.addTo(state.markersLayer);
    }
  }

  async function toggleCorridorsLayer(show) {
    if (!state.map) return;

    if (!show) {
      if (state.corridorsLayer && state.map.hasLayer(state.corridorsLayer)) {
        state.map.removeLayer(state.corridorsLayer);
      }
      return;
    }

    try {
      if (!state.corridorsGeoJSON) {
        const res = await fetch("api/corridors");
        if (!res.ok) throw new Error("No se pudieron cargar los corredores.");
        state.corridorsGeoJSON = await res.json();
      }

      if (!state.corridorsLayer) {
        state.corridorsLayer = L.geoJSON(state.corridorsGeoJSON, {
          style: (feature) => {
            const type = feature.properties?.type;
            const color = CORRIDOR_COLORS[type] || "#15803d";
            return {
              color,
              weight: 5,
              opacity: 0.85,
              dashArray: type === "bosque_seco" ? "8 6" : null
            };
          },
          onEachFeature: (feature, layer) => {
            const name = feature.properties?.name || "Corredor ecológico";
            const type = (feature.properties?.type || "").replace(/_/g, " ");
            layer.bindTooltip(`<strong>🌿 ${escapeHtml(name)}</strong><br/>Tipo: ${escapeHtml(type)}`, {
              sticky: true
            });
          }
        });
      }

      if (!state.map.hasLayer(state.corridorsLayer)) {
        state.corridorsLayer.addTo(state.map);
      }
    } catch {
      $("corridorsToggle").checked = false;
      showToast("Error al cargar los Corredores del Yaguarundí.");
    }
  }

  // ============ MAP PIN PICKER ============
  function startMapPinPicker() {
    if (!state.map) return;
    state.isPickingOnMap = true;
    $("mapPickerBanner").classList.remove("hidden");

    if (!window.matchMedia("(min-width: 1024px)").matches) {
      switchTab("map");
    }

    setTimeout(() => {
      state.map.invalidateSize();
      setPickerPosition(state.selectedLat, state.selectedLng);
      state.map.setView([state.selectedLat, state.selectedLng], 15);
    }, 120);
  }

  function setPickerPosition(lat, lng) {
    if (!state.map) return;
    if (!state.pickerMarker) {
      state.pickerMarker = L.marker([lat, lng], { draggable: true }).addTo(state.map);
      state.pickerMarker.on("dragend", () => {
        const pos = state.pickerMarker.getLatLng();
        updateCoords(pos.lat, pos.lng, "Ajustado manualmente en el mapa", false);
      });
    } else {
      state.pickerMarker.setLatLng([lat, lng]);
    }
    updateCoords(lat, lng, "Ajustado manualmente en el mapa", false);
  }

  function stopMapPinPicker(confirmed) {
    state.isPickingOnMap = false;
    $("mapPickerBanner").classList.add("hidden");
    if (state.pickerMarker && state.map) {
      state.map.removeLayer(state.pickerMarker);
      state.pickerMarker = null;
    }
    if (confirmed) {
      showToast(`Ubicación fijada: ${state.selectedLat.toFixed(4)}, ${state.selectedLng.toFixed(4)}`);
      if (!window.matchMedia("(min-width: 1024px)").matches) {
        switchTab("report");
      }
    }
  }

  // ============ FOLLOW-UP QUESTION ============
  function buildLocalFollowUpAdvice(_report, answer) {
    const txt = String(answer || "").toLowerCase();
    const tips = [];

    if (/cable|el[eé]ctric|poste|energ[ií]a|transformador/.test(txt)) {
      tips.push("No te acerques a cables o postes energizados, menos aún si hay agua; mantén distancia y llama al 119.");
    }
    if (/iguana|zarig[uü]e|yaguarund|fauna|animal|ave|p[aá]jaro|serpiente|culebra|tortuga|perro|gato/.test(txt)) {
      tips.push("Si hay un animal cerca, no intentes agarrarlo ni asustarlo; dale espacio seguro para que no vaya hacia la vía o el peligro y repórtalo a CVC o Bomberos.");
    }
    if (/herid|atrapad|atropell|sangr|lesion/.test(txt)) {
      tips.push("No muevas ni manipules a un animal o persona herida sin apoyo capacitado; despeja el área y pide ayuda al 119 o 123.");
    }
    if (/incend|fuego|humo|quema|llama/.test(txt)) {
      tips.push("Aléjate en dirección contraria al viento para no inhalar humo y solicita apoyo inmediato al 119.");
    }
    if (/qu[ií]mic|aceite|espuma|olor|combustible|veneno/.test(txt)) {
      tips.push("Evita respirar vapores o tocar el agua; quédate en una zona ventilada y segura.");
    }

    if (tips.length === 0) {
      return "Gracias por ese dato adicional. Mantén una distancia prudente del punto y sigue las indicaciones de seguridad mientras llegan las autoridades.";
    }
    return tips.join(" ");
  }

  function setupFollowUpForm() {
    const form = $("followUpForm");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const report = state.currentReport;
      if (!report) return;

      const input = $("followUpAnswerInput");
      const errBox = $("followUpError");
      const btn = $("followUpSubmitBtn");
      const answer = input.value.trim();

      errBox.classList.add("hidden");
      if (!answer) {
        errBox.textContent = "Escribe una aclaración breve antes de enviar.";
        errBox.classList.remove("hidden");
        return;
      }

      btn.disabled = true;
      btn.textContent = "Actualizando…";
      const prevSeverity = report.severity;
      const prevProtocol = report.safetyProtocol || "";

      try {
        const res = await fetch(`api/reports/${encodeURIComponent(report.id)}/followup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answer })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "No se pudo guardar la aclaración.");

        const updated = data.report;
        const serverAdvice =
          data.agentAdvice ||
          (updated.safetyProtocol && updated.safetyProtocol !== prevProtocol ? updated.safetyProtocol : "");
        const advice = serverAdvice || buildLocalFollowUpAdvice(updated, answer);
        updated._followUpAdvice = advice;
        state.followUpAdviceById[updated.id] = advice;

        const idx = state.reports.findIndex((r) => r.id === updated.id);
        if (idx !== -1) {
          state.reports[idx] = updated;
        }
        state.corridorHealthIndex = data.corridorHealthIndex ?? state.corridorHealthIndex;

        renderHealthBar();
        renderMapMarkers();
        renderAuthoritiesStats();
        renderAuthoritiesList();
        renderResultCard(updated, false);

        if (advice) {
          stopSpeaking();
          speakText(advice, { isAuto: true, report: updated, isFollowUp: true });
        }

        const escalated = updated.severity !== prevSeverity;
        showToast(
          escalated
            ? `Aclaración agregada. Severidad escalada a "${updated.severity}".`
            : "Aclaración agregada al resumen y al borrador formal."
        );
      } catch (err) {
        errBox.textContent = err.message || "Error al enviar la aclaración.";
        errBox.classList.remove("hidden");
      } finally {
        btn.disabled = false;
        btn.textContent = "Enviar aclaración";
      }
    });
  }

  // ============ AUTHORITIES VIEW ============
  function computeLocalStats() {
    const byCategory = { residuos: 0, vertimiento: 0, fauna: 0, arbolado: 0, emergencia: 0 };
    const byStatus = { Recibido: 0, "En verificación": 0, Atendido: 0 };
    for (const r of state.reports) {
      if (byCategory[r.category] !== undefined) byCategory[r.category] += 1;
      if (byStatus[r.status] !== undefined) byStatus[r.status] += 1;
    }
    return { byCategory, byStatus };
  }

  function renderAuthoritiesStats() {
    const stats = computeLocalStats();
    const activeStatus = $("filterStatus").value;
    const activeCat = $("filterCategory").value;

    const statusContainer = $("statsByStatus");
    const statusOrder = ["Recibido", "En verificación", "Atendido"];
    statusContainer.innerHTML = statusOrder
      .map(
        (st) => `
          <button type="button" class="stat-chip ${activeStatus === st ? "active" : ""}" data-stat-status="${escapeHtml(st)}">
            <span>${escapeHtml(st)}</span>
            <strong>${stats.byStatus[st] ?? 0}</strong>
          </button>
        `
      )
      .join("");

    const catContainer = $("statsByCategory");
    const catOrder = ["residuos", "vertimiento", "fauna", "arbolado", "emergencia"];
    catContainer.innerHTML = catOrder
      .map((cat) => {
        const meta = CATEGORY_META[cat];
        return `
          <button type="button" class="stat-chip ${activeCat === cat ? "active" : ""}" data-stat-category="${escapeHtml(cat)}">
            ${meta.svg ? `<span class="stat-chip-ico" aria-hidden="true">${meta.svg}</span>` : ""}
            <span>${escapeHtml(meta.label)}</span>
            <strong>${stats.byCategory[cat] ?? 0}</strong>
          </button>
        `;
      })
      .join("");

    statusContainer.querySelectorAll("[data-stat-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.statStatus;
        $("filterStatus").value = $("filterStatus").value === val ? "all" : val;
        renderAuthoritiesStats();
        renderAuthoritiesList();
      });
    });

    catContainer.querySelectorAll("[data-stat-category]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.statCategory;
        $("filterCategory").value = $("filterCategory").value === val ? "all" : val;
        renderAuthoritiesStats();
        renderAuthoritiesList();
      });
    });
  }

  async function handleDemoReset() {
    const btn = $("resetDemoBtn");
    const label = $("resetDemoLabel");

    if (!state.resetConfirmPending) {
      state.resetConfirmPending = true;
      btn.classList.add("confirming");
      label.textContent = "¿Confirmar reinicio?";
      clearTimeout(state.resetConfirmTimerId);
      state.resetConfirmTimerId = setTimeout(() => {
        state.resetConfirmPending = false;
        btn.classList.remove("confirming");
        label.textContent = "Reiniciar demo";
      }, 5000);
      return;
    }

    clearTimeout(state.resetConfirmTimerId);
    state.resetConfirmPending = false;
    btn.classList.remove("confirming");
    btn.disabled = true;
    label.textContent = "Reiniciando…";

    try {
      const res = await fetch("api/demo/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo reiniciar la demo.");

      stopSpeaking();
      state.currentReport = null;
      $("resultCard").classList.add("hidden");
      $("filterStatus").value = "all";
      $("filterAuthority").value = "all";
      $("filterCategory").value = "all";

      await loadReports();
      showToast(`Demo reiniciada (${data.totalReports ?? state.reports.length} reportes semilla).`);
    } catch (err) {
      showToast(err.message || "Error al reiniciar los datos de demo.");
    } finally {
      btn.disabled = false;
      label.textContent = "Reiniciar demo";
    }
  }
  function populateAuthorityFilter() {
    const select = $("filterAuthority");
    const current = select.value;
    const names = [...new Set(state.reports.map((r) => r.authority?.name).filter(Boolean))].sort();

    select.innerHTML = `<option value="all">Todas las entidades</option>`;
    for (const name of names) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      select.appendChild(opt);
    }

    if (names.includes(current)) {
      select.value = current;
    }
  }

  function renderAuthoritiesList() {
    const statusFilter = $("filterStatus").value;
    const authFilter = $("filterAuthority").value;
    const catFilter = $("filterCategory").value;

    const filtered = state.reports.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (authFilter !== "all" && (r.authority?.name || "") !== authFilter) return false;
      if (catFilter !== "all" && r.category !== catFilter) return false;
      return true;
    });

    $("authoritiesCount").textContent = `Mostrando ${filtered.length} de ${state.reports.length} reportes`;

    const container = $("reportsList");
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">No hay reportes que coincidan con los filtros seleccionados.</div>`;
      return;
    }

    container.innerHTML = filtered
      .map((r) => {
        const cat = CATEGORY_META[r.category] || { label: r.category, icon: "🌿" };
        const sev = SEVERITY_META[r.severity] || { label: r.severity };
        const mailto = buildMailtoHref(r);
        const statuses = ["Recibido", "En verificación", "Atendido"];
        const thumbMeta = getCategoryThumbnailMeta(r);

        return `
          <article class="report-item-card" data-report-card-id="${escapeHtml(r.id)}">
            <div class="report-item-top">
              <div class="report-item-badges">
                ${r.caseCode ? `<span class="badge badge-case">${escapeHtml(r.caseCode)}</span>` : ""}
                <span class="badge badge-cat-${escapeHtml(r.category)}">${cat.svg ? `<span class="badge-ico" aria-hidden="true">${cat.svg}</span>` : ""}${escapeHtml(cat.label)}</span>
                <span class="badge badge-sev-${escapeHtml(r.severity)}">${escapeHtml(sev.label)}</span>
                ${
                  r.clusterDetected
                    ? `<span class="badge badge-sev-critica">⚠️ Cluster${r.clusterCount ? ` (${escapeHtml(r.clusterCount)} cerca)` : " <400m"}</span>`
                    : ""
                }
              </div>
              <span class="report-date">${escapeHtml(formatDate(r.createdAt))}</span>
            </div>

            ${
              thumbMeta
                ? `<div class="report-item-fauna-row">
                    <img class="report-item-photo ${escapeHtml(thumbMeta.ringClass)}" src="${escapeHtml(thumbMeta.src)}" loading="lazy" alt="${escapeHtml(thumbMeta.badge)}" />
                    <div class="report-item-fauna-text">
                      <h3>${escapeHtml(r.title)}</h3>
                      <p class="report-item-summary">${escapeHtml(r.summary)}</p>
                    </div>
                  </div>`
                : `<h3>${escapeHtml(r.title)}</h3>
                   <p class="report-item-summary">${escapeHtml(r.summary)}</p>`
            }

            <div class="report-item-meta">
              <span><strong>🌿 Corredor:</strong> ${escapeHtml(r.nearestCorridor?.name || "-")} (${escapeHtml(r.nearestCorridor?.distanceMeters ?? "-")} m)</span>
              <span><strong>🏛️ Entidad:</strong> ${escapeHtml(r.authority?.name || "-")}</span>
              <span><strong>📍 Coord:</strong> ${Number(r.lat).toFixed(4)}, ${Number(r.lng).toFixed(4)}</span>
            </div>

            ${
              Array.isArray(r.timeline) && r.timeline.length > 0
                ? `<div class="report-timeline-wrap">
                    <span class="report-timeline-title">📜 Trazabilidad</span>
                    <ol class="timeline-list">${renderTimelineHtml(r.timeline)}</ol>
                  </div>`
                : ""
            }

            <div class="report-item-footer">
              <div class="status-updater">
                <label for="status-${escapeHtml(r.id)}">Estado:</label>
                <select id="status-${escapeHtml(r.id)}" class="status-select" data-report-id="${escapeHtml(r.id)}">
                  ${statuses
                    .map(
                      (s) =>
                        `<option value="${escapeHtml(s)}" ${r.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`
                    )
                    .join("")}
                </select>
              </div>

              <div class="report-item-actions">
                <button type="button" class="btn-official-email-sm" data-file-email-id="${escapeHtml(r.id)}">📧 Radicar oficial</button>
                <button type="button" class="btn-ghost-sm" data-focus-id="${escapeHtml(r.id)}">📍 Mapa</button>
                <a href="${mailto}" class="btn-outline-sm">✉️ Correo</a>
                ${
                  r.authority?.pqrUrl
                    ? `<a href="${escapeHtml(r.authority.pqrUrl)}" target="_blank" rel="noopener noreferrer" class="btn-ghost-sm">🌐 PQR</a>`
                    : ""
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    container.querySelectorAll(".status-select").forEach((sel) => {
      sel.addEventListener("change", () => updateReportStatus(sel.dataset.reportId, sel.value, sel));
    });

    container.querySelectorAll("[data-file-email-id]").forEach((btn) => {
      btn.addEventListener("click", () => fileOfficialEmail(btn.dataset.fileEmailId, btn));
    });

    container.querySelectorAll("[data-focus-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rep = state.reports.find((item) => item.id === btn.dataset.focusId);
        if (!rep) return;
        switchTab("map");
        if (state.map) {
          setTimeout(() => {
            state.map.invalidateSize();
            state.map.setView([rep.lat, rep.lng], 16);
          }, 150);
        }
      });
    });
  }

  async function fileOfficialEmail(reportId, triggerBtn) {
    if (!reportId) return;
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
    const prevHtml = triggerBtn ? triggerBtn.innerHTML : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Enviando…";
    }
    try {
      const res = await fetch(`api/reports/${encodeURIComponent(reportId)}/file-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo radicar por correo oficial.");

      if (data.report) {
        const idx = state.reports.findIndex((r) => r.id === data.report.id);
        if (idx !== -1) state.reports[idx] = data.report;
        if (state.currentReport?.id === data.report.id) {
          renderResultCard(data.report, false);
        }
      }

      renderMapMarkers();
      renderAuthoritiesList();

      const code = data.report?.caseCode || reportId;
      if (data.mode === "smtp") {
        showToast(`Radicado oficial [${code}] enviado vía SMTP a ${data.recipient}.`);
      } else {
        showToast(`Radicado oficial [${code}] registrado (modo simulado) para ${data.recipient}.`);
      }
    } catch (err) {
      showToast(err.message || "Error al radicar por correo oficial.");
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.innerHTML = prevHtml;
      }
    }
  }

  async function pollAuthorityReplies() {
    const btn = $("pollEmailBtn");
    const label = $("pollEmailLabel");
    btn.disabled = true;
    label.textContent = "Revisando…";
    try {
      const res = await fetch("api/email/poll", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al revisar respuestas.");

      if (Array.isArray(data.reports)) {
        state.reports = data.reports;
        state.totalReports = state.reports.length;
        state.corridorHealthIndex = data.corridorHealthIndex ?? state.corridorHealthIndex;
        state.activeClusters = state.reports.filter((r) => r.clusterDetected && r.status !== "Atendido").length;

        renderHealthBar();
        renderMapMarkers();
        populateAuthorityFilter();
        renderAuthoritiesStats();
        renderAuthoritiesList();

        if (state.currentReport) {
          const updatedCurrent = state.reports.find((r) => r.id === state.currentReport.id);
          if (updatedCurrent) renderResultCard(updatedCurrent, false);
        }
        const foundNew = processNewAuthorityReplies(state.reports, { seedOnly: false });
        if (data.processed > 0 && !foundNew) {
          const latestReplyReport = state.reports.find((r) =>
            r.timeline?.some((ev) => ev.type === "authority_reply")
          );
          if (latestReplyReport) {
            const replyEvents = latestReplyReport.timeline.filter((ev) => ev.type === "authority_reply");
            showAuthorityAlertBanner(latestReplyReport, replyEvents[replyEvents.length - 1]);
          }
        }
      }

      if (data.processed > 0) {
        showToast(`Se procesaron ${data.processed} respuesta(s) de autoridades.`);
      } else if (data.checked) {
        showToast("Buzón revisado: sin respuestas nuevas por ahora.");
      } else {
        showToast(data.reason ? `Correo en modo demo (${data.reason}).` : "No se pudo revisar el buzón.");
      }
    } catch (err) {
      showToast(err.message || "Error al consultar respuestas por correo.");
    } finally {
      btn.disabled = false;
      label.textContent = "Revisar respuestas";
    }
  }

  async function updateReportStatus(reportId, newStatus, selectEl) {
    selectEl.disabled = true;
    try {
      const res = await fetch(`api/reports/${encodeURIComponent(reportId)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo actualizar el estado.");

      const idx = state.reports.findIndex((r) => r.id === reportId);
      if (idx !== -1) {
        state.reports[idx] = data.report;
      }
      state.corridorHealthIndex = data.corridorHealthIndex;
      state.activeClusters = state.reports.filter((r) => r.clusterDetected && r.status !== "Atendido").length;

      renderHealthBar();
      renderMapMarkers();
      renderAuthoritiesStats();
      renderAuthoritiesList();
      showToast(`Estado actualizado a "${newStatus}".`);
    } catch (err) {
      showToast(err.message || "Error al cambiar el estado.");
      renderAuthoritiesList();
    } finally {
      selectEl.disabled = false;
    }
  }

  // ============ REAL-TIME AUTHORITY REPLY NOTIFICATIONS ============
  function loadSeenReplyKeys() {
    try {
      const raw = localStorage.getItem(SEEN_REPLIES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      state.seenReplyKeys = new Set(Array.isArray(arr) ? arr : []);
    } catch {
      state.seenReplyKeys = new Set();
    }
  }

  function saveSeenReplyKeys() {
    try {
      const trimmed = [...state.seenReplyKeys].slice(-200);
      localStorage.setItem(SEEN_REPLIES_KEY, JSON.stringify(trimmed));
    } catch {
      // ignorar si localStorage no está disponible
    }
  }

  function renderUnreadReplyBadge() {
    const count = state.unreadReplyCount;
    const text = count > 9 ? "9+" : String(count);
    [$("desktopSeguimientoBadge"), $("mobileSeguimientoBadge")].forEach((badge) => {
      if (!badge) return;
      badge.textContent = text;
      badge.classList.toggle("hidden", count <= 0);
    });
  }

  function clearUnreadReplyBadge() {
    if (state.unreadReplyCount === 0) return;
    state.unreadReplyCount = 0;
    renderUnreadReplyBadge();
  }

  function showAuthorityAlertBanner(report, event) {
    if (!report || !event) return;
    const code = report.caseCode || report.id;
    const actor = event.actor || report.authority?.name || "Autoridad";
    state.pendingAlertReportId = report.id;
    $("authorityAlertTitle").textContent = `📬 [${code}] Respuesta de ${actor}`;
    $("authorityAlertBody").textContent = event.message || "Nueva actualización del caso.";
    $("authorityAlertBanner").classList.remove("hidden");
  }

  function hideAuthorityAlertBanner() {
    $("authorityAlertBanner").classList.add("hidden");
    state.pendingAlertReportId = null;
  }

  function openReportInSeguimiento(reportId) {
    hideAuthorityAlertBanner();
    switchTab("seguimiento");
    clearUnreadReplyBadge();
    setTimeout(() => {
      const card = document.querySelector(`[data-report-card-id="${CSS.escape(reportId)}"]`);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("highlight-case");
        setTimeout(() => card.classList.remove("highlight-case"), 4000);
      }
    }, 120);
  }

  function processNewAuthorityReplies(reports, { seedOnly = false } = {}) {
    let changedSeen = false;
    const newReplies = [];

    for (const r of reports || []) {
      if (!Array.isArray(r.timeline)) continue;
      for (const ev of r.timeline) {
        if (ev.type !== "authority_reply") continue;
        const key = `${r.id}:${ev.timestamp || ev.message}`;
        if (!state.seenReplyKeys.has(key)) {
          state.seenReplyKeys.add(key);
          changedSeen = true;
          if (!seedOnly) {
            newReplies.push({ report: r, event: ev });
          }
        }
      }
    }

    if (changedSeen) {
      saveSeenReplyKeys();
    }

    if (seedOnly || newReplies.length === 0) return false;

    if (state.activeTab !== "seguimiento") {
      state.unreadReplyCount += newReplies.length;
      renderUnreadReplyBadge();
    } else {
      setTimeout(() => {
        for (const item of newReplies) {
          const card = document.querySelector(`[data-report-card-id="${CSS.escape(item.report.id)}"]`);
          if (card) {
            card.classList.add("highlight-case");
            setTimeout(() => card.classList.remove("highlight-case"), 4500);
          }
        }
      }, 80);
    }

    const latest = newReplies[newReplies.length - 1];
    const code = latest.report.caseCode || latest.report.id;
    const msgSnippet = String(latest.event.message || "Nueva actualización").slice(0, 95);

    showAuthorityAlertBanner(latest.report, latest.event);

    showToast(`📬 [${code}] Nueva respuesta de autoridad: ${msgSnippet}`, {
      duration: 7000,
      onClick: () => openReportInSeguimiento(latest.report.id)
    });

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        const notif = new Notification(`[${code}] Nueva respuesta de autoridad`, {
          body: latest.event.message || latest.report.title
        });
        notif.onclick = () => {
          window.focus();
          openReportInSeguimiento(latest.report.id);
        };
      } catch {
        // ignorar restricciones de notificación en el entorno
      }
    }
    return true;
  }

  function computeReportsSignature(reports) {
    return (reports || [])
      .map((r) => `${r.id}:${r.status}:${r.timeline?.length || 0}:${r.summary?.length || 0}`)
      .join("|");
  }

  // ============ LOAD INITIAL DATA ============
  async function loadReports({ silent = false, seedOnly = true } = {}) {
    try {
      const res = await fetch("api/reports");
      if (!res.ok) throw new Error("Error cargando reportes");
      const data = await res.json();

      const incoming = Array.isArray(data.reports) ? data.reports : [];
      const sig = computeReportsSignature(incoming);
      const hasChanges = sig !== state.lastReportsSignature;

      state.reports = incoming;
      state.lastReportsSignature = sig;
      state.corridorHealthIndex = data.corridorHealthIndex ?? 100;
      state.activeClusters = data.activeClusters ?? 0;
      state.totalReports = data.totalReports ?? state.reports.length;
      state.stats = data.stats || null;

      if (hasChanges) {
        renderHealthBar();
        renderMapMarkers();
        populateAuthorityFilter();
        renderAuthoritiesStats();
        renderAuthoritiesList();

        if (state.currentReport) {
          const updatedCurrent = state.reports.find((r) => r.id === state.currentReport.id);
          if (updatedCurrent) renderResultCard(updatedCurrent, false);
        }
      }

      processNewAuthorityReplies(state.reports, { seedOnly });
    } catch {
      if (!silent) {
        $("healthLabel").textContent = "Sin conexión";
        showToast("No se pudo conectar con /api/reports.");
      }
    }
  }

  function startBackgroundPolling() {
    if (state.pollTimerId) clearInterval(state.pollTimerId);
    state.pollTimerId = setInterval(() => {
      if (!navigator.onLine) return;
      loadReports({ silent: true, seedOnly: false });
    }, POLL_INTERVAL_MS);
  }

  // ============ WIRE EVENTS ============
  function init() {
    // Tabs (mobile + desktop)
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    window.addEventListener("resize", () => switchTab(state.activeTab));

    // Quick preset chips & live category highlight on note input
    document.querySelectorAll(".chip[data-preset]").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".chip[data-preset]").forEach((c) => c.classList.remove("selected"));
        chip.classList.add("selected");
        $("noteInput").value = chip.dataset.preset;
        $("noteInput").focus();
      });
    });

    $("noteInput").addEventListener("input", () => {
      highlightPresetByCategory(detectCategoryFromText($("noteInput").value));
    });

    // Audio & photo
    setupPhotoInput();
    $("recordAudioBtn").addEventListener("click", toggleAudioRecording);
    $("clearAudioBtn").addEventListener("click", clearAudio);

    // Location & picker
    $("retryGpsBtn").addEventListener("click", () => requestGeolocation(false));
    $("pickOnMapBtn").addEventListener("click", startMapPinPicker);
    $("confirmPinBtn").addEventListener("click", () => stopMapPinPicker(true));
    $("cancelPinBtn").addEventListener("click", () => stopMapPinPicker(false));

    // Result card controls
    $("closeResultBtn").addEventListener("click", () => {
      stopSpeaking();
      $("resultCard").classList.add("hidden");
    });

    $("speakProtocolBtn").addEventListener("click", () => {
      const text = state.currentReport?.safetyProtocol || $("resultSafetyProtocol").textContent;
      if (text) speakText(text, { isAuto: false, report: state.currentReport });
    });

    $("copyDraftBtn").addEventListener("click", async () => {
      const text = $("resultFormalDraft").textContent;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Borrador copiado al portapapeles.");
      } catch {
        showToast("No se pudo copiar automáticamente.");
      }
    });

    $("focusResultOnMapBtn").addEventListener("click", () => {
      if (!state.currentReport || !state.map) return;
      switchTab("map");
      setTimeout(() => {
        state.map.invalidateSize();
        state.map.setView([state.currentReport.lat, state.currentReport.lng], 16);
      }, 150);
    });

    // Authorities filters & demo reset
    $("filterStatus").addEventListener("change", () => {
      renderAuthoritiesStats();
      renderAuthoritiesList();
    });
    $("filterAuthority").addEventListener("change", renderAuthoritiesList);
    $("filterCategory").addEventListener("change", () => {
      renderAuthoritiesStats();
      renderAuthoritiesList();
    });
    $("resetDemoBtn").addEventListener("click", handleDemoReset);
    $("authorityAlertViewBtn").addEventListener("click", () => {
      if (state.pendingAlertReportId) {
        openReportInSeguimiento(state.pendingAlertReportId);
      } else {
        hideAuthorityAlertBanner();
        switchTab("seguimiento");
      }
    });
    $("authorityAlertCloseBtn").addEventListener("click", hideAuthorityAlertBanner);

    $("pollEmailBtn").addEventListener("click", pollAuthorityReplies);
    $("fileOfficialEmailBtn").addEventListener("click", () => {
      if (state.currentReport?.id) {
        fileOfficialEmail(state.currentReport.id, $("fileOfficialEmailBtn"));
      }
    });
    $("toggleDirectoryBtn").addEventListener("click", () => {
      const panel = $("authoritiesDirectoryPanel");
      const btn = $("toggleDirectoryBtn");
      const isHidden = panel.classList.toggle("hidden");
      btn.classList.toggle("active", !isHidden);
      btn.setAttribute("aria-expanded", String(!isHidden));
    });
    $("closeDirectoryBtn").addEventListener("click", () => {
      $("authoritiesDirectoryPanel").classList.add("hidden");
      $("toggleDirectoryBtn").classList.remove("active");
      $("toggleDirectoryBtn").setAttribute("aria-expanded", "false");
    });
    $("syncOfflineBtn").addEventListener("click", () => syncOfflineQueue(false));
    window.addEventListener("online", () => {
      renderOfflineQueueBanner();
      syncOfflineQueue(true);
    });
    window.addEventListener("offline", renderOfflineQueueBanner);

    // Preload speech voices if supported
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    setupFormSubmit();
    setupFollowUpForm();
    initMap();
    switchTab("report");
    requestGeolocation(true);
    renderOfflineQueueBanner();
    loadSeenReplyKeys();
    loadReports({ silent: false, seedOnly: true }).then(() => {
      if (navigator.onLine && loadOfflineQueue().length > 0) {
        syncOfflineQueue(true);
      }
      startBackgroundPolling();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
