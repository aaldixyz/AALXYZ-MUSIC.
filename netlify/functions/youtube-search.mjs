
export const handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*"
  };

  try {
    const query = event.queryStringParameters?.q?.trim();

    if (!query) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: "Search query is required"
        })
      };
    }

    const apiKey = process.env.YOUTUBE_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: "YouTube API key is missing"
        })
      };
    }

    const popularArtists = [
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
      "BLACKPINK"
    ];

    const normalize = (value) =>
      value.toLowerCase().replace(/[^a-z0-9]/g, "");

    const matchedArtist = popularArtists.find(
      artist => normalize(artist) === normalize(query)
    );

    // Cari artis secara lebih spesifik
    const searchQuery = matchedArtist
      ? `"${matchedArtist}"`
      : query;

    const url = new URL(
      "https://www.googleapis.com/youtube/v3/search"
    );

    url.search = new URLSearchParams({
      part: "snippet",
      type: "video",
      videoCategoryId: "10",
      order: "relevance",
      maxResults: "25",
      q: searchQuery,
      key: apiKey
    }).toString();

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          success: false,
          error: data.error?.message || "YouTube API error"
        })
      };
    }

    let videos = (data.items || [])
      .filter(item => item.id?.videoId)
      .map(item => ({
        id: item.id.videoId,
        title: item.snippet.title,
        channel: item.snippet.channelTitle,
        thumbnail:
          item.snippet.thumbnails?.high?.url ||
          item.snippet.thumbnails?.medium?.url ||
          item.snippet.thumbnails?.default?.url
      }));

    // Pastikan hasil artis cocok dengan nama artis
    if (matchedArtist) {
      const artistWords = matchedArtist
        .toLowerCase()
        .split(/\s+/);

      videos = videos.filter(video => {
        const combined = normalize(
          video.title + " " + video.channel
        );

        return artistWords.every(word =>
          combined.includes(normalize(word))
        );
      });
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        artist: matchedArtist || null,
        total: videos.length,
        results: videos
      })
    };

  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message || "Internal server error"
      })
    };
  }
};
