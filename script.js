
const form = document.getElementById("searchForm");
const input = document.getElementById("searchInput");
const results = document.getElementById("results");
const message = document.getElementById("message");
const button = document.getElementById("searchButton");
const player = document.getElementById("player");
const playerInfo = document.getElementById("playerInfo");

// Rekomendasi nama artis
const artists = [
  "Justin Bieber",
  "Alan Walker",
  "Taylor Swift",
  "The Weeknd",
  "Ed Sheeran",
  "Ariana Grande",
  "Billie Eilish",
  "Bruno Mars",
  "Drake",
  "Eminem",
  "Maroon 5",
  "Imagine Dragons",
  "Coldplay",
  "One Direction",
  "Charlie Puth",
  "Shawn Mendes",
  "Dua Lipa",
  "Rihanna",
  "Lady Gaga",
  "Post Malone",
  "Sabrina Carpenter",
  "Olivia Rodrigo",
  "BTS",
  "BLACKPINK",
  "NIKI",
  "Tulus",
  "Mahalini",
  "Raim Laode",
  "Juicy Luicy",
  "Pamungkas"
];

// Buat kotak rekomendasi
const suggestionBox = document.createElement("div");
suggestionBox.id = "artistSuggestions";
suggestionBox.style.cssText = `
  background:#171b2b;
  border:1px solid #343b55;
  border-radius:12px;
  margin-top:8px;
  overflow:hidden;
  color:white;
`;
input.parentNode.insertBefore(suggestionBox, input.nextSibling);

function showSuggestions(value) {
  suggestionBox.innerHTML = "";

  if (!value.trim()) return;

  const matches = artists.filter(name =>
    name.toLowerCase().includes(value.toLowerCase())
  ).slice(0, 7);

  matches.forEach(name => {
    const item = document.createElement("div");

    item.textContent = "🎤  " + name;
    item.style.cssText = `
      padding:13px;
      cursor:pointer;
      border-bottom:1px solid #30364a;
    `;

    item.addEventListener("click", () => {
      input.value = name;
      suggestionBox.innerHTML = "";
      searchMusic(name);
    });

    suggestionBox.appendChild(item);
  });
}

input.addEventListener("input", () => {
  showSuggestions(input.value);
});

// Format hasil API
function normalizeItem(item) {
  const id = typeof item.id === "string"
    ? item.id
    : item.id?.videoId;

  return {
    id,
    title: item.title || item.snippet?.title || "Unknown title",
    channel: item.channel || item.snippet?.channelTitle || "Unknown artist",
    thumbnail:
      item.thumbnail ||
      item.snippet?.thumbnails?.medium?.url ||
      item.snippet?.thumbnails?.default?.url ||
      ""
  };
}

// Cari musik
async function searchMusic(query) {
  if (!query.trim()) return;

  suggestionBox.innerHTML = "";
  button.disabled = true;
  button.textContent = "LOADING...";
  message.textContent = "Sedang mencari musik...";
  results.innerHTML = "";

  try {
    const response = await fetch(
      `/.netlify/functions/youtube-search?q=${encodeURIComponent(query)}`
    );

    const data = await response.json();

    if (!response.ok || data.success === false) {
      throw new Error(data.error || "Pencarian gagal");
    }

    // Mendukung format results maupun items
    const rawItems = data.results || data.items || [];

    const songs = rawItems
      .map(normalizeItem)
      .filter(song => song.id);

    if (songs.length === 0) {
      message.textContent = "Musik tidak ditemukan.";
      return;
    }

    message.textContent = `Ditemukan ${songs.length} hasil musik.`;

    songs.forEach(song => {
      const card = document.createElement("article");
      card.className = "song";

      const img = document.createElement("img");
      img.src = song.thumbnail;
      img.alt = song.title;
      img.loading = "lazy";

      const info = document.createElement("div");
      info.className = "song-info";

      const title = document.createElement("h3");
      title.textContent = song.title;

      const artist = document.createElement("p");
      artist.textContent = song.channel;

      const play = document.createElement("button");
      play.textContent = "▶ PLAY";

      play.addEventListener("click", () => {
        playMusic(song);
      });

      info.append(title, artist, play);
      card.append(img, info);
      results.appendChild(card);
    });

  } catch (error) {
    console.error(error);
    message.textContent = "Error: " + error.message;
  } finally {
    button.disabled = false;
    button.textContent = "SEARCH";
  }
}

// Putar musik melalui YouTube Embed
function playMusic(song) {
  player.innerHTML = `
    <iframe
      width="100%"
      height="260"
      src="https://www.youtube.com/embed/${encodeURIComponent(song.id)}?autoplay=1"
      title="Music Player"
      frameborder="0"
      allow="autoplay; encrypted-media; picture-in-picture"
      allowfullscreen>
    </iframe>
  `;

  playerInfo.textContent = song.title + " - " + song.channel;

  player.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// Form pencarian
form.addEventListener("submit", event => {
  event.preventDefault();
  searchMusic(input.value);
});

// Klik di luar kotak untuk menutup rekomendasi
document.addEventListener("click", event => {
  if (
    !input.contains(event.target) &&
    !suggestionBox.contains(event.target)
  ) {
    suggestionBox.innerHTML = "";
  }
});
