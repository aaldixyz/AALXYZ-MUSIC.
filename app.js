(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const audio = $("audio");
  const state = {
    current: null, queue: [], queueIndex: -1, localTracks: [], recent: [],
    favorites: load("aalxyz_favorites", []), playlists: load("aalxyz_playlists", []),
    theme: load("aalxyz_theme", "system"), repeat: false, shuffle: false,
    libraryFilter: "all", objectUrls: new Map()
  };

  function load(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
    catch (_) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (err) { console.warn("Penyimpanan lokal tidak tersedia:", err); }
  }
  function safeText(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }
  function trackId(track) { return track.id || `${track.source}:${track.title}:${track.artist}`; }
  function isFavorite(track) { return state.favorites.some(x => x.id === trackId(track)); }
  function persistFavorites() { save("aalxyz_favorites", state.favorites); }
  function setTheme(mode) {
    state.theme = mode;
    const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.body.classList.toggle("dark", dark);
    $("themeBtn").textContent = dark ? "☼" : "◐";
    document.querySelector('meta[name="theme-color"]').content = dark ? "#101013" : "#f7f7f8";
    save("aalxyz_theme", mode);
  }
  function showPage(page) {
    document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === `page-${page}`));
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === page));
    if (page === "library") renderLibrary();
    if (page === "local") renderLocal();
    if (page === "playlists") renderPlaylists();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function coverMarkup(track, large=false) {
    if (track.image) return `<img class="${large ? "" : "track-cover"}" src="${safeText(track.image)}" alt="" onerror="this.style.display='none'">`;
    return `<div class="${large ? "cover-symbol" : "track-cover"}">AX</div>`;
  }
  function renderTrackList(container, tracks, emptyMessage) {
    if (!tracks.length) { container.className = "track-list empty-state"; container.textContent = emptyMessage; return; }
    container.className = "track-list";
    container.innerHTML = tracks.map((t, i) => `
      <div class="track-row">
        ${t.image ? `<img class="track-cover" src="${safeText(t.image)}" alt="" onerror="this.style.display='none'">` : `<div class="track-cover">♫</div>`}
        <button class="track-info track-play" data-index="${i}" style="border:0;background:none;text-align:left;color:inherit;padding:0">
          <b>${safeText(t.title)}</b><small>${safeText(t.artist || "Artis tidak diketahui")}${t.source === "local" ? " · Lokal" : ""}</small>
        </button>
        <button class="track-action track-fav" data-index="${i}" aria-label="Favorit">${isFavorite(t) ? "♥" : "♡"}</button>
        <button class="track-action track-more" data-index="${i}" aria-label="Pilihan">•••</button>
      </div>`).join("");
    container.querySelectorAll(".track-play").forEach(btn => btn.addEventListener("click", () => playCollection(tracks, Number(btn.dataset.index))));
    container.querySelectorAll(".track-fav").forEach(btn => btn.addEventListener("click", () => toggleFavorite(tracks[Number(btn.dataset.index)])));
    container.querySelectorAll(".track-more").forEach(btn => btn.addEventListener("click", () => addToPlaylistPrompt(tracks[Number(btn.dataset.index)])));
  }
  function renderRecent() { renderTrackList($("recentList"), state.recent.slice(0, 4), "Belum ada lagu diputar. Pilih musik dari menu Cari atau Lokal."); }
  function renderLibrary() {
    let tracks = [];
    if (state.libraryFilter === "favorites") tracks = state.favorites;
    else if (state.libraryFilter === "recent") tracks = state.recent;
    else tracks = [...state.favorites, ...state.recent.filter(t => !state.favorites.some(f => f.id === t.id))];
    renderTrackList($("libraryList"), tracks, "Belum ada lagu di bagian ini. Putar musik atau tandai lagu sebagai favorit.");
  }
  function renderLocal() {
    $("localCount").textContent = `${state.localTracks.length} lagu`;
    renderTrackList($("localList"), state.localTracks, "Belum ada file yang dipilih.");
  }
  function renderPlaylists() {
    const el = $("playlistList");
    if (!state.playlists.length) { el.className = "playlist-grid empty-state"; el.textContent = "Playlist buatanmu akan muncul di sini."; return; }
    el.className = "playlist-grid";
    el.innerHTML = state.playlists.map((p,i) => `<article class="playlist-card"><div class="playlist-art">♫</div><b>${safeText(p.name)}</b><small>${p.tracks.length} lagu</small><button data-open="${i}">Lihat playlist</button> <button data-delete="${i}">Hapus</button></article>`).join("");
    el.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => {
      const p = state.playlists[Number(b.dataset.open)];
      renderTrackList($("libraryList"), p.tracks, "Playlist ini belum memiliki lagu.");
      showPage("library");
    }));
    el.querySelectorAll("[data-delete]").forEach(b => b.addEventListener("click", () => {
      const i = Number(b.dataset.delete);
      if (confirm(`Hapus playlist "${state.playlists[i].name}"?`)) { state.playlists.splice(i,1); save("aalxyz_playlists",state.playlists); renderPlaylists(); }
    }));
  }
  function toggleFavorite(track) {
    const id = trackId(track);
    if (isFavorite(track)) state.favorites = state.favorites.filter(t => t.id !== id);
    else state.favorites.unshift({ ...track, id });
    persistFavorites(); renderLibrary(); renderRecent(); renderLocal(); updatePlayer();
  }
  function playCollection(tracks, index) {
    state.queue = tracks.slice(); state.queueIndex = index;
    playTrack(state.queue[state.queueIndex]);
  }
  function playTrack(track) {
    if (!track) return;
    state.current = track;
    audio.pause();
    audio.src = track.url;
    audio.load();
    audio.play().then(() => updatePlayButtons()).catch(err => {
      updatePlayButtons();
      if (err && err.name !== "AbortError") setStatus("Tekan tombol play untuk memulai audio, atau periksa koneksi dan sumber lagu.");
    });
    state.recent = [track, ...state.recent.filter(t => trackId(t) !== trackId(track))].slice(0, 30);
    save("aalxyz_recent", state.recent.map(t => t.source === "local" ? { ...t, url: "" } : t));
    updatePlayer(); renderRecent();
  }
  function nextTrack(direction=1) {
    if (!state.queue.length) return;
    let next;
    if (state.shuffle && state.queue.length > 1) {
      do { next = Math.floor(Math.random() * state.queue.length); } while (next === state.queueIndex);
    } else next = state.queueIndex + direction;
    if (next < 0 || next >= state.queue.length) {
      if (state.repeat) next = direction > 0 ? 0 : state.queue.length - 1;
      else { if (direction > 0) audio.pause(); return; }
    }
    state.queueIndex = next; playTrack(state.queue[next]);
  }
  function updatePlayButtons() {
    const playing = !audio.paused;
    $("miniPlay").textContent = playing ? "Ⅱ" : "▶";
    $("mainPlay").textContent = playing ? "Ⅱ" : "▶";
  }
  function updatePlayer() {
    const t = state.current;
    if (!t) return;
    $("miniPlayer").classList.remove("hidden");
    $("miniTitle").textContent = t.title;
    $("miniArtist").textContent = t.artist || "Artis tidak diketahui";
    $("miniCover").textContent = t.image ? "" : "AX";
    if (t.image) $("miniCover").style.backgroundImage = `url("${t.image}")`;
    else $("miniCover").style.backgroundImage = "";
    $("nowTitle").textContent = t.title;
    $("nowArtist").textContent = t.artist || "Artis tidak diketahui";
    $("largeCover").style.backgroundImage = t.image ? `url("${t.image}")` : "";
    $("largeCover").style.backgroundSize = "cover";
    $("largeCover").style.backgroundPosition = "center";
    $("largeCover").querySelector(".cover-symbol").style.display = t.image ? "none" : "block";
    $("favoriteBtn").textContent = isFavorite(t) ? "♥" : "♡";
    $("sourceLabel").textContent = t.source === "local" ? "LOCAL FILE" : "ONLINE STREAM";
    updatePlayButtons();
  }
  function setStatus(message) { $("searchStatus").textContent = message; }
  async function searchOnline(query) {
    const clientId = "90db937a";
    setStatus("Sedang mencari musik...");
    $("searchResults").innerHTML = "";
    try {
      const endpoint = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(clientId)}&format=json&limit=25&search=${encodeURIComponent(query)}&audioformat=mp31&include=musicinfo`;
      const response = await fetch(endpoint);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const results = (data.results || []).filter(x => x.audio);
      const tracks = results.map(x => ({
        id: `jamendo-${x.id}`, title: x.name || "Untitled", artist: x.artist_name || "Unknown artist",
        image: x.album_image || x.image || "", url: x.audio, source: "online", duration: Number(x.duration) || 0
      }));
      if (!tracks.length) { setStatus("Tidak ada hasil yang bisa diputar. Coba kata kunci lain."); return; }
      setStatus(`${tracks.length} hasil ditemukan.`);
      renderTrackList($("searchResults"), tracks, "Tidak ada hasil.");
    } catch (err) {
      console.error(err);
      setStatus("Pencarian gagal. Periksa internet atau coba lagi nanti.");
    }
  }
  function addToPlaylistPrompt(track) {
    if (!state.playlists.length) { alert("Buat playlist terlebih dahulu di menu Playlist."); return; }
    const names = state.playlists.map((p,i) => `${i+1}. ${p.name}`).join("\n");
    const choice = prompt(`Tambahkan "${track.title}" ke playlist nomor berapa?\n${names}`);
    const index = Number(choice) - 1;
    if (!Number.isInteger(index) || !state.playlists[index]) return;
    if (!state.playlists[index].tracks.some(t => trackId(t) === trackId(track))) state.playlists[index].tracks.push(track);
    save("aalxyz_playlists", state.playlists); renderPlaylists(); alert("Lagu ditambahkan ke playlist.");
  }

  // Navigation
  document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.go)));
  $("exploreBtn").addEventListener("click", () => showPage("search"));
  $("themeBtn").addEventListener("click", () => {
    const darkNow = document.body.classList.contains("dark");
    setTheme(darkNow ? "light" : "dark");
  });
  $("profileBtn").addEventListener("click", () => $("infoModal").classList.add("open"));
  $("closeInfo").addEventListener("click", () => $("infoModal").classList.remove("open"));
  $("infoOk").addEventListener("click", () => $("infoModal").classList.remove("open"));
  $("infoModal").addEventListener("click", e => { if (e.target === $("infoModal")) $("infoModal").classList.remove("open"); });

  $("searchForm").addEventListener("submit", e => {
    e.preventDefault();
    const q = $("searchInput").value.trim();
    if (!q) { setStatus("Masukkan judul lagu atau nama artis."); $("searchInput").focus(); return; }
    searchOnline(q);
  });
  $("localFiles").addEventListener("change", e => {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name));
    const added = files.map(file => {
      const url = URL.createObjectURL(file);
      const track = { id: `local-${file.name}-${file.size}-${file.lastModified}`, title: file.name.replace(/\.[^.]+$/, ""), artist: "File lokal", url, source: "local", image: "" };
      state.objectUrls.set(track.id, url); return track;
    });
    state.localTracks = [...state.localTracks, ...added];
    renderLocal();
    if (added.length) showPage("local");
    e.target.value = "";
  });
  document.querySelectorAll("[data-library]").forEach(b => b.addEventListener("click", () => {
    state.libraryFilter = b.dataset.library;
    document.querySelectorAll("[data-library]").forEach(x => x.classList.toggle("active", x === b));
    renderLibrary();
  }));
  $("playlistForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("playlistName").value.trim();
    if (!name) return;
    state.playlists.unshift({ id: `pl-${Date.now()}`, name, tracks: [] });
    save("aalxyz_playlists", state.playlists); $("playlistName").value = ""; renderPlaylists();
  });

  // Player controls
  $("miniPlay").addEventListener("click", togglePlay);
  $("mainPlay").addEventListener("click", togglePlay);
  $("miniPrev").addEventListener("click", () => nextTrack(-1));
  $("miniNext").addEventListener("click", () => nextTrack(1));
  $("prevBtn").addEventListener("click", () => nextTrack(-1));
  $("nextBtn").addEventListener("click", () => nextTrack(1));
  $("openPlayer").addEventListener("click", openPlayer);
  $("closePlayer").addEventListener("click", closePlayer);
  $("playerOverlay").addEventListener("click", e => { if (e.target === $("playerOverlay")) closePlayer(); });
  $("favoriteBtn").addEventListener("click", () => { if (state.current) toggleFavorite(state.current); });
  $("playerMore").addEventListener("click", () => { if (state.current) alert(`${state.current.title}\n${state.current.artist}\nSumber: ${state.current.source === "local" ? "File lokal" : "Jamendo"}`); });
  $("shuffleBtn").addEventListener("click", () => { state.shuffle = !state.shuffle; $("shuffleBtn").classList.toggle("selected", state.shuffle); });
  $("repeatBtn").addEventListener("click", () => { state.repeat = !state.repeat; $("repeatBtn").classList.toggle("selected", state.repeat); });
  $("seekBar").addEventListener("input", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = (Number($("seekBar").value) / 1000) * audio.duration;
  });
  audio.addEventListener("timeupdate", () => {
    $("currentTime").textContent = formatTime(audio.currentTime);
    $("duration").textContent = formatTime(audio.duration);
    if (Number.isFinite(audio.duration) && audio.duration > 0 && document.activeElement !== $("seekBar"))
      $("seekBar").value = String(Math.round(audio.currentTime / audio.duration * 1000));
  });
  audio.addEventListener("loadedmetadata", () => { $("duration").textContent = formatTime(audio.duration); });
  audio.addEventListener("play", updatePlayButtons);
  audio.addEventListener("pause", updatePlayButtons);
  audio.addEventListener("ended", () => { if (state.repeat) { audio.currentTime = 0; audio.play().catch(()=>{}); } else nextTrack(1); });
  audio.addEventListener("error", () => { if (state.current) alert("Lagu tidak dapat diputar. Coba lagu lain atau periksa koneksi internet."); });

  function togglePlay() {
    if (!state.current) { alert("Pilih lagu dari Cari atau Musik lokal terlebih dahulu."); return; }
    if (audio.paused) audio.play().catch(() => alert("Audio belum bisa diputar. Periksa sumber lagu atau koneksi internet."));
    else audio.pause();
  }
  function openPlayer() {
    if (!state.current) { alert("Pilih lagu terlebih dahulu."); return; }
    $("playerOverlay").classList.add("open"); $("playerOverlay").setAttribute("aria-hidden","false");
  }
  function closePlayer() { $("playerOverlay").classList.remove("open"); $("playerOverlay").setAttribute("aria-hidden","true"); }

  // Restore theme and safe online history. Local file URLs cannot survive page reload.
  setTheme(state.theme);
  state.recent = load("aalxyz_recent", []).filter(t => t.source !== "local" && t.url);
  renderRecent(); renderLibrary(); renderPlaylists(); renderLocal();
})();