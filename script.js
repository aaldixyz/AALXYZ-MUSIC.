
"use strict";

// ======================================
// AALXYZ MUSIC
// YouTube Search + Music Player
// ======================================

// HTML Elements
const form = document.getElementById("searchForm");
const input = document.getElementById("searchInput");
const results = document.getElementById("results");
const message = document.getElementById("message");
const button = document.getElementById("searchButton");
const player = document.getElementById("player");
const playerInfo = document.getElementById("playerInfo");

// API endpoint
const API_URL = "/.netlify/functions/youtube-search";

// ======================================
// SEARCH MUSIC
// ======================================

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const query = input.value.trim();

  if (!query) {
    message.textContent = "Masukkan judul lagu terlebih dahulu.";
    return;
  }

  button.disabled = true;
  button.textContent = "MENCARI...";
  message.textContent = "Sedang mencari lagu...";
  results.replaceChildren();

  try {
    const response = await fetch(
      `${API_URL}?q=${encodeURIComponent(query)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Pencarian gagal.");
    }

    if (!data.results || data.results.length === 0) {
      message.textContent = "Lagu tidak ditemukan.";
      return;
    }

    message.textContent =
      `Ditemukan ${data.results.length} lagu.`;

    data.results.forEach((item) => {
      createSongCard(item);
    });

  } catch (error) {
    console.error("Search error:", error);

    message.textContent =
      error.message || "Terjadi kesalahan saat mencari lagu.";

  } finally {
    button.disabled = false;
    button.textContent = "SEARCH";
  }
});

// ======================================
// CREATE SONG CARD
// ======================================

function createSongCard(item) {
  const videoId = item.id;
  const title = item.title || "Unknown Title";
  const channel = item.channel || "Unknown Artist";
  const thumbnail = item.thumbnail || "";

  const card = document.createElement("article");
  card.className = "song";

  const img = document.createElement("img");
  img.src = thumbnail;
  img.alt = "Thumbnail lagu";
  img.loading = "lazy";

  const info = document.createElement("div");
  info.className = "song-info";

  const heading = document.createElement("h3");
  heading.textContent = title;

  const artist = document.createElement("p");
  artist.textContent = channel;

  const playButton = document.createElement("button");
  playButton.type = "button";
  playButton.textContent = "▶ PLAY";
  playButton.className = "play-button";

  playButton.addEventListener("click", () => {
    playMusic(videoId, title, channel);
  });

  info.appendChild(heading);
  info.appendChild(artist);
  info.appendChild(playButton);

  card.appendChild(img);
  card.appendChild(info);

  results.appendChild(card);
}

// ======================================
// PLAY MUSIC USING YOUTUBE EMBED
// ======================================

function playMusic(videoId, title, channel) {
  if (!videoId) {
    message.textContent = "Video tidak tersedia.";
    return;
  }

  const iframe = document.createElement("iframe");

  iframe.src =
    `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;

  iframe.title = `Memutar ${title}`;
  iframe.width = "100%";
  iframe.height = "250";
  iframe.allow =
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";

  if (player.tagName === "IFRAME") {
    player.src = iframe.src;
    player.title = iframe.title;
  } else {
    player.replaceChildren(iframe);
  }

  playerInfo.textContent =
    `NOW PLAYING: ${title} — ${channel}`;

  message.textContent = "Lagu sedang diputar.";
}

// ======================================
// INITIAL MESSAGE
// ======================================

message.textContent =
  "Selamat datang di AALXYZ MUSIC. Cari lagu favoritmu!";
