
const form = document.getElementById("searchForm");
const input = document.getElementById("searchInput");
const results = document.getElementById("results");
const message = document.getElementById("message");
const button = document.getElementById("searchButton");
const player = document.getElementById("player");
const playerInfo = document.getElementById("playerInfo");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const query = input.value.trim();
  if (!query) return;

  button.disabled = true;
  button.textContent = "LOADING...";
  message.textContent = "Sedang mencari lagu...";
  results.replaceChildren();

  try {
    const response = await fetch(
      `/.netlify/functions/youtube-search?q=${encodeURIComponent(query)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Pencarian gagal.");
    }

    if (!data.items || data.items.length === 0) {
      message.textContent = "Lagu tidak ditemukan.";
      return;
    }

    message.textContent = `Ditemukan ${data.items.length} hasil.`;

    data.items.forEach((item) => {
      const videoId = item.id.videoId;
      const title = item.snippet.title;
      const channel = item.snippet.channelTitle;
      const thumbnail =
        item.snippet.thumbnails.medium?.url ||
        item.snippet.thumbnails.default?.url;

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

      const play = document.createElement("button");
      play.className = "play-btn";
      play.textContent = "▶ PLAY";

      play.addEventListener("click", () => {
        playVideo(videoId, title, channel);
      });

      info.append(heading, artist);
      card.append(img, info, play);
      results.appendChild(card);
    });

  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "SEARCH";
  }
});

function playVideo(id, title, channel) {
  playerInfo.textContent = `${title} — ${channel}`;

  player.replaceChildren();

  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
  iframe.title = title;
  iframe.allow =
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;

  player.appendChild(iframe);
  player.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}
