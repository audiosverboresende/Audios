/**
 * Catálogo de Áudios dos Cultos — Igreja Verbo da Vida Resende
 * API: Google Apps Script Web App
 */
const APPS_SCRIPT_API_URL = "https://script.google.com/macros/s/AKfycbye7jKb6wMGN1g66CeCmMNfd7yaOtvdqpuMYhy1TQBxQ7-0LpUtCUC03ZWUHTej36RP/exec";
const CACHE_KEY = "vdv_resende_audios_cache_v1";
// Opcional (Recomendado): cole aqui sua Google Drive API Key restrita ao domínio github.io para streaming instantâneo no player nativo
const GOOGLE_DRIVE_API_KEY = "AIzaSyBJWR7bH_RB1s5hZPVcD2MejLs32OW6l7o";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

let catalogTracks = [];
let currentFilteredTracks = [];
let activeTrackId = null;
let isDriveIframeMode = false;
let deepLinkHandled = false;
let toastTimer = null;

// Elementos principais
const featuredSection = document.getElementById("featured-section");
const featuredContainer = document.getElementById("featured-container");
const catalogSection = document.getElementById("catalog-section");
const catalogHeadingLabel = document.getElementById("catalog-heading-label");
const tracksContainer = document.getElementById("tracks-container");
const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const errorMessage = document.getElementById("error-message");
const retryBtn = document.getElementById("retry-btn");
const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search");
const filterMonth = document.getElementById("filter-month");
const filterService = document.getElementById("filter-service");
const filterMinister = document.getElementById("filter-minister");
const resetFiltersBtn = document.getElementById("reset-filters-btn");
const resultsMeta = document.getElementById("results-meta");
const toastEl = document.getElementById("toast");

// Áudio nativo
const mainAudio = document.getElementById("main-audio");

// Mini-player YouTube Music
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
const miniShareBtn = document.getElementById("mini-share-btn");
const miniExpandBtn = document.getElementById("mini-expand-btn");
const miniCloseBtn = document.getElementById("mini-close-btn");
const miniDriveFallback = document.getElementById("mini-drive-fallback");

// Player expandido YouTube Music
const fullPlayer = document.getElementById("ytm-full-player");
const fullCollapseBtn = document.getElementById("full-collapse-btn");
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
const toggleDriveFrameBtn = document.getElementById("toggle-drive-frame-btn");
const playerDirectLink = document.getElementById("player-direct-link");

/* ================= UTILITÁRIOS ================= */

function extractDriveId(val) {
  if (!val) return "";
  if (/^[a-zA-Z0-9_-]{25,}$/.test(val)) return val;
  const match = val.match(/id=([a-zA-Z0-9_-]+)/) || val.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : val;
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
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${MONTH_NAMES[monthIdx] || parts[1]} ${year}`;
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
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("is-visible");
  }, 2600);
}

/* ================= COMPARTILHAMENTO WHATSAPP ================= */

function getShareUrl(track) {
  const audioId = getTrackId(track);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?audio=${encodeURIComponent(audioId)}`;
}

function shareTrackOnWhatsApp(track) {
  if (!track) return;
  const url = getShareUrl(track);
  const title = track["titulo"] || "Ministração";
  const minister = track["ministro"] ? ` com ${track["ministro"]}` : "";
  const datePart = track["data"] ? ` (${track["data"]})` : "";
  const text = `Ouça a ministração *${title}*${minister}${datePart} — Igreja Verbo da Vida Resende:\n${url}`;
  const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
  showToast("Abrindo compartilhamento no WhatsApp...");
}

/* ================= CACHE LOCAL + CARREGAMENTO ================= */

function normalizeAndSortTracks(rawList) {
  return (Array.isArray(rawList) ? rawList : []).sort((a, b) => {
    const diffData = parseDateBR(b["data"]) - parseDateBR(a["data"]);
    if (diffData !== 0) return diffData;
    return (parseInt(b["ordem"], 10) || 0) - (parseInt(a["ordem"], 10) || 0);
  });
}

function readCachedTracks() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch (e) {
    return null;
  }
  return null;
}

function saveCachedTracks(tracks) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(tracks));
  } catch (e) {
    // Ignora erro caso localStorage esteja indisponível
  }
}

async function fetchTracks() {
  const cached = readCachedTracks();
  if (cached) {
    catalogTracks = normalizeAndSortTracks(cached);
    populateFilters(catalogTracks);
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
    const prevSerialized = JSON.stringify(catalogTracks);
    const nextSerialized = JSON.stringify(freshSorted);

    if (!cached || prevSerialized !== nextSerialized) {
      catalogTracks = freshSorted;
      saveCachedTracks(catalogTracks);
      populateFilters(catalogTracks);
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
  if (!targetAudioId) {
    deepLinkHandled = true;
    return;
  }

  const found = catalogTracks.find((t) => getTrackId(t) === targetAudioId);
  if (found) {
    deepLinkHandled = true;
    playTrack(found, true);
    setTimeout(() => {
      const card = document.getElementById(`card-${targetAudioId}`);
      if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 250);
  }
}

/* ================= FILTROS (MÊS, CULTO, MINISTRO) ================= */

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
    if (selectedMonth && getMonthKey(item["data"]) !== selectedMonth) return false;
    if (selectedService && extractServiceName(item["titulo"]) !== selectedService) return false;
    if (selectedMinister && (item["ministro"] || "").trim() !== selectedMinister) return false;

    if (query) {
      const title = (item["titulo"] || "").toLowerCase();
      const minister = (item["ministro"] || "").toLowerCase();
      const date = (item["data"] || "").toLowerCase();
      const desc = (item["descricao"] || "").toLowerCase();
      if (!title.includes(query) && !minister.includes(query) && !date.includes(query) && !desc.includes(query)) {
        return false;
      }
    }
    return true;
  });

  renderCatalog();
}

/* ================= RENDERIZAÇÃO ================= */

function renderCatalog() {
  const filtering = hasActiveFilters();

  if (!filtering && catalogTracks.length > 0) {
    renderFeatured(catalogTracks[0]);
    featuredSection.style.display = "block";
    catalogHeadingLabel.textContent = "Ministrações anteriores";
    renderTrackList(catalogTracks.slice(1), catalogTracks.length);
  } else {
    featuredSection.style.display = "none";
    catalogHeadingLabel.textContent = "Resultados encontrados";
    renderTrackList(currentFilteredTracks, currentFilteredTracks.length);
  }
}

function renderFeatured(track) {
  const audioId = getTrackId(track);
  const imgUrl = getImageUrl(track);
  const isActive = activeTrackId === audioId;

  featuredContainer.innerHTML = `
    <article class="featured-card ${isActive ? "is-active" : ""}" id="featured-${audioId}">
      <div class="featured-avatar">
        ${renderArtworkHtml(imgUrl, `Foto de ${track["ministro"] || "Ministro"}`)}
      </div>
      <div class="featured-body">
        <div class="featured-meta-top">
          <span class="featured-badge">Mais recente</span>
          <span class="featured-date">${escapeHtml(track["data"] || "")}</span>
        </div>
        <h2 class="featured-title">${escapeHtml(track["titulo"] || "")}</h2>
        ${track["ministro"] ? `<div class="featured-minister">${escapeHtml(track["ministro"])}</div>` : ""}
        ${track["descricao"] ? `<p class="featured-desc">${escapeHtml(track["descricao"])}</p>` : ""}
        <div class="featured-actions">
          <button type="button" class="btn-primary-play" id="featured-play-btn">
            <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            Ouvir agora
          </button>
          <button type="button" class="btn-whatsapp-pill" id="featured-share-btn" aria-label="Compartilhar no WhatsApp">
            <svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.02c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.14.11-1.84-.11-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.26-5.04-4.46-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1 2.08 1.31 2.38 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.71-.17 1.39z"/></svg>
            WhatsApp
          </button>
        </div>
      </div>
    </article>
  `;

  document.getElementById("featured-play-btn").addEventListener("click", () => {
    playTrack(track, false);
  });

  document.getElementById("featured-share-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    shareTrackOnWhatsApp(track);
  });
}

function renderTrackList(tracks, totalCount) {
  tracksContainer.innerHTML = "";

  if (totalCount === 0) {
    tracksContainer.innerHTML = `
      <div class="state-card">
        <p>Nenhuma gravação encontrada com os filtros selecionados.</p>
      </div>
    `;
    resultsMeta.textContent = "0 gravações encontradas";
    return;
  }

  resultsMeta.textContent = `${totalCount} ${totalCount === 1 ? "gravação disponível" : "gravações disponíveis"}`;

  tracks.forEach((track) => {
    const audioId = getTrackId(track);
    const imgUrl = getImageUrl(track);
    const card = document.createElement("article");
    card.className = `track-card ${activeTrackId === audioId ? "is-active" : ""}`;
    card.id = `card-${audioId}`;

    card.innerHTML = `
      <div class="track-avatar-wrap">
        ${renderArtworkHtml(imgUrl, `Foto de ${track["ministro"] || "Ministro"}`)}
      </div>
      <div class="track-details">
        <h3 class="track-title" title="${escapeHtml(track["titulo"])}">${escapeHtml(track["titulo"])}</h3>
        ${track["ministro"] ? `<div class="track-minister">${escapeHtml(track["ministro"])}</div>` : ""}
        ${track["descricao"] ? `<p class="track-description">${escapeHtml(track["descricao"])}</p>` : ""}
        <div class="track-date-tag">${escapeHtml(track["data"] || "")}</div>
      </div>
      <div class="track-actions">
        <button class="share-icon-btn" type="button" aria-label="Compartilhar no WhatsApp" title="Compartilhar no WhatsApp">
          <svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.02c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.14.11-1.84-.11-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.26-5.04-4.46-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1 2.08 1.31 2.38 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.71-.17 1.39z"/></svg>
        </button>
        <button class="play-action-btn" type="button" aria-label="Tocar ${escapeHtml(track["titulo"])}">
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
      </div>
    `;

    card.querySelector(".share-icon-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      shareTrackOnWhatsApp(track);
    });

    card.addEventListener("click", () => {
      if (activeTrackId === audioId && !isDriveIframeMode && mainAudio.src) {
        togglePlayPause();
        return;
      }
      playTrack(track, false);
    });

    tracksContainer.appendChild(card);
  });
}

/* ================= PLAYER ESTILO YOUTUBE MUSIC ================= */

function getActiveTrack() {
  return catalogTracks.find((t) => getTrackId(t) === activeTrackId) || null;
}

function updateActiveCardHighlight() {
  document.querySelectorAll(".track-card, .featured-card").forEach((el) => {
    el.classList.remove("is-active");
  });
  if (!activeTrackId) return;
  const c1 = document.getElementById(`card-${activeTrackId}`);
  const c2 = document.getElementById(`featured-${activeTrackId}`);
  if (c1) c1.classList.add("is-active");
  if (c2) c2.classList.add("is-active");
}

function syncPlayPauseIcons(isPlaying) {
  miniPlayIcon.style.display = isPlaying ? "none" : "block";
  miniPauseIcon.style.display = isPlaying ? "block" : "none";
  fullPlayIcon.style.display = isPlaying ? "none" : "block";
  fullPauseIcon.style.display = isPlaying ? "block" : "none";
}

function syncVolumeUI() {
  const muted = mainAudio.muted || mainAudio.volume === 0;
  const val = muted ? 0 : mainAudio.volume;
  miniVolumeSlider.value = val;
  fullVolumeSlider.value = val;
  miniVolOn.style.display = muted ? "none" : "block";
  miniVolOff.style.display = muted ? "block" : "none";
  fullVolOn.style.display = muted ? "none" : "block";
  fullVolOff.style.display = muted ? "block" : "none";
}

function openFullPlayer() {
  fullPlayer.classList.add("is-open");
  fullPlayer.setAttribute("aria-hidden", "false");
  document.body.classList.add("player-expanded");
  if (isDriveIframeMode) {
    renderDriveIframeInActiveView();
  }
}

function closeFullPlayer() {
  fullPlayer.classList.remove("is-open");
  fullPlayer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("player-expanded");
  if (isDriveIframeMode) {
    renderDriveIframeInActiveView();
  }
}

function playTrack(track, autoExpand) {
  const audioId = getTrackId(track);
  activeTrackId = audioId;
  isDriveIframeMode = false;

  updateActiveCardHighlight();

  const imgUrl = getImageUrl(track);
  const titleText = track["titulo"] || "Gravação do Culto";
  const ministerText = track["ministro"] || "Igreja Verbo da Vida Resende";
  const dateText = track["data"] || "";

  // Mini-player
  miniArtWrap.innerHTML = renderArtworkHtml(imgUrl, ministerText);
  miniTitle.textContent = titleText;
  miniMeta.textContent = [ministerText, dateText].filter(Boolean).join(" • ");
  miniDriveFallback.style.display = "none";
  miniDriveFallback.innerHTML = "";
  miniProgressTrack.style.display = "block";

  // Player expandido
  fullArtWrap.innerHTML = renderArtworkHtml(imgUrl, ministerText);
  fullTitle.textContent = titleText;
  fullMinister.textContent = ministerText;
  fullDate.textContent = dateText;
  fullDescription.textContent = track["descricao"] || "";
  fullNativeControls.style.display = "flex";
  fullDriveContainer.style.display = "none";
  fullDriveContainer.innerHTML = "";
  toggleDriveFrameBtn.textContent = "Usar player do Google Drive";
  playerDirectLink.href = getAudioDirectUrl(track);

  // Reset progresso
  miniProgressFill.style.width = "0%";
  fullSeekSlider.value = 0;
  miniTime.textContent = "0:00 / 0:00";
  fullCurrentTime.textContent = "0:00";
  fullDuration.textContent = "0:00";

  // MediaSession (tela de bloqueio do celular)
  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: titleText,
        artist: ministerText,
        album: "Áudios dos Cultos • Verbo Resende",
        artwork: imgUrl ? [{ src: imgUrl, sizes: "512x512", type: "image/jpeg" }] : []
      });
      navigator.mediaSession.setActionHandler("previoustrack", () => playAdjacent(-1));
      navigator.mediaSession.setActionHandler("nexttrack", () => playAdjacent(1));
    } catch (e) {
      // Ignora se navegador não suportar
    }
  }

  miniPlayer.style.display = "block";
  if (autoExpand) {
    openFullPlayer();
  }

  // Se houver API Key do Google Drive configurada, usa streaming nativo instantâneo (HTTP 206 Range)
  if (GOOGLE_DRIVE_API_KEY && GOOGLE_DRIVE_API_KEY.trim()) {
    miniPlayer.classList.remove("is-drive-mode");
    mainAudio.src = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(audioId)}?alt=media&key=${encodeURIComponent(GOOGLE_DRIVE_API_KEY.trim())}`;
    mainAudio.load();
    const playPromise = mainAudio.play();
    if (playPromise !== undefined) {
      playPromise.then(() => syncPlayPauseIcons(true)).catch(() => syncPlayPauseIcons(false));
    }
  } else {
    // Sem API Key, vai direto ao player do Drive sem perder tempo esperando erro do link bloqueado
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
  playTrack(list[nextIdx], fullPlayer.classList.contains("is-open"));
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
  toggleDriveFrameBtn.textContent = "Usar player do Google Drive";
  if (mainAudio.src) {
    mainAudio.play().catch(() => {});
  }
}

/* ================= EVENTOS DO ÁUDIO E CONTROLES ================= */

mainAudio.addEventListener("play", () => syncPlayPauseIcons(true));
mainAudio.addEventListener("pause", () => syncPlayPauseIcons(false));
mainAudio.addEventListener("ended", () => playAdjacent(1));

mainAudio.addEventListener("timeupdate", () => {
  const dur = mainAudio.duration || 0;
  const cur = mainAudio.currentTime || 0;
  const pct = dur > 0 ? (cur / dur) * 100 : 0;
  miniProgressFill.style.width = `${pct}%`;
  fullSeekSlider.value = pct;
  miniTime.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
  fullCurrentTime.textContent = formatTime(cur);
  fullDuration.textContent = formatTime(dur);
});

mainAudio.addEventListener("loadedmetadata", () => {
  const dur = mainAudio.duration || 0;
  fullDuration.textContent = formatTime(dur);
  miniTime.textContent = `0:00 / ${formatTime(dur)}`;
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
  mainAudio.currentTime = ratio * mainAudio.duration;
});

fullSeekSlider.addEventListener("input", () => {
  if (!mainAudio.duration || isDriveIframeMode) return;
  mainAudio.currentTime = (parseFloat(fullSeekSlider.value) / 100) * mainAudio.duration;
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

miniShareBtn.addEventListener("click", () => shareTrackOnWhatsApp(getActiveTrack()));
fullShareBtn.addEventListener("click", () => shareTrackOnWhatsApp(getActiveTrack()));

toggleDriveFrameBtn.addEventListener("click", () => {
  if (isDriveIframeMode) {
    switchToNativePlayer();
  } else {
    switchToDriveIframe();
  }
});

miniCloseBtn.addEventListener("click", () => {
  mainAudio.pause();
  mainAudio.removeAttribute("src");
  mainAudio.load();
  isDriveIframeMode = false;
  activeTrackId = null;
  miniDriveFallback.innerHTML = "";
  fullDriveContainer.innerHTML = "";
  closeFullPlayer();
  miniPlayer.style.display = "none";
  updateActiveCardHighlight();
});

/* ================= ESTADOS E EVENTOS DE BUSCA/FILTRO ================= */

function showLoading() {
  loadingState.style.display = "block";
  errorState.style.display = "none";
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
  featuredSection.style.display = "none";
  catalogSection.style.display = "none";
}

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

document.addEventListener("DOMContentLoaded", () => {
  syncVolumeUI();
  fetchTracks();
});
