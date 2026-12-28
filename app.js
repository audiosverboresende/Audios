/**
 * Áudios dos Cultos — Igreja Verbo da Vida Resende
 * A Palavra da Fé ao seu alcance
 */
const APPS_SCRIPT_API_URL = "https://script.google.com/macros/s/AKfycbye7jKb6wMGN1g66CeCmMNfd7yaOtvdqpuMYhy1TQBxQ7-0LpUtCUC03ZWUHTej36RP/exec";
// Cole aqui a sua Google Drive API Key (restrita ao domínio github.io) para streaming instantâneo no player YouTube Music:
const GOOGLE_DRIVE_API_KEY = "AIzaSyBJWR7bH_RB1s5hZPVcD2MejLs32OW6l7o";

const CACHE_KEY = "vdv_resende_audios_cache_v1";
const PROGRESS_KEY = "vdv_resende_progress_v1";
const FAVORITES_KEY = "vdv_resende_favorites_v1";
const NOTES_KEY = "vdv_resende_notes_v1";
const DURATIONS_KEY = "vdv_resende_durations_v1";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

let catalogTracks = [];
let currentFilteredTracks = [];
let activeTrackId = null;
let activeQuickChip = "all";
let isDriveIframeMode = false;
let deepLinkHandled = false;
let pendingSeekSeconds = null;
let lastProgressSaveTs = 0;
let deferredInstallPrompt = null;
let toastTimer = null;
const PREVIEW_DURATION_SECS = 25;
let previewState = {
  active: false,
  ended: false,
  audioId: null,
  startSec: 0,
  endSec: 0
};
let typingPlaceholderStopped = false;
let typingTimerId = null;

// Estado pessoal (salvo no navegador do membro)
let progressMap = loadJsonStorage(PROGRESS_KEY, {});
let favoritesSet = new Set(loadJsonStorage(FAVORITES_KEY, []));
let notesMap = loadJsonStorage(NOTES_KEY, {});
let durationsMap = loadJsonStorage(DURATIONS_KEY, {});

// Elementos principais
const pwaInstallBtn = document.getElementById("pwa-install-btn");
const resumeSection = document.getElementById("resume-section");
const resumeContainer = document.getElementById("resume-container");
const featuredSection = document.getElementById("featured-section");
const featuredContainer = document.getElementById("featured-container");
const catalogSection = document.getElementById("catalog-section");
const catalogHeadingLabel = document.getElementById("catalog-heading-label");
const ministerProfileBanner = document.getElementById("minister-profile-banner");
const personalSummaryBanner = document.getElementById("personal-summary-banner");
const tracksContainer = document.getElementById("tracks-container");
const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const errorMessage = document.getElementById("error-message");
const retryBtn = document.getElementById("retry-btn");
const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search");
const quickChipsWrap = document.getElementById("quick-chips");
const savedCountBadge = document.getElementById("saved-count-badge");
const filterMonth = document.getElementById("filter-month");
const filterService = document.getElementById("filter-service");
const filterMinister = document.getElementById("filter-minister");
const resetFiltersBtn = document.getElementById("reset-filters-btn");
const resultsMeta = document.getElementById("results-meta");
const toastEl = document.getElementById("toast");
const searchOverlay = document.getElementById("search-overlay");
const searchOverlayBackdrop = document.getElementById("search-overlay-backdrop");
const searchOverlayClose = document.getElementById("search-overlay-close");
const overlaySearchInput = document.getElementById("overlay-search-input");
const overlayClearBtn = document.getElementById("overlay-clear-btn");
const searchThemesSection = document.getElementById("search-themes-section");
const searchThemesCloud = document.getElementById("search-themes-cloud");
const surpriseWordBtn = document.getElementById("surprise-word-btn");
const miniPreviewBar = document.getElementById("mini-preview-bar");
const miniPreviewText = document.getElementById("mini-preview-text");
const miniPreviewFullBtn = document.getElementById("mini-preview-full-btn");
const miniPreviewContinueBtn = document.getElementById("mini-preview-continue-btn");
const fullPreviewBar = document.getElementById("full-preview-bar");
const fullPreviewText = document.getElementById("full-preview-text");
const fullPreviewFullBtn = document.getElementById("full-preview-full-btn");
const fullPreviewContinueBtn = document.getElementById("full-preview-continue-btn");
const fullClimaxBtn = document.getElementById("full-climax-btn");

// Áudio nativo
const mainAudio = document.getElementById("main-audio");

// Mini-player
const miniPlayer = document.getElementById("ytm-mini-player");
const miniProgressTrack = document.getElementById("mini-progress-track");
const miniProgressFill = document.getElementById("mini-progress-fill");
const miniPrevBtn = document.getElementById("mini-prev-btn");
const miniPlayBtn = document.getElementById("mini-play-btn");
const miniPlayIcon = document.getElementById("mini-play-icon");
const miniPauseIcon = document.getElementById("mini-pause-icon");
const miniNextBtn = document.getElementById("mini-next-btn");
const miniTime = document.getElementById("mini-time");
const miniTrackTrigger = document.getElementById("mini-track-trigger");
const miniArtWrap = document.getElementById("mini-art-wrap");
const miniTitle = document.getElementById("mini-title");
const miniMeta = document.getElementById("mini-meta");
const miniMuteBtn = document.getElementById("mini-mute-btn");
const miniVolOn = document.getElementById("mini-vol-on");
const miniVolOff = document.getElementById("mini-vol-off");
const miniVolumeSlider = document.getElementById("mini-volume-slider");
const miniFavBtn = document.getElementById("mini-fav-btn");
const miniShareBtn = document.getElementById("mini-share-btn");
const miniExpandBtn = document.getElementById("mini-expand-btn");
const miniCloseBtn = document.getElementById("mini-close-btn");
const miniDriveFallback = document.getElementById("mini-drive-fallback");

// Player expandido
const fullPlayer = document.getElementById("ytm-full-player");
const fullBackdrop = document.getElementById("ytm-full-backdrop");
const fullCollapseBtn = document.getElementById("full-collapse-btn");
const fullFavBtn = document.getElementById("full-fav-btn");
const fullShareBtn = document.getElementById("full-share-btn");
const fullArtWrap = document.getElementById("full-art-wrap");
const fullTitle = document.getElementById("full-title");
const fullMinister = document.getElementById("full-minister");
const fullDate = document.getElementById("full-date");
const fullDescription = document.getElementById("full-description");
const fullNativeControls = document.getElementById("full-native-controls");
const fullSeekSlider = document.getElementById("full-seek-slider");
const fullCurrentTime = document.getElementById("full-current-time");
const fullDuration = document.getElementById("full-duration");
const fullPrevBtn = document.getElementById("full-prev-btn");
const fullPlayBtn = document.getElementById("full-play-btn");
const fullPlayIcon = document.getElementById("full-play-icon");
const fullPauseIcon = document.getElementById("full-pause-icon");
const fullNextBtn = document.getElementById("full-next-btn");
const fullMuteBtn = document.getElementById("full-mute-btn");
const fullVolOn = document.getElementById("full-vol-on");
const fullVolOff = document.getElementById("full-vol-off");
const fullVolumeSlider = document.getElementById("full-volume-slider");
const fullDriveContainer = document.getElementById("full-drive-container");
const shareTimestampBtn = document.getElementById("share-timestamp-btn");
const shareTimestampLabel = document.getElementById("share-timestamp-label");
const toggleDriveFrameBtn = document.getElementById("toggle-drive-frame-btn");
const playerDirectLink = document.getElementById("player-direct-link");

// Fila & Anotações
const autoplayNextCheckbox = document.getElementById("autoplay-next-checkbox");
const queueList = document.getElementById("queue-list");
const markMomentBtn = document.getElementById("mark-moment-btn");
const markMomentTime = document.getElementById("mark-moment-time");
const exportNotesWaBtn = document.getElementById("export-notes-wa-btn");
const noteBookmarks = document.getElementById("note-bookmarks");
const trackNotesTextarea = document.getElementById("track-notes-textarea");
const notesStatus = document.getElementById("notes-status");

/* ================= STORAGE SEGURO ================= */

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function saveJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // Ignora caso storage esteja indisponível
  }
}

/* ================= UTILITÁRIOS ================= */

function extractDriveId(val) {
  if (!val) return "";
  const str = String(val).trim();
  if (/^[a-zA-Z0-9_-]{10,80}$/.test(str)) return str;
  const match = str.match(/id=([a-zA-Z0-9_-]{10,80})/) || str.match(/\/d\/([a-zA-Z0-9_-]{10,80})/);
  return match ? match[1] : "";
}

function normalizeSearchText(str) {
  if (!str) return "";
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getTrackHook(track) {
  const raw = track && (track["gancho"] || track["Gancho"]);
  return raw ? String(raw).trim() : "";
}

function getTrackClimaxSeconds(track) {
  const raw = track && (track["segundo_climax"] ?? track["segundoClimax"] ?? track["Segundo_climax"]);
  const num = Number(raw);
  return isFinite(num) && num > 0 ? Math.floor(num) : 0;
}

function getTrackThemesList(track) {
  const raw = track && (track["temas_busca"] || track["temasBusca"] || track["Temas_busca"]);
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t).trim()).filter(Boolean);
  }
  return String(raw)
    .split(/[,;|]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function isNewVisitor() {
  return Object.keys(progressMap || {}).length === 0;
}

function getTrackId(track) {
  return extractDriveId(track["audio_id"] || track["áudio_id"] || track["audioId"] || track["audioUrl"]);
}

function getImageUrl(track) {
  const rawId = track["imagem_id"] || track["imagemId"] || track["imagemUrl"];
  const id = extractDriveId(rawId);
  return id ? `https://lh3.googleusercontent.com/d/${id}` : "";
}

function getAudioDirectUrl(track) {
  const id = getTrackId(track);
  return id ? `https://drive.google.com/file/d/${id}/view` : "#";
}

function parseDateBR(dateStr) {
  if (!dateStr) return 0;
  const parts = String(dateStr).trim().split("/");
  if (parts.length !== 3) return 0;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);
  if (!day || !month || !year) return 0;
  return new Date(year, month - 1, day).getTime() || 0;
}

function isRecentTrack(dateStr) {
  const ts = parseDateBR(dateStr);
  if (!ts) return false;
  const diffDays = (Date.now() - ts) / (1000 * 60 * 60 * 24);
  return diffDays >= -1 && diffDays <= 7;
}

function getMonthKey(dateStr) {
  if (!dateStr) return "";
  const parts = String(dateStr).trim().split("/");
  if (parts.length !== 3) return "";
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);
  if (!month || !year || month < 1 || month > 12) return "";
  return `${year}-${String(month).padStart(2, "0")}`;
}

function formatMonthLabel(monthKey) {
  if (!monthKey) return "";
  const parts = monthKey.split("-");
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${MONTH_NAMES[monthIdx] || parts[1]} ${parts[0]}`;
}

function extractServiceName(title) {
  if (!title) return "Outros";
  const cleaned = String(title).trim();
  const base = cleaned.split(/\s*[–—-]\s*\d{2}\/\d{2}\/\d{2,4}/)[0].trim();
  if (!base) return cleaned;
  const lower = base.toLowerCase();
  if (lower.includes("culto da família") || lower.includes("culto da familia")) return "Culto da Família";
  if (lower.includes("terças de oração") || lower.includes("tercas de oracao")) return "Terças de Oração";
  if (lower.includes("terças do espírito santo") || lower.includes("tercas do espirito santo")) return "Terças do Espírito Santo";
  if (lower.startsWith("terça") || lower.startsWith("terca")) return "Culto de Terça";
  return base;
}

function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatDurationMinutes(seconds) {
  if (!isFinite(seconds) || seconds < 60) return "";
  return `${Math.round(seconds / 60)} min`;
}

function getTrackDurationLabel(track) {
  const rawField = track["duracao"] || track["duração"];
  if (rawField && String(rawField).trim()) return String(rawField).trim();
  const id = getTrackId(track);
  const cachedSecs = durationsMap[id] || (progressMap[id] && progressMap[id].duration);
  return cachedSecs ? formatDurationMinutes(cachedSecs) : "";
}

function saveTrackDuration(audioId, durationSeconds) {
  if (!audioId || !isFinite(durationSeconds) || durationSeconds < 30) return;
  const rounded = Math.floor(durationSeconds);
  if (durationsMap[audioId] === rounded) return;
  durationsMap[audioId] = rounded;
  saveJsonStorage(DURATIONS_KEY, durationsMap);
}

function openMinisterProfile(ministerName) {
  if (!ministerName) return;
  const cleanName = String(ministerName).trim();
  activeQuickChip = "all";
  quickChipsWrap.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("is-selected", b.dataset.chip === "all"));
  searchInput.value = "";
  filterMonth.value = "";
  filterService.value = "";
  filterMinister.value = cleanName;
  applyFilters();
  if (ministerProfileBanner) {
    ministerProfileBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function renderMinisterProfileBanner() {
  const selectedMinister = filterMinister.value;
  if (!selectedMinister) {
    ministerProfileBanner.style.display = "none";
    ministerProfileBanner.innerHTML = "";
    return;
  }

  const ministerTracks = catalogTracks.filter((t) => (t["ministro"] || "").trim() === selectedMinister);
  if (ministerTracks.length === 0) {
    ministerProfileBanner.style.display = "none";
    return;
  }

  const trackWithImg = ministerTracks.find((t) => getImageUrl(t)) || ministerTracks[0];
  const imgUrl = getImageUrl(trackWithImg);
  const latestDate = ministerTracks[0]["data"] || "";
  const countLabel = `${ministerTracks.length} ${ministerTracks.length === 1 ? "ministração disponível" : "ministrações disponíveis"}`;
  const statsText = latestDate ? `${countLabel} • última em ${latestDate}` : countLabel;

  ministerProfileBanner.innerHTML = `
    <div class="minister-profile-avatar">${renderArtworkHtml(imgUrl, selectedMinister)}</div>
    <div class="minister-profile-info">
      <div class="minister-profile-kicker">Perfil do ministro</div>
      <div class="minister-profile-name">${escapeHtml(selectedMinister)}</div>
      <div class="minister-profile-stats">${escapeHtml(statsText)}</div>
    </div>
    <button type="button" class="minister-profile-close" id="close-minister-profile-btn">Ver todos</button>
  `;

  document.getElementById("close-minister-profile-btn").addEventListener("click", () => {
    filterMinister.value = "";
    applyFilters();
  });

  ministerProfileBanner.style.display = "flex";
}

function renderPersonalSummaryBanner() {
  if (activeQuickChip !== "saved") {
    personalSummaryBanner.style.display = "none";
    return;
  }

  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  let heardCount = 0;
  let totalSeconds = 0;

  Object.keys(progressMap).forEach((id) => {
    const p = progressMap[id];
    if (!p || !p.updatedAt || p.updatedAt < thirtyDaysAgo) return;
    const listenedSecs = p.completed ? (p.duration || 0) : (p.time || 0);
    if (p.completed || listenedSecs >= 60) {
      heardCount += 1;
      totalSeconds += listenedSecs;
    }
  });

  if (heardCount < 2) {
    personalSummaryBanner.style.display = "none";
    return;
  }

  const totalMins = Math.max(1, Math.round(totalSeconds / 60));
  const hours = Math.floor(totalMins / 60);
  const remMins = totalMins % 60;
  const timeLabel = hours > 0
    ? (remMins > 0 ? `${hours}h ${remMins}min` : `${hours}h`)
    : `${totalMins} min`;

  personalSummaryBanner.innerHTML = `Você ouviu <strong>${heardCount} ministrações</strong> nos últimos 30 dias (<strong>${timeLabel}</strong> na Palavra).`;
  personalSummaryBanner.style.display = "block";
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function renderArtworkHtml(imgUrl, altText) {
  if (imgUrl) {
    return `<img src="${imgUrl}" alt="${escapeHtml(altText)}" loading="lazy" onerror="this.onerror=null;this.src='logo-verbo.png';this.className='avatar-logo-fallback';" />`;
  }
  return `<img src="logo-verbo.png" alt="Verbo da Vida" class="avatar-logo-fallback" />`;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
}

/* ================= PROGRESSO, FAVORITOS E ANOTAÇÕES ================= */

function getTrackProgress(audioId) {
  return progressMap[audioId] || null;
}

function isTrackCompleted(audioId) {
  const p = progressMap[audioId];
  return Boolean(p && p.completed);
}

function saveTrackProgress(audioId, currentTime, duration, force) {
  if (!audioId || !isFinite(duration) || duration <= 0) return;
  const now = Date.now();
  if (!force && now - lastProgressSaveTs < 3000) return;
  lastProgressSaveTs = now;

  const pct = Math.min(100, Math.round((currentTime / duration) * 100));
  const completed = pct >= 93 || (duration - currentTime) <= 20;

  progressMap[audioId] = {
    time: completed ? 0 : Math.floor(currentTime),
    duration: Math.floor(duration),
    pct: completed ? 100 : pct,
    completed: completed,
    updatedAt: now
  };
  saveJsonStorage(PROGRESS_KEY, progressMap);
}

function toggleFavorite(audioId) {
  if (!audioId) return;
  if (favoritesSet.has(audioId)) {
    favoritesSet.delete(audioId);
    showToast("Removido dos salvos");
  } else {
    favoritesSet.add(audioId);
    showToast("Salvo na sua lista");
  }
  saveJsonStorage(FAVORITES_KEY, Array.from(favoritesSet));
  updateSavedCountBadge();
  syncPlayerFavoriteButtons();
  applyFilters();
}

function updateSavedCountBadge() {
  const count = favoritesSet.size;
  savedCountBadge.textContent = count;
  savedCountBadge.style.display = count > 0 ? "inline-block" : "none";
}

function syncPlayerFavoriteButtons() {
  const isFav = Boolean(activeTrackId && favoritesSet.has(activeTrackId));
  miniFavBtn.classList.toggle("is-fav", isFav);
  fullFavBtn.classList.toggle("is-fav", isFav);
}

function loadNotesForActiveTrack() {
  if (!activeTrackId) return;
  trackNotesTextarea.value = notesMap[activeTrackId] || "";
  renderNoteBookmarks();
}

function saveNotesForActiveTrack() {
  if (!activeTrackId) return;
  const text = trackNotesTextarea.value;
  if (text.trim()) {
    notesMap[activeTrackId] = text;
  } else {
    delete notesMap[activeTrackId];
  }
  saveJsonStorage(NOTES_KEY, notesMap);
  notesStatus.textContent = "Anotações salvas neste aparelho";
  renderNoteBookmarks();
}

function renderNoteBookmarks() {
  noteBookmarks.innerHTML = "";
  const text = trackNotesTextarea.value || "";
  const regex = /\[(\d{1,3}):(\d{2})\]/g;
  const seen = new Set();
  let match;
  while ((match = regex.exec(text)) !== null) {
    const label = `${match[1]}:${match[2]}`;
    if (seen.has(label)) continue;
    seen.add(label);
    const secs = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bookmark-chip";
    btn.textContent = `▶ ${label}`;
    btn.addEventListener("click", () => {
      if (!isDriveIframeMode && mainAudio.duration) {
        mainAudio.currentTime = Math.min(secs, mainAudio.duration);
        mainAudio.play().catch(() => {});
        switchFullTab("now");
      }
    });
    noteBookmarks.appendChild(btn);
  }
}

/* ================= COMPARTILHAMENTO WHATSAPP ================= */

function getShareUrl(track, timestampSeconds) {
  const audioId = getTrackId(track);
  const base = `${window.location.origin}${window.location.pathname}`;
  const tParam = timestampSeconds && timestampSeconds > 5 ? `&t=${Math.floor(timestampSeconds)}` : "";
  return `${base}?audio=${encodeURIComponent(audioId)}${tParam}`;
}

function shareTrackOnWhatsApp(track, timestampSeconds) {
  if (!track) return;
  const url = getShareUrl(track, timestampSeconds);
  const title = track["titulo"] || "Ministração";
  const minister = track["ministro"] ? ` com ${track["ministro"]}` : "";
  const datePart = track["data"] ? ` (${track["data"]})` : "";
  const momentPart = timestampSeconds && timestampSeconds > 5
    ? ` a partir de ${formatTime(timestampSeconds)}`
    : "";
  const text = `Ouça a ministração *${title}*${minister}${datePart}${momentPart} — Igreja Verbo da Vida Resende:\n${url}`;
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  showToast("Abrindo compartilhamento no WhatsApp...");
}

/* ================= CARREGAMENTO INSTANTÂNEO + CACHE ================= */

function normalizeAndSortTracks(rawList) {
  return (Array.isArray(rawList) ? rawList : []).sort((a, b) => {
    const diffData = parseDateBR(b["data"]) - parseDateBR(a["data"]);
    if (diffData !== 0) return diffData;
    return (parseInt(b["ordem"], 10) || 0) - (parseInt(a["ordem"], 10) || 0);
  });
}

async function fetchTracks() {
  const cached = loadJsonStorage(CACHE_KEY, null);
  if (Array.isArray(cached) && cached.length > 0) {
    catalogTracks = normalizeAndSortTracks(cached);
    populateFilters(catalogTracks);
    renderSearchThemesCloud();
    startFiniteSearchPlaceholder();
    applyFilters();
    showContent();
    checkDeepLink();
  } else {
    showLoading();
  }

  try {
    const response = await fetch(APPS_SCRIPT_API_URL, { method: "GET" });
    if (!response.ok) throw new Error(`Erro na API (${response.status})`);

    const freshRaw = await response.json();
    const freshSorted = normalizeAndSortTracks(freshRaw);

    if (!cached || JSON.stringify(catalogTracks) !== JSON.stringify(freshSorted)) {
      catalogTracks = freshSorted;
      saveJsonStorage(CACHE_KEY, catalogTracks);
      populateFilters(catalogTracks);
      renderSearchThemesCloud();
      startFiniteSearchPlaceholder();
      applyFilters();
      showContent();
    }
    checkDeepLink();
  } catch (error) {
    console.error("Erro ao carregar catálogo:", error);
    if (!cached) {
      showError("Não foi possível carregar as gravações no momento. Tente novamente.");
    }
  }
}

function checkDeepLink() {
  if (deepLinkHandled || catalogTracks.length === 0) return;
  const params = new URLSearchParams(window.location.search);
  const targetAudioId = params.get("audio");
  const startTimeParam = parseInt(params.get("t"), 10);

  if (!targetAudioId) {
    deepLinkHandled = true;
    return;
  }

  const found = catalogTracks.find((t) => getTrackId(t) === targetAudioId);
  if (found) {
    deepLinkHandled = true;
    playTrack(found, true, !isNaN(startTimeParam) && startTimeParam > 0 ? startTimeParam : null);
  }
}

/* ================= FILTROS (CHIPS + MÊS/CULTO/MINISTRO) ================= */

function populateFilters(tracks) {
  const prevMonth = filterMonth.value;
  const prevService = filterService.value;
  const prevMinister = filterMinister.value;

  const monthsSet = new Set();
  const servicesSet = new Set();
  const ministersSet = new Set();

  tracks.forEach((t) => {
    const mKey = getMonthKey(t["data"]);
    if (mKey) monthsSet.add(mKey);
    const svc = extractServiceName(t["titulo"]);
    if (svc) servicesSet.add(svc);
    const min = (t["ministro"] || "").trim();
    if (min) ministersSet.add(min);
  });

  const sortedMonths = Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
  const sortedServices = Array.from(servicesSet).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const sortedMinisters = Array.from(ministersSet).sort((a, b) => a.localeCompare(b, "pt-BR"));

  filterMonth.innerHTML = `<option value="">Todos os meses</option>` +
    sortedMonths.map((k) => `<option value="${escapeHtml(k)}">${escapeHtml(formatMonthLabel(k))}</option>`).join("");

  filterService.innerHTML = `<option value="">Todos os cultos</option>` +
    sortedServices.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");

  filterMinister.innerHTML = `<option value="">Todos os ministros</option>` +
    sortedMinisters.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("");

  if (sortedMonths.includes(prevMonth)) filterMonth.value = prevMonth;
  if (sortedServices.includes(prevService)) filterService.value = prevService;
  if (sortedMinisters.includes(prevMinister)) filterMinister.value = prevMinister;
}

function hasActiveFilters() {
  return Boolean(
    activeQuickChip !== "all" ||
    searchInput.value.trim() ||
    filterMonth.value ||
    filterService.value ||
    filterMinister.value
  );
}

function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedMonth = filterMonth.value;
  const selectedService = filterService.value;
  const selectedMinister = filterMinister.value;

  clearSearchBtn.style.display = query ? "block" : "none";
  resetFiltersBtn.style.display = hasActiveFilters() ? "inline-block" : "none";

  currentFilteredTracks = catalogTracks.filter((item) => {
    const audioId = getTrackId(item);
    const svc = extractServiceName(item["titulo"]);

    if (activeQuickChip === "unplayed" && isTrackCompleted(audioId)) return false;
    if (activeQuickChip === "saved" && !favoritesSet.has(audioId)) return false;
    if (activeQuickChip === "familia" && svc !== "Culto da Família") return false;
    if (activeQuickChip === "tercas" && !svc.toLowerCase().includes("terça")) return false;

    if (selectedMonth && getMonthKey(item["data"]) !== selectedMonth) return false;
    if (selectedService && svc !== selectedService) return false;
    if (selectedMinister && (item["ministro"] || "").trim() !== selectedMinister) return false;

    if (query) {
      const normQuery = normalizeSearchText(query);
      const haystack = normalizeSearchText([
        item["titulo"],
        item["ministro"],
        item["data"],
        item["descricao"],
        getTrackHook(item),
        getTrackThemesList(item).join(" ")
      ].filter(Boolean).join(" "));
      if (!haystack.includes(normQuery)) {
        return false;
      }
    }
    return true;
  });

  renderCatalog();
  renderQueueList();
}

/* ================= RENDERIZAÇÃO ================= */

function getMostRecentInProgressTrack() {
  let bestTrack = null;
  let bestUpdated = 0;
  catalogTracks.forEach((t) => {
    const id = getTrackId(t);
    const p = progressMap[id];
    if (p && !p.completed && p.time >= 15 && p.duration > 0 && p.updatedAt > bestUpdated) {
      bestUpdated = p.updatedAt;
      bestTrack = t;
    }
  });
  return bestTrack;
}

function renderResumeSection() {
  const resumeTrack = getMostRecentInProgressTrack();
  if (!resumeTrack || hasActiveFilters()) {
    resumeSection.style.display = "none";
    return;
  }

  const audioId = getTrackId(resumeTrack);
  const p = progressMap[audioId];
  const remainingMins = Math.max(1, Math.ceil((p.duration - p.time) / 60));
  const imgUrl = getImageUrl(resumeTrack);

  resumeContainer.innerHTML = `
    <article class="resume-card" id="resume-card-el">
      <div class="resume-avatar">${renderArtworkHtml(imgUrl, resumeTrack["ministro"] || "Ministro")}</div>
      <div class="resume-info">
        <div class="resume-title">${escapeHtml(resumeTrack["titulo"] || "")}</div>
        <div class="resume-sub">Parou em ${formatTime(p.time)} • faltam ${remainingMins} min</div>
      </div>
      <button type="button" class="resume-btn">
        <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        Retomar
      </button>
      <div class="card-progress-bar" style="width: ${p.pct}%;"></div>
    </article>
  `;

  document.getElementById("resume-card-el").addEventListener("click", () => {
    playTrack(resumeTrack, false, p.time);
  });

  resumeSection.style.display = "block";
}

function renderCatalog() {
  renderResumeSection();
  renderMinisterProfileBanner();
  renderPersonalSummaryBanner();
  const filtering = hasActiveFilters();

  if (!filtering && catalogTracks.length > 0) {
    renderFeatured(catalogTracks[0]);
    featuredSection.style.display = "block";
    catalogHeadingLabel.textContent = "Ministrações anteriores";
    renderTrackList(catalogTracks.slice(1), catalogTracks.length);
  } else {
    featuredSection.style.display = "none";
    catalogHeadingLabel.textContent = activeQuickChip === "saved" ? "Ministrações salvas" : "Resultados encontrados";
    renderTrackList(currentFilteredTracks, currentFilteredTracks.length);
  }
}

function getEqHtml(audioId) {
  if (activeTrackId !== audioId) return "";
  const pausedClass = mainAudio.paused ? "is-paused" : "";
  return `<span class="eq-bars ${pausedClass}" aria-hidden="true"><span></span><span></span><span></span></span>`;
}

function renderFeatured(track) {
  const audioId = getTrackId(track);
  const imgUrl = getImageUrl(track);
  const isActive = activeTrackId === audioId;
  const isFav = favoritesSet.has(audioId);
  const p = getTrackProgress(audioId);
  const hook = getTrackHook(track);
  const climaxSec = getTrackClimaxSeconds(track);
  const canPreview = climaxSec > 0 && Boolean(GOOGLE_DRIVE_API_KEY && GOOGLE_DRIVE_API_KEY.trim());
  const headline = hook || track["titulo"] || "";
  const progressBar = p && p.pct > 0
    ? `<div class="card-progress-bar ${p.completed ? "is-done" : ""}" style="width: ${p.pct}%;"></div>`
    : "";

  featuredContainer.innerHTML = `
    <article class="featured-card ${isActive ? "is-active" : ""}" id="featured-${audioId}">
      <div class="featured-avatar">
        ${renderArtworkHtml(imgUrl, `Foto de ${track["ministro"] || "Ministro"}`)}
      </div>
      <div class="featured-body">
        <div class="featured-meta-top">
          <span class="featured-badge">Mais recente</span>
          <span class="featured-date">${escapeHtml([track["data"], getTrackDurationLabel(track)].filter(Boolean).join(" • "))}</span>
          ${p && p.completed ? `<span class="badge-played">Ouvido ✓</span>` : ""}
        </div>
        <h2 class="featured-title ${hook ? "is-hook-title" : ""}">${escapeHtml(headline)} ${getEqHtml(audioId)}</h2>
        ${track["ministro"] ? `<div class="featured-minister"><span class="minister-link" id="featured-minister-link" role="button" tabindex="0" title="Ver todas as ministrações deste ministro">${escapeHtml(track["ministro"])}</span></div>` : ""}
        ${hook ? `<div class="featured-service-sub">${escapeHtml(track["titulo"] || "")}</div>` : (track["descricao"] ? `<p class="featured-desc">${escapeHtml(track["descricao"])}</p>` : "")}
        <div class="featured-actions">
          <button type="button" class="btn-primary-play" id="featured-play-btn">
            <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            ${p && !p.completed && p.time >= 15 ? `Continuar (${formatTime(p.time)})` : "Ouvir agora"}
          </button>
          ${canPreview ? `<button type="button" class="btn-preview-pill ${isNewVisitor() ? "is-new-visitor" : ""}" id="featured-preview-btn" title="Ouvir 25 segundos do ponto alto da mensagem">
            <svg viewBox="0 0 24 24"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6L12 2z"/></svg>
            Ouvir trecho (25s)
          </button>` : ""}
          <button type="button" class="btn-whatsapp-pill" id="featured-share-btn">
            <svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.02c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.14.11-1.84-.11-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.26-5.04-4.46-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1 2.08 1.31 2.38 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.71-.17 1.39z"/></svg>
            WhatsApp
          </button>
          <button type="button" class="fav-icon-btn ${isFav ? "is-fav" : ""}" id="featured-fav-btn" aria-label="Salvar">
            <svg viewBox="0 0 24 24"><path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3z"/></svg>
          </button>
        </div>
      </div>
      ${progressBar}
    </article>
  `;

  document.getElementById("featured-play-btn").addEventListener("click", () => {
    playTrack(track, false, p && !p.completed && p.time >= 15 ? p.time : null);
  });
  const featPreviewBtn = document.getElementById("featured-preview-btn");
  if (featPreviewBtn) {
    featPreviewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      playPreviewSegment(track, false);
    });
  }
  document.getElementById("featured-share-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    shareTrackOnWhatsApp(track, 0);
  });
  document.getElementById("featured-fav-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleFavorite(audioId);
  });
  const featMinLink = document.getElementById("featured-minister-link");
  if (featMinLink) {
    featMinLink.addEventListener("click", (e) => {
      e.stopPropagation();
      openMinisterProfile(track["ministro"]);
    });
  }
}

function renderTrackList(tracks, totalCount) {
  tracksContainer.innerHTML = "";

  if (totalCount === 0) {
    const emptyMsg = activeQuickChip === "saved"
      ? "Você ainda não salvou nenhuma ministração. Toque no coração em qualquer culto para guardar aqui."
      : "Nenhuma gravação encontrada com os filtros selecionados.";
    tracksContainer.innerHTML = `<div class="state-card"><p>${emptyMsg}</p></div>`;
    resultsMeta.textContent = "0 gravações encontradas";
    return;
  }

  resultsMeta.textContent = `${totalCount} ${totalCount === 1 ? "gravação disponível" : "gravações disponíveis"}`;

  let lastMonthKey = "";

  tracks.forEach((track) => {
    const monthKey = getMonthKey(track["data"]);
    if (monthKey && monthKey !== lastMonthKey) {
      lastMonthKey = monthKey;
      const divider = document.createElement("div");
      divider.className = "month-group-divider";
      divider.innerHTML = `<span class="month-group-label">${escapeHtml(formatMonthLabel(monthKey))}</span><span class="month-group-line"></span>`;
      tracksContainer.appendChild(divider);
    }

    const audioId = getTrackId(track);
    const imgUrl = getImageUrl(track);
    const isFav = favoritesSet.has(audioId);
    const p = getTrackProgress(audioId);
    const hasNotes = Boolean(notesMap[audioId] && notesMap[audioId].trim());
    const showNew = isRecentTrack(track["data"]) && !(p && p.completed);
    const durLabel = getTrackDurationLabel(track);
    const hook = getTrackHook(track);
    const climaxSec = getTrackClimaxSeconds(track);
    const canPreview = climaxSec > 0 && Boolean(GOOGLE_DRIVE_API_KEY && GOOGLE_DRIVE_API_KEY.trim());
    const cardHeadline = hook || track["titulo"] || "";

    const card = document.createElement("article");
    card.className = `track-card ${activeTrackId === audioId ? "is-active" : ""}`;
    card.id = `card-${audioId}`;

    const progressBar = p && p.pct > 0
      ? `<div class="card-progress-bar ${p.completed ? "is-done" : ""}" style="width: ${p.pct}%;"></div>`
      : "";

    card.innerHTML = `
      <div class="track-avatar-wrap">
        ${renderArtworkHtml(imgUrl, `Foto de ${track["ministro"] || "Ministro"}`)}
      </div>
      <div class="track-details">
        <div class="track-title-row">
          <h3 class="track-title ${hook ? "is-hook-title" : ""}" title="${escapeHtml(cardHeadline)}">${escapeHtml(cardHeadline)}</h3>
          ${getEqHtml(audioId)}
        </div>
        ${track["ministro"] ? `<div class="track-minister"><span class="minister-link" role="button" tabindex="0" title="Ver todas as ministrações deste ministro">${escapeHtml(track["ministro"])}</span></div>` : ""}
        ${hook ? `<div class="track-sub-origin">${escapeHtml(track["titulo"] || "")}</div>` : (track["descricao"] ? `<p class="track-description">${escapeHtml(track["descricao"])}</p>` : "")}
        <div class="track-meta-row">
          <span class="track-date-tag">${escapeHtml([track["data"], durLabel].filter(Boolean).join(" • "))}</span>
          ${canPreview ? `<button type="button" class="track-preview-chip" title="Ouvir 25 segundos do ponto alto"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Trecho 25s</button>` : ""}
          ${showNew ? `<span class="badge-new">Novo</span>` : ""}
          ${p && p.completed ? `<span class="badge-played">Ouvido ✓</span>` : ""}
          ${hasNotes ? `<span class="badge-notes">Com anotações</span>` : ""}
        </div>
      </div>
      <div class="track-actions">
        <button class="fav-icon-btn ${isFav ? "is-fav" : ""}" type="button" aria-label="Salvar nos favoritos" title="Salvar">
          <svg viewBox="0 0 24 24"><path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3z"/></svg>
        </button>
        <button class="share-icon-btn" type="button" aria-label="Compartilhar no WhatsApp" title="Compartilhar no WhatsApp">
          <svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.02c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.14.11-1.84-.11-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.26-5.04-4.46-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1 2.08 1.31 2.38 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.71-.17 1.39z"/></svg>
        </button>
        <button class="play-action-btn" type="button" aria-label="Tocar ${escapeHtml(track["titulo"])}">
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
      </div>
      ${progressBar}
    `;

    const previewChip = card.querySelector(".track-preview-chip");
    if (previewChip) {
      previewChip.addEventListener("click", (e) => {
        e.stopPropagation();
        playPreviewSegment(track, false);
      });
    }

    const minLink = card.querySelector(".minister-link");
    if (minLink) {
      minLink.addEventListener("click", (e) => {
        e.stopPropagation();
        openMinisterProfile(track["ministro"]);
      });
    }

    card.querySelector(".fav-icon-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorite(audioId);
    });

    card.querySelector(".share-icon-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      shareTrackOnWhatsApp(track, 0);
    });

    card.addEventListener("click", () => {
      if (activeTrackId === audioId && !isDriveIframeMode && mainAudio.src) {
        togglePlayPause();
        return;
      }
      const resumeAt = p && !p.completed && p.time >= 15 ? p.time : null;
      playTrack(track, false, resumeAt);
    });

    tracksContainer.appendChild(card);
  });
}

function renderQueueList() {
  const list = currentFilteredTracks.length > 0 ? currentFilteredTracks : catalogTracks;
  queueList.innerHTML = "";
  list.forEach((track) => {
    const id = getTrackId(track);
    const item = document.createElement("div");
    item.className = `queue-item ${id === activeTrackId ? "is-current" : ""}`;
    item.innerHTML = `
      <div class="queue-art">${renderArtworkHtml(getImageUrl(track), track["ministro"] || "Ministro")}</div>
      <div class="queue-info">
        <div class="queue-item-title">${escapeHtml(track["titulo"] || "")}</div>
        <div class="queue-item-meta">${escapeHtml([track["ministro"], track["data"]].filter(Boolean).join(" • "))}</div>
      </div>
      ${id === activeTrackId ? getEqHtml(id) : ""}
    `;
    item.addEventListener("click", () => {
      playTrack(track, true, null);
      switchFullTab("now");
    });
    queueList.appendChild(item);
  });
}

/* ================= PLAYER ESTILO YOUTUBE MUSIC ================= */

function getActiveTrack() {
  return catalogTracks.find((t) => getTrackId(t) === activeTrackId) || null;
}

function updateAmbientGlow(track) {
  const svc = extractServiceName(track["titulo"]);
  if (svc === "Culto da Família") {
    fullBackdrop.style.setProperty("--ambient-glow", "rgba(2, 132, 199, 0.36)");
  } else if (svc.toLowerCase().includes("oração") || svc.toLowerCase().includes("oracao")) {
    fullBackdrop.style.setProperty("--ambient-glow", "rgba(217, 119, 6, 0.30)");
  } else {
    fullBackdrop.style.setProperty("--ambient-glow", "rgba(37, 99, 235, 0.34)");
  }
}

function syncPlayPauseIcons(isPlaying) {
  miniPlayIcon.style.display = isPlaying ? "none" : "block";
  miniPauseIcon.style.display = isPlaying ? "block" : "none";
  fullPlayIcon.style.display = isPlaying ? "none" : "block";
  fullPauseIcon.style.display = isPlaying ? "block" : "none";
  document.querySelectorAll(".eq-bars").forEach((el) => {
    el.classList.toggle("is-paused", !isPlaying);
  });
}

function setSliderFill(sliderEl, pctValue) {
  if (!sliderEl) return;
  const clamped = Math.max(0, Math.min(100, Number(pctValue) || 0));
  sliderEl.style.setProperty("--pct", `${clamped}%`);
}

function syncVolumeUI() {
  const muted = mainAudio.muted || mainAudio.volume === 0;
  const val = muted ? 0 : mainAudio.volume;
  const volPct = Math.round(val * 100);
  miniVolumeSlider.value = val;
  fullVolumeSlider.value = val;
  setSliderFill(miniVolumeSlider, volPct);
  setSliderFill(fullVolumeSlider, volPct);
  miniVolOn.style.display = muted ? "none" : "block";
  miniVolOff.style.display = muted ? "block" : "none";
  fullVolOn.style.display = muted ? "none" : "block";
  fullVolOff.style.display = muted ? "block" : "none";
}

function switchFullTab(tabName) {
  document.querySelectorAll(".ytm-tab-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tab === tabName);
  });
  document.querySelectorAll(".ytm-tab-panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === `tab-panel-${tabName}`);
  });
  if (tabName === "queue") renderQueueList();
  if (tabName === "notes") loadNotesForActiveTrack();
}

function ensureDesktopSideTab() {
  if (window.innerWidth >= 960) {
    const activeTabBtn = document.querySelector(".ytm-tab-btn.is-active");
    if (!activeTabBtn || activeTabBtn.dataset.tab === "now") {
      switchFullTab("queue");
    }
  }
}

function openFullPlayer() {
  fullPlayer.classList.add("is-open");
  fullPlayer.setAttribute("aria-hidden", "false");
  document.body.classList.add("player-expanded");
  ensureDesktopSideTab();
  if (isDriveIframeMode) renderDriveIframeInActiveView();
}

function closeFullPlayer() {
  fullPlayer.classList.remove("is-open");
  fullPlayer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("player-expanded");
  if (isDriveIframeMode) renderDriveIframeInActiveView();
}

function playTrack(track, autoExpand, seekToSeconds, previewConfig) {
  const audioId = getTrackId(track);
  activeTrackId = audioId;
  isDriveIframeMode = false;
  pendingSeekSeconds = seekToSeconds && seekToSeconds > 0 ? seekToSeconds : null;

  if (previewConfig && previewConfig.active) {
    previewState = {
      active: true,
      ended: false,
      audioId: audioId,
      startSec: previewConfig.startSec,
      endSec: previewConfig.endSec
    };
  } else {
    clearPreviewState();
  }

  updateAmbientGlow(track);
  syncPlayerFavoriteButtons();
  loadNotesForActiveTrack();
  renderCatalog();
  renderQueueList();

  const imgUrl = getImageUrl(track);
  const hookText = getTrackHook(track);
  const origTitle = track["titulo"] || "Gravação do Culto";
  const titleText = hookText || origTitle;
  const ministerText = track["ministro"] || "Igreja Verbo da Vida Resende";
  const dateText = track["data"] || "";
  const climaxSec = getTrackClimaxSeconds(track);

  miniArtWrap.innerHTML = renderArtworkHtml(imgUrl, ministerText);
  miniTitle.textContent = titleText;
  miniMeta.textContent = [ministerText, dateText].filter(Boolean).join(" • ");
  miniDriveFallback.style.display = "none";
  miniDriveFallback.innerHTML = "";
  miniProgressTrack.style.display = "block";

  fullArtWrap.innerHTML = renderArtworkHtml(imgUrl, ministerText);
  fullTitle.textContent = titleText;
  fullTitle.classList.toggle("is-hook-title", Boolean(hookText));
  fullMinister.textContent = ministerText;
  fullDate.textContent = hookText ? [origTitle, dateText].filter(Boolean).join(" • ") : dateText;
  fullDescription.textContent = hookText ? "" : (track["descricao"] || "");
  if (fullClimaxBtn) {
    fullClimaxBtn.style.display = (climaxSec > 0 && GOOGLE_DRIVE_API_KEY) ? "inline-flex" : "none";
  }
  updatePreviewBannerUI();
  fullNativeControls.style.display = "flex";
  fullDriveContainer.style.display = "none";
  fullDriveContainer.innerHTML = "";
  toggleDriveFrameBtn.style.display = GOOGLE_DRIVE_API_KEY ? "inline-flex" : "none";
  toggleDriveFrameBtn.textContent = "Usar player do Google Drive";
  playerDirectLink.href = getAudioDirectUrl(track);

  miniProgressFill.style.width = "0%";
  fullSeekSlider.value = 0;
  setSliderFill(fullSeekSlider, 0);
  miniTime.textContent = "0:00 / 0:00";
  fullCurrentTime.textContent = "0:00";
  fullDuration.textContent = "0:00";
  shareTimestampLabel.textContent = "0:00";
  markMomentTime.textContent = "0:00";

  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: titleText,
        artist: ministerText,
        album: "Áudios dos Cultos • Verbo da Vida Resende",
        artwork: imgUrl ? [{ src: imgUrl, sizes: "512x512", type: "image/jpeg" }] : []
      });
      navigator.mediaSession.setActionHandler("play", () => { mainAudio.play().catch(() => {}); });
      navigator.mediaSession.setActionHandler("pause", () => { mainAudio.pause(); });
      navigator.mediaSession.setActionHandler("previoustrack", () => playAdjacent(-1));
      navigator.mediaSession.setActionHandler("nexttrack", () => playAdjacent(1));
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (details && typeof details.seekTime === "number" && isFinite(mainAudio.duration)) {
          mainAudio.currentTime = Math.max(0, Math.min(details.seekTime, mainAudio.duration));
          updateMediaSessionPosition();
        }
      });
    } catch (e) {
      // Ignora se navegador não suportar
    }
  }

  miniPlayer.style.display = "block";
  if (autoExpand) openFullPlayer();

  if (GOOGLE_DRIVE_API_KEY && GOOGLE_DRIVE_API_KEY.trim()) {
    miniPlayer.classList.remove("is-drive-mode");
    shareTimestampBtn.style.display = "inline-flex";
    mainAudio.src = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(audioId)}?alt=media&key=${encodeURIComponent(GOOGLE_DRIVE_API_KEY.trim())}`;
    mainAudio.load();
    const playPromise = mainAudio.play();
    if (playPromise !== undefined) {
      playPromise.then(() => syncPlayPauseIcons(true)).catch(() => syncPlayPauseIcons(false));
    }
  } else {
    switchToDriveIframe();
  }
}

function togglePlayPause() {
  if (!activeTrackId) return;
  if (isDriveIframeMode) {
    openFullPlayer();
    return;
  }
  if (mainAudio.paused) {
    mainAudio.play().catch(() => {});
  } else {
    mainAudio.pause();
  }
}

function playAdjacent(step) {
  const list = currentFilteredTracks.length > 0 ? currentFilteredTracks : catalogTracks;
  if (list.length === 0 || !activeTrackId) return;
  const idx = list.findIndex((t) => getTrackId(t) === activeTrackId);
  if (idx === -1) return;
  const nextIdx = (idx + step + list.length) % list.length;
  playTrack(list[nextIdx], fullPlayer.classList.contains("is-open"), null);
}

function renderDriveIframeInActiveView() {
  if (!activeTrackId) return;
  const previewUrl = `https://drive.google.com/file/d/${activeTrackId}/preview`;
  const iframeHtml = `<iframe src="${previewUrl}" class="drive-audio-frame" allow="autoplay" title="Player do Google Drive"></iframe>`;

  if (fullPlayer.classList.contains("is-open")) {
    miniDriveFallback.style.display = "none";
    miniDriveFallback.innerHTML = "";
    fullDriveContainer.innerHTML = iframeHtml;
    fullDriveContainer.style.display = "block";
  } else {
    fullDriveContainer.style.display = "none";
    fullDriveContainer.innerHTML = "";
    miniDriveFallback.innerHTML = iframeHtml;
    miniDriveFallback.style.display = "block";
  }
}

function switchToDriveIframe() {
  if (!activeTrackId) return;
  isDriveIframeMode = true;
  mainAudio.pause();
  syncPlayPauseIcons(false);
  miniPlayer.classList.add("is-drive-mode");
  fullNativeControls.style.display = "none";
  miniProgressTrack.style.display = "none";
  shareTimestampBtn.style.display = "none";
  toggleDriveFrameBtn.style.display = GOOGLE_DRIVE_API_KEY ? "inline-flex" : "none";
  toggleDriveFrameBtn.textContent = "Voltar ao player padrão";
  renderDriveIframeInActiveView();
}

function switchToNativePlayer() {
  if (!activeTrackId || !GOOGLE_DRIVE_API_KEY) return;
  isDriveIframeMode = false;
  miniPlayer.classList.remove("is-drive-mode");
  fullDriveContainer.style.display = "none";
  fullDriveContainer.innerHTML = "";
  miniDriveFallback.style.display = "none";
  miniDriveFallback.innerHTML = "";
  fullNativeControls.style.display = "flex";
  miniProgressTrack.style.display = "block";
  shareTimestampBtn.style.display = "inline-flex";
  toggleDriveFrameBtn.textContent = "Usar player do Google Drive";
  if (mainAudio.src) mainAudio.play().catch(() => {});
}

/* ================= EVENTOS ================= */

mainAudio.addEventListener("play", () => syncPlayPauseIcons(true));
mainAudio.addEventListener("pause", () => {
  syncPlayPauseIcons(false);
  if (activeTrackId && !previewState.active) {
    saveTrackProgress(activeTrackId, mainAudio.currentTime, mainAudio.duration, true);
    renderResumeSection();
  }
});

mainAudio.addEventListener("ended", () => {
  if (activeTrackId) {
    saveTrackProgress(activeTrackId, mainAudio.duration || 1, mainAudio.duration || 1, true);
    renderCatalog();
  }
  if (autoplayNextCheckbox.checked) {
    playAdjacent(1);
  }
});

mainAudio.addEventListener("loadedmetadata", () => {
  const dur = mainAudio.duration || 0;
  fullDuration.textContent = formatTime(dur);
  if (activeTrackId && dur > 0) {
    saveTrackDuration(activeTrackId, dur);
  }
  if (pendingSeekSeconds !== null && dur > 0) {
    const safeSeek = Math.min(pendingSeekSeconds, Math.max(0, dur - 5));
    mainAudio.currentTime = safeSeek;
    if (previewState.active && previewState.audioId === activeTrackId) {
      previewState.startSec = safeSeek;
      previewState.endSec = Math.min(dur, safeSeek + PREVIEW_DURATION_SECS);
      updatePreviewBannerUI();
    }
    pendingSeekSeconds = null;
  }
});

mainAudio.addEventListener("timeupdate", () => {
  const dur = mainAudio.duration || 0;
  const cur = mainAudio.currentTime || 0;
  const pct = dur > 0 ? (cur / dur) * 100 : 0;
  const curFmt = formatTime(cur);
  const durFmt = formatTime(dur);

  miniProgressFill.style.width = `${pct}%`;
  fullSeekSlider.value = pct;
  setSliderFill(fullSeekSlider, pct);
  miniTime.textContent = `${curFmt} / ${durFmt}`;
  fullCurrentTime.textContent = curFmt;
  fullDuration.textContent = durFmt;
  shareTimestampLabel.textContent = curFmt;
  markMomentTime.textContent = curFmt;

  if (previewState.active && previewState.audioId === activeTrackId && !previewState.ended) {
    const remaining = Math.ceil(previewState.endSec - cur);
    if (remaining <= 0) {
      previewState.ended = true;
      mainAudio.pause();
      updatePreviewBannerUI();
    } else {
      updatePreviewBannerUI(remaining);
    }
  } else if (activeTrackId && cur > 5 && dur > 0 && !previewState.active) {
    saveTrackProgress(activeTrackId, cur, dur, false);
  }
});

mainAudio.addEventListener("error", () => {
  if (mainAudio.src && activeTrackId && !isDriveIframeMode) {
    switchToDriveIframe();
  }
});

miniProgressTrack.addEventListener("click", (e) => {
  if (!mainAudio.duration || isDriveIframeMode) return;
  const rect = miniProgressTrack.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  if (previewState.active) clearPreviewState();
  mainAudio.currentTime = ratio * mainAudio.duration;
});

fullSeekSlider.addEventListener("input", () => {
  const val = parseFloat(fullSeekSlider.value) || 0;
  setSliderFill(fullSeekSlider, val);
  if (!mainAudio.duration || isDriveIframeMode) return;
  if (previewState.active) clearPreviewState();
  mainAudio.currentTime = (val / 100) * mainAudio.duration;
});

window.addEventListener("resize", () => {
  if (fullPlayer.classList.contains("is-open")) {
    ensureDesktopSideTab();
  }
});

function setVolume(val) {
  mainAudio.volume = Math.max(0, Math.min(1, parseFloat(val)));
  mainAudio.muted = mainAudio.volume === 0;
  syncVolumeUI();
}

function toggleMute() {
  mainAudio.muted = !mainAudio.muted;
  if (!mainAudio.muted && mainAudio.volume === 0) mainAudio.volume = 0.8;
  syncVolumeUI();
}

miniVolumeSlider.addEventListener("input", (e) => setVolume(e.target.value));
fullVolumeSlider.addEventListener("input", (e) => setVolume(e.target.value));
miniMuteBtn.addEventListener("click", toggleMute);
fullMuteBtn.addEventListener("click", toggleMute);

miniPlayBtn.addEventListener("click", togglePlayPause);
fullPlayBtn.addEventListener("click", togglePlayPause);
miniPrevBtn.addEventListener("click", () => playAdjacent(-1));
fullPrevBtn.addEventListener("click", () => playAdjacent(-1));
miniNextBtn.addEventListener("click", () => playAdjacent(1));
fullNextBtn.addEventListener("click", () => playAdjacent(1));

miniTrackTrigger.addEventListener("click", openFullPlayer);
miniTrackTrigger.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    openFullPlayer();
  }
});
miniExpandBtn.addEventListener("click", openFullPlayer);
fullCollapseBtn.addEventListener("click", closeFullPlayer);

miniFavBtn.addEventListener("click", () => toggleFavorite(activeTrackId));
fullFavBtn.addEventListener("click", () => toggleFavorite(activeTrackId));

miniShareBtn.addEventListener("click", () => shareTrackOnWhatsApp(getActiveTrack(), 0));
fullShareBtn.addEventListener("click", () => shareTrackOnWhatsApp(getActiveTrack(), 0));
shareTimestampBtn.addEventListener("click", () => {
  shareTrackOnWhatsApp(getActiveTrack(), mainAudio.currentTime || 0);
});

toggleDriveFrameBtn.addEventListener("click", () => {
  if (isDriveIframeMode) switchToNativePlayer();
  else switchToDriveIframe();
});

miniCloseBtn.addEventListener("click", () => {
  if (activeTrackId) saveTrackProgress(activeTrackId, mainAudio.currentTime, mainAudio.duration, true);
  mainAudio.pause();
  mainAudio.removeAttribute("src");
  mainAudio.load();
  clearPreviewState();
  isDriveIframeMode = false;
  activeTrackId = null;
  miniDriveFallback.innerHTML = "";
  fullDriveContainer.innerHTML = "";
  closeFullPlayer();
  miniPlayer.style.display = "none";
  renderCatalog();
});

// Abas do player expandido
document.querySelectorAll(".ytm-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchFullTab(btn.dataset.tab));
});

// Anotações
trackNotesTextarea.addEventListener("input", saveNotesForActiveTrack);
markMomentBtn.addEventListener("click", () => {
  const stamp = `[${formatTime(mainAudio.currentTime || 0)}] `;
  const cur = trackNotesTextarea.value;
  trackNotesTextarea.value = cur ? `${cur}\n${stamp}` : stamp;
  trackNotesTextarea.focus();
  saveNotesForActiveTrack();
});

exportNotesWaBtn.addEventListener("click", () => {
  const track = getActiveTrack();
  const noteText = trackNotesTextarea.value.trim();
  if (!noteText) {
    showToast("Escreva uma anotação antes de compartilhar");
    return;
  }
  const header = track ? `*Anotações — ${track["titulo"]}* (${track["ministro"] || ""})\n\n` : "*Minhas anotações do culto*\n\n";
  const link = track ? `\n\nOuvir novamente: ${getShareUrl(track, 0)}` : "";
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(header + noteText + link)}`, "_blank", "noopener,noreferrer");
});

// Chips rápidos
quickChipsWrap.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip-btn");
  if (!btn) return;
  activeQuickChip = btn.dataset.chip;
  quickChipsWrap.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("is-selected", b === btn));
  applyFilters();
});

searchInput.addEventListener("input", applyFilters);
filterMonth.addEventListener("change", applyFilters);
filterService.addEventListener("change", applyFilters);
filterMinister.addEventListener("change", applyFilters);

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  applyFilters();
  searchInput.focus();
});

resetFiltersBtn.addEventListener("click", () => {
  activeQuickChip = "all";
  quickChipsWrap.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("is-selected", b.dataset.chip === "all"));
  searchInput.value = "";
  filterMonth.value = "";
  filterService.value = "";
  filterMinister.value = "";
  applyFilters();
});

retryBtn.addEventListener("click", fetchTracks);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && fullPlayer.classList.contains("is-open")) {
    closeFullPlayer();
  }
});

// PWA: registro do Service Worker e botão de instalar
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  pwaInstallBtn.style.display = "inline-flex";
});

pwaInstallBtn.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  pwaInstallBtn.style.display = "none";
});

function showLoading() {
  loadingState.style.display = "flex";
  errorState.style.display = "none";
  resumeSection.style.display = "none";
  featuredSection.style.display = "none";
  catalogSection.style.display = "none";
}

function showContent() {
  loadingState.style.display = "none";
  errorState.style.display = "none";
  catalogSection.style.display = "block";
}

function showError(msg) {
  loadingState.style.display = "none";
  errorMessage.textContent = msg;
  errorState.style.display = "block";
  resumeSection.style.display = "none";
  featuredSection.style.display = "none";
  catalogSection.style.display = "none";
}

document.addEventListener("DOMContentLoaded", () => {
  syncVolumeUI();
  updateSavedCountBadge();
  fetchTracks();
});


/* ================= V7: MEDIASESSION POSITION, BUFFERING, SWIPE-DOWN E ATALHOS ================= */

function setBufferingState(isBuffering) {
  miniPlayBtn.classList.toggle("is-buffering", isBuffering);
  fullPlayBtn.classList.toggle("is-buffering", isBuffering);
}

function updateMediaSessionPosition() {
  if (!("mediaSession" in navigator) || typeof navigator.mediaSession.setPositionState !== "function") return;
  const dur = mainAudio.duration;
  const pos = mainAudio.currentTime;
  if (!isFinite(dur) || dur <= 0 || !isFinite(pos) || pos < 0) return;
  try {
    navigator.mediaSession.setPositionState({
      duration: dur,
      playbackRate: 1,
      position: Math.min(pos, dur)
    });
  } catch (e) {
    // Ignora caso navegador não suporte
  }
}

mainAudio.addEventListener("waiting", () => setBufferingState(true));
mainAudio.addEventListener("loadstart", () => {
  if (mainAudio.src && !isDriveIframeMode) setBufferingState(true);
});
mainAudio.addEventListener("playing", () => {
  setBufferingState(false);
  updateMediaSessionPosition();
});
mainAudio.addEventListener("canplay", () => setBufferingState(false));
mainAudio.addEventListener("pause", () => {
  setBufferingState(false);
  updateMediaSessionPosition();
});
mainAudio.addEventListener("seeked", updateMediaSessionPosition);
mainAudio.addEventListener("error", () => setBufferingState(false));

// Gesto arrastar para baixo (swipe-down) para minimizar player no celular
(function initSwipeDownPlayer() {
  const sheet = document.querySelector(".ytm-full-sheet");
  if (!sheet) return;
  let startY = 0;
  let deltaY = 0;
  let tracking = false;

  sheet.addEventListener("touchstart", (e) => {
    if (window.innerWidth >= 960 || !fullPlayer.classList.contains("is-open")) return;
    if (e.target.closest("input, textarea, select, button, .queue-list")) return;
    if (sheet.scrollTop > 4) return;
    startY = e.touches[0].clientY;
    deltaY = 0;
    tracking = true;
    fullPlayer.classList.add("is-dragging");
  }, { passive: true });

  sheet.addEventListener("touchmove", (e) => {
    if (!tracking) return;
    const currentY = e.touches[0].clientY;
    deltaY = Math.max(0, currentY - startY);
    if (deltaY > 8) {
      fullPlayer.style.transform = `translateY(${deltaY}px)`;
    }
  }, { passive: true });

  sheet.addEventListener("touchend", () => {
    if (!tracking) return;
    tracking = false;
    fullPlayer.classList.remove("is-dragging");
    fullPlayer.style.transform = "";
    if (deltaY > 90) {
      closeFullPlayer();
    }
    deltaY = 0;
  }, { passive: true });
})();

// Atalho de teclado Espaço (Play/Pause) fora de campos de texto
document.addEventListener("keydown", (e) => {
  if (e.key !== " ") return;
  const tag = document.activeElement ? document.activeElement.tagName : "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") return;
  if (activeTrackId && !isDriveIframeMode) {
    e.preventDefault();
    togglePlayPause();
  }
});

// Aviso discreto de conexão offline/online
window.addEventListener("offline", () => showToast("Sem conexão com a internet"));
window.addEventListener("online", () => showToast("Conexão restabelecida"));


/* ================= V9: PREVIEW 25S, OVERLAY DE TEMAS E BUSCA HUMANA ================= */

function clearPreviewState() {
  previewState = { active: false, ended: false, audioId: null, startSec: 0, endSec: 0 };
  updatePreviewBannerUI();
}

function updatePreviewBannerUI(remainingSecs) {
  if (!miniPreviewBar || !fullPreviewBar) return;
  if (!previewState.active) {
    miniPreviewBar.style.display = "none";
    fullPreviewBar.style.display = "none";
    return;
  }

  let msg = "Trecho em destaque (25s)";
  if (previewState.ended) {
    msg = "Gostou da palavra? Ouça o culto completo";
  } else if (typeof remainingSecs === "number" && remainingSecs > 0) {
    msg = `Trecho em destaque • ${remainingSecs}s restantes`;
  }

  miniPreviewText.textContent = msg;
  fullPreviewText.textContent = msg;
  miniPreviewContinueBtn.style.display = previewState.ended ? "inline-flex" : "none";
  fullPreviewContinueBtn.style.display = previewState.ended ? "inline-flex" : "none";
  miniPreviewBar.style.display = "flex";
  fullPreviewBar.style.display = "flex";
}

function playPreviewSegment(track, autoExpand) {
  if (!track) return;
  const climaxSec = getTrackClimaxSeconds(track);
  if (!climaxSec) {
    playTrack(track, autoExpand, null);
    return;
  }
  const startSec = climaxSec;
  const endSec = climaxSec + PREVIEW_DURATION_SECS;
  playTrack(track, autoExpand, startSec, { active: true, startSec, endSec });
  showToast(`Ouvindo trecho em destaque (${formatTime(startSec)})`);
}

function playActiveTrackFromStart() {
  const track = getActiveTrack();
  if (!track) return;
  clearPreviewState();
  if (!isDriveIframeMode && mainAudio.src) {
    mainAudio.currentTime = 0;
    mainAudio.play().catch(() => {});
  } else {
    playTrack(track, fullPlayer.classList.contains("is-open"), 0);
  }
}

function continueActiveTrackFromHere() {
  clearPreviewState();
  if (!isDriveIframeMode && mainAudio.src) {
    mainAudio.play().catch(() => {});
  }
}

if (miniPreviewFullBtn) miniPreviewFullBtn.addEventListener("click", playActiveTrackFromStart);
if (fullPreviewFullBtn) fullPreviewFullBtn.addEventListener("click", playActiveTrackFromStart);
if (miniPreviewContinueBtn) miniPreviewContinueBtn.addEventListener("click", continueActiveTrackFromHere);
if (fullPreviewContinueBtn) fullPreviewContinueBtn.addEventListener("click", continueActiveTrackFromHere);
if (fullClimaxBtn) {
  fullClimaxBtn.addEventListener("click", () => {
    const track = getActiveTrack();
    if (track) playPreviewSegment(track, true);
  });
}

function collectCatalogThemes() {
  const freqMap = new Map();
  catalogTracks.forEach((track) => {
    getTrackThemesList(track).forEach((theme) => {
      const key = normalizeSearchText(theme);
      if (!key) return;
      const existing = freqMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        freqMap.set(key, { label: theme, count: 1 });
      }
    });
  });
  return Array.from(freqMap.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "pt-BR"))
    .slice(0, 14);
}

function renderSearchThemesCloud() {
  if (!searchThemesCloud || !searchThemesSection) return;
  const themes = collectCatalogThemes();
  if (themes.length === 0) {
    searchThemesSection.style.display = "none";
    searchThemesCloud.innerHTML = "";
    return;
  }

  searchThemesSection.style.display = "block";
  searchThemesCloud.innerHTML = "";
  themes.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-bubble-btn";
    btn.innerHTML = `${escapeHtml(item.label)} <span class="theme-bubble-count">${item.count}</span>`;
    btn.addEventListener("click", () => {
      searchInput.value = item.label;
      overlaySearchInput.value = item.label;
      closeSearchOverlay();
      applyFilters();
      catalogSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    searchThemesCloud.appendChild(btn);
  });
}

function openSearchOverlay() {
  if (!searchOverlay) return;
  stopFiniteSearchPlaceholder();
  renderSearchThemesCloud();
  overlaySearchInput.value = searchInput.value;
  overlayClearBtn.style.display = overlaySearchInput.value ? "block" : "none";
  searchOverlay.classList.add("is-open");
  searchOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("search-overlay-open");
  setTimeout(() => overlaySearchInput.focus(), 40);
}

function closeSearchOverlay() {
  if (!searchOverlay || !searchOverlay.classList.contains("is-open")) return;
  searchOverlay.classList.remove("is-open");
  searchOverlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("search-overlay-open");
}

function stopFiniteSearchPlaceholder() {
  typingPlaceholderStopped = true;
  if (typingTimerId) {
    clearTimeout(typingTimerId);
    typingTimerId = null;
  }
  searchInput.placeholder = "Buscar por tema, ministro ou o que você precisa...";
}

function startFiniteSearchPlaceholder() {
  if (typingPlaceholderStopped || !searchInput || searchInput.value.trim()) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    stopFiniteSearchPlaceholder();
    return;
  }

  const realThemes = collectCatalogThemes().slice(0, 3).map((t) => t.label.toLowerCase());
  const samples = realThemes.length >= 2 ? realThemes : ["fé", "paz", "oração"];
  const phrases = samples.map((t) => `Mensagem sobre ${t}...`);

  let phraseIdx = 0;
  let charIdx = 0;
  let deleting = false;

  function step() {
    if (typingPlaceholderStopped || document.activeElement === searchInput || searchInput.value.trim()) {
      stopFiniteSearchPlaceholder();
      return;
    }

    const current = phrases[phraseIdx];
    if (!deleting) {
      charIdx += 1;
      searchInput.placeholder = current.slice(0, charIdx);
      if (charIdx >= current.length) {
        if (phraseIdx >= phrases.length - 1) {
          typingTimerId = setTimeout(stopFiniteSearchPlaceholder, 1800);
          return;
        }
        deleting = true;
        typingTimerId = setTimeout(step, 1400);
      } else {
        typingTimerId = setTimeout(step, 58);
      }
    } else {
      charIdx -= 1;
      searchInput.placeholder = current.slice(0, Math.max(0, charIdx));
      if (charIdx <= 0) {
        deleting = false;
        phraseIdx += 1;
        typingTimerId = setTimeout(step, 320);
      } else {
        typingTimerId = setTimeout(step, 32);
      }
    }
  }

  typingTimerId = setTimeout(step, 1200);
}

function surpriseMeWithWord() {
  if (catalogTracks.length === 0) return;
  const unplayed = catalogTracks.filter((t) => !isTrackCompleted(getTrackId(t)));
  const pool = unplayed.length > 0 ? unplayed : catalogTracks;
  const withClimax = pool.filter((t) => getTrackClimaxSeconds(t) > 0);
  const candidates = withClimax.length > 0 ? withClimax : pool;
  const picked = candidates[Math.floor(Math.random() * candidates.length)];

  closeSearchOverlay();
  if (getTrackClimaxSeconds(picked) > 0 && GOOGLE_DRIVE_API_KEY) {
    playPreviewSegment(picked, true);
  } else {
    playTrack(picked, true, null);
    showToast("Uma palavra escolhida para você hoje");
  }
}

searchInput.addEventListener("focus", openSearchOverlay);
searchInput.addEventListener("click", openSearchOverlay);

if (overlaySearchInput) {
  overlaySearchInput.addEventListener("input", () => {
    searchInput.value = overlaySearchInput.value;
    overlayClearBtn.style.display = overlaySearchInput.value ? "block" : "none";
    applyFilters();
  });
  overlaySearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      closeSearchOverlay();
      if (searchInput.value.trim()) {
        catalogSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  });
}

if (overlayClearBtn) {
  overlayClearBtn.addEventListener("click", () => {
    overlaySearchInput.value = "";
    searchInput.value = "";
    overlayClearBtn.style.display = "none";
    applyFilters();
    overlaySearchInput.focus();
  });
}

if (searchOverlayBackdrop) searchOverlayBackdrop.addEventListener("click", closeSearchOverlay);
if (searchOverlayClose) searchOverlayClose.addEventListener("click", closeSearchOverlay);
if (surpriseWordBtn) surpriseWordBtn.addEventListener("click", surpriseMeWithWord);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && searchOverlay && searchOverlay.classList.contains("is-open")) {
    closeSearchOverlay();
  }
});

window.addEventListener("scroll", () => {
  if (!typingPlaceholderStopped && window.scrollY > 80) {
    stopFiniteSearchPlaceholder();
  }
}, { passive: true });
