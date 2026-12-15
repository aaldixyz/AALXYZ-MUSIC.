
document.addEventListener("DOMContentLoaded", () => {
  // =====================================
  // AALXYZ MUSIC
  // Cloudflare Pages API
  // =====================================

  const $ = (id) => document.getElementById(id);

  const form = $("searchForm");
  const input = $("searchInput");
  const results = $("searchResults");
  const status = $("searchStatus");
  const suggestions = $("artistSuggestions");

  const artists = [
    "Alan Walker",
    "Justin Bieber",
    "The Weeknd",
    "Taylor Swift",
    "Ed Sheeran",
    "Billie Eilish",
    "Maroon 5",
    "Imagine Dragons",
    "Bruno Mars",
    "Ariana Grande",
    "Dua Lipa",
    "Coldplay",
    "Avicii",
    "One Direction",
    "Rihanna",
    "Sia",
    "Eminem",
    "Post Malone",
    "Lana Del Rey",
    "BLACKPINK",
    "BTS"
  ];

  let currentTrack = null;
  let searchResults = [];
  let queue = [];
  let favorites = [];
  let recent = [];

  // =====================================
  // ELEMENTS
  // =====================================

  const audio = $("audio");
  const playerContainer = $("youtubePlayerContainer");

  // =====================================
  // SEARCH ARTIST SUGGESTIONS
  // =====================================

  function showSuggestions(value) {
    if (!suggestions) return;

    const query = value.trim().toLowerCase();

    if (!query) {
      suggestions.innerHTML = "";
      return;
    }

    const matches = artists
      .filter(name => name.toLowerCase().includes(query))
      .slice(0, 6);

    suggestions.innerHTML = "";

    matches.forEach(name => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "suggestion-item";
      button.textContent = "♫ " + name;

      button.addEventListener("click", () => {
        if (input) input.value = name;
        suggestions.innerHTML = "";
        searchMusic(name);
      });

      suggestions.appendChild(button);
    });
  }

  input?.addEventListener("input", () => {
    showSuggestions(input.value);
  });

  // =====================================
  // YOUTUBE SEARCH API
  // =====================================

  async function searchMusic(query) {
    query = query.trim();

    if (!query) {
      if (status) status.textContent = "Masukkan nama lagu atau artis.";
      return;
    }

    if (suggestions) suggestions.innerHTML = "";
    if (input) input.value = query;

    if (status) status.textContent = "Sedang mencari musik...";
    if (results) results.innerHTML = "";

    const searchButton = form?.querySelector("button[type='submit']");
    if (searchButton) searchButton.disabled = true;

    try {
      const response = await fetch(
        `/api/youtube-search?q=${encodeURIComponent(query)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Pencarian gagal.");
      }

      searchResults = data.results || [];

      if (!searchResults.length) {
        if (status) status.textContent = "Musik tidak ditemukan.";
        return;
      }

      if (status) {
        status.textContent = `${searchResults.length} hasil ditemukan.`;
      }

      renderResults(searchResults);

    } catch (error) {
      console.error("Search error:", error);

      if (status) {
        status.textContent = error.message ||
          "Tidak dapat terhubung ke server.";
      }

    } finally {
      if (searchButton) searchButton.disabled = false;
    }
  }

  // =====================================
  // RENDER SEARCH RESULTS
  // =====================================

  function renderResults(items) {
    if (!results) return;

    results.innerHTML = "";

    items.forEach(track => {
      const row = document.createElement("div");
      row.className = "track-row";

      const cover = document.createElement("img");
      cover.className = "track-cover";
      cover.src = track.thumbnail || "";
      cover.alt = "Cover musik";
      cover.loading = "lazy";

      const info = document.createElement("div");
      info.className = "track-info";

      const title = document.createElement("b");
      title.textContent = track.title;

      const channel = document.createElement("small");
      channel.textContent = track.channel;

      info.append(title, channel);

      const play = document.createElement("button");
      play.className = "track-action";
      play.type = "button";
      play.textContent = "▶";
      play.setAttribute("aria-label", "Putar musik");

      play.addEventListener("click", () => playTrack(track));

      row.addEventListener("click", (event) => {
        if (event.target !== play) playTrack(track);
      });

      row.append(cover, info, play);
      results.appendChild(row);
    });
  }

  // =====================================
  // PLAY YOUTUBE VIDEO
  // =====================================

  function playTrack(track) {
    if (!track?.id) return;

    currentTrack = track;

    if (!queue.some(item => item.id === track.id)) {
      queue.push(track);
    }

    recent = [
      track,
      ...recent.filter(item => item.id !== track.id)
    ].slice(0, 10);

    updatePlayer();

    if (playerContainer) {
      playerContainer.innerHTML = "";

      const iframe = document.createElement("iframe");

      iframe.src =
        `https://www.youtube-nocookie.com/embed/${encodeURIComponent(track.id)}?autoplay=1&rel=0`;

      iframe.title = track.title || "YouTube music player";
      iframe.allow =
        "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";

      iframe.style.width = "100%";
      iframe.style.aspectRatio = "16 / 9";
      iframe.style.border = "0";
      iframe.style.borderRadius = "14px";

      playerContainer.appendChild(iframe);
    }

    if (audio) {
      audio.pause();
    }

    const overlay = $("playerOverlay");
    if (overlay) overlay.classList.add("open");

    renderQueue();
    renderRecent();
  }

  // =====================================
  // UPDATE PLAYER DISPLAY
  // =====================================

  function updatePlayer() {
    if (!currentTrack) return;

    const title = currentTrack.title || "Unknown";
    const channel = currentTrack.channel || "Unknown artist";

    setText("miniTitle", title);
    setText("miniArtist", channel);
    setText("nowTitle", title);
    setText("nowArtist", channel);

    const cover = currentTrack.thumbnail;

    if (cover) {
      const miniCover = $("miniCover");
      const largeCover = $("largeCover");

      if (miniCover) {
        miniCover.style.backgroundImage = `url("${cover}")`;
        miniCover.style.backgroundSize = "cover";
      }

      if (largeCover) {
        largeCover.style.backgroundImage = `url("${cover}")`;
        largeCover.style.backgroundSize = "cover";
      }
    }

    $("miniPlayer")?.classList.remove("hidden");
    setText("sourceLabel", "YOUTUBE");
  }

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  // =====================================
  // QUEUE
  // =====================================

  function renderQueue() {
    const list = $("queueList");
    if (!list) return;

    list.innerHTML = "";

    queue.forEach(track => {
      const item = document.createElement("div");
      item.className = "track-row";

      const info = document.createElement("div");
      info.className = "track-info";

      const title = document.createElement("b");
      title.textContent = track.title;

      const channel = document.createElement("small");
      channel.textContent = track.channel;

      info.append(title, channel);

      const button = document.createElement("button");
      button.className = "track-action";
      button.textContent = "▶";
      button.addEventListener("click", () => playTrack(track));

      item.append(info, button);
      list.appendChild(item);
    });

    setText("queueCount", String(queue.length));
  }

  $("clearQueue")?.addEventListener("click", () => {
    queue = [];
    renderQueue();
  });

  // =====================================
  // RECENTLY PLAYED
  // =====================================

  function renderRecent() {
    const list = $("recentList");
    if (!list) return;

    list.innerHTML = "";

    recent.forEach(track => {
      const item = document.createElement("div");
      item.className = "track-row";

      const info = document.createElement("div");
      info.className = "track-info";

      const title = document.createElement("b");
      title.textContent = track.title;

      const channel = document.createElement("small");
      channel.textContent = track.channel;

      info.append(title, channel);

      item.append(info);
      item.addEventListener("click", () => playTrack(track));

      list.appendChild(item);
    });
  }

  // =====================================
  // FAVORITES
  // =====================================

  try {
    favorites = JSON.parse(
      localStorage.getItem("aalxyz-favorites") || "[]"
    );
  } catch {
    favorites = [];
  }

  function saveFavorites() {
    localStorage.setItem(
      "aalxyz-favorites",
      JSON.stringify(favorites)
    );
  }

  function updateFavoriteButton() {
    const button = $("favoriteBtn");
    if (!button || !currentTrack) return;

    const exists = favorites.some(
      item => item.id === currentTrack.id
    );

    button.textContent = exists ? "♥" : "♡";
  }

  $("favoriteBtn")?.addEventListener("click", () => {
    if (!currentTrack) return;

    const exists = favorites.some(
      item => item.id === currentTrack.id
    );

    if (exists) {
      favorites = favorites.filter(
        item => item.id !== currentTrack.id
      );
    } else {
      favorites.push(currentTrack);
    }

    saveFavorites();
    updateFavoriteButton();
  });

  // =====================================
  // NAVIGATION
  // =====================================

  function openPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
      page.classList.remove("active");
    });

    const page = $("page-" + pageName);
    if (page) page.classList.add("active");

    document.querySelectorAll("[data-page]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.page === pageName
      );
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      openPage(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
      openPage(button.dataset.go);
    });
  });

  // =====================================
  // SEARCH FORM
  // =====================================

  form?.addEventListener("submit", event => {
    event.preventDefault();
    searchMusic(input?.value || "");
  });

  document.querySelectorAll("[data-query]").forEach(button => {
    button.addEventListener("click", () => {
      const query = button.dataset.query;
      openPage("search");
      searchMusic(query);
    });
  });

  document.querySelectorAll("[data-artist]").forEach(button => {
    button.addEventListener("click", () => {
      const artist = button.dataset.artist;
      openPage("search");
      searchMusic(artist);
    });
  });

  $("exploreBtn")?.addEventListener("click", () => {
    openPage("search");
  });

  // =====================================
  // DARK MODE
  // =====================================

  $("themeBtn")?.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    localStorage.setItem(
      "aalxyz-dark",
      document.body.classList.contains("dark")
    );
  });

  if (localStorage.getItem("aalxyz-dark") === "true") {
    document.body.classList.add("dark");
  }

  // =====================================
  // PLAYER CONTROLS
  // =====================================

  $("closePlayer")?.addEventListener("click", () => {
    $("playerOverlay")?.classList.remove("open");
  });

  $("openPlayer")?.addEventListener("click", () => {
    if (currentTrack) {
      $("playerOverlay")?.classList.add("open");
    }
  });

  $("miniPlay")?.addEventListener("click", () => {
    $("playerOverlay")?.classList.toggle("open");
  });

  $("mainPlay")?.addEventListener("click", () => {
    if (currentTrack) playTrack(currentTrack);
  });

  $("miniNext")?.addEventListener("click", nextTrack);
  $("nextBtn")?.addEventListener("click", nextTrack);

  $("miniPrev")?.addEventListener("click", previousTrack);
  $("prevBtn")?.addEventListener("click", previousTrack);

  function nextTrack() {
    if (!currentTrack || queue.length < 2) return;

    const index = queue.findIndex(
      item => item.id === currentTrack.id
    );

    playTrack(queue[(index + 1) % queue.length]);
  }

  function previousTrack() {
    if (!currentTrack || queue.length < 2) return;

    const index = queue.findIndex(
      item => item.id === currentTrack.id
    );

    playTrack(
      queue[(index - 1 + queue.length) % queue.length]
    );
  }

  // =====================================
  // PLAYLISTS
  // =====================================

  let playlists = [];

  try {
    playlists = JSON.parse(
      localStorage.getItem("aalxyz-playlists") || "[]"
    );
  } catch {
    playlists = [];
  }

  function renderPlaylists() {
    const list = $("playlistList");
    if (!list) return;

    list.innerHTML = "";

    playlists.forEach((playlist, index) => {
      const card = document.createElement("div");
      card.className = "playlist-card";

      const art = document.createElement("div");
      art.className = "playlist-art";
      art.textContent = "♫";

      const name = document.createElement("b");
      name.textContent = playlist.name;

      const count = document.createElement("small");
      count.textContent = `${playlist.tracks.length} musik`;

      const button = document.createElement("button");
      button.textContent = "Hapus";

      button.addEventListener("click", () => {
        playlists.splice(index, 1);
        savePlaylists();
        renderPlaylists();
      });

      card.append(art, name, count, button);
      list.appendChild(card);
    });
  }

  function savePlaylists() {
    localStorage.setItem(
      "aalxyz-playlists",
      JSON.stringify(playlists)
    );
  }

  $("playlistForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const name = $("playlistName")?.value.trim();
    if (!name) return;

    playlists.push({
      name,
      tracks: []
    });

    savePlaylists();
    renderPlaylists();

    $("playlistName").value = "";
  });

  // =====================================
  // LIBRARY SEGMENTS
  // =====================================

  document.querySelectorAll("[data-library]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-library]").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      const type = button.dataset.library;

      if (type === "favorites") {
        const list = $("libraryList");
        if (!list) return;

        list.innerHTML = "";

        favorites.forEach(track => {
          const item = document.createElement("div");
          item.className = "track-row";

          const info = document.createElement("div");
          info.className = "track-info";

          const title = document.createElement("b");
          title.textContent = track.title;

          const channel = document.createElement("small");
          channel.textContent = track.channel;

          info.append(title, channel);
          item.append(info);

          item.addEventListener("click", () => playTrack(track));
          list.appendChild(item);
        });
      }

      if (type === "recent") {
        renderRecent();
      }
    });
  });

  // =====================================
  // INFO MODAL
  // =====================================

  $("profileBtn")?.addEventListener("click", () => {
    $("infoModal")?.classList.add("open");
  });

  $("closeInfo")?.addEventListener("click", () => {
    $("infoModal")?.classList.remove("open");
  });

  $("infoOk")?.addEventListener("click", () => {
    $("infoModal")?.classList.remove("open");
  });

  // =====================================
  // INITIALIZE
  // =====================================

  renderQueue();
  renderRecent();
  renderPlaylists();

  if (status) {
    status.textContent = "Cari musik favorit kamu.";
  }

  console.log("AALXYZ MUSIC berhasil dimuat.");
});
