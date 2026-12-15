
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
      "Charlie Puth",
      "Shawn Mendes",
      "Dua Lipa",
      "Rihanna",
      "Lady Gaga",
      "Post Malone",
      "Sabrina Carpenter",
      "Olivia Rodrigo",
      "Coldplay",
      "Imagine Dragons",
      "Maroon 5",
      "One Direction",
      "BTS",
      "BLACKPINK"
    ];

    const clean = value =>
      value.toLowerCase().replace(/[^a-z0-9]/g, "");

    const normalizedQuery = clean(query);

    // Kenali nama artis meskipun hanya sebagian
    const matchedArtist = artists.find(artist => {
      const normalizedArtist = clean(artist);

      return (
        normalizedArtist.startsWith(normalizedQuery) ||
        normalizedQuery.startsWith(normalizedArtist)
      );
    });

    const searchQuery = matchedArtist || query;

    const url = new URL(
      "https://www.googleapis.com/youtube/v3/search"
    );

    url.search = new URLSearchParams({
      part: "snippet",
      type: "video",
      videoCategoryId: "10",
      order: "relevance",
      maxResults: "50",
      q: searchQuery,
      key: apiKey
    }).toString();

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error?.message || "YouTube API error"
      );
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

    if (matchedArtist) {
      const artistWords = matchedArtist
        .toLowerCase()
        .split(/\s+/);

      videos = videos
        .map(video => {
          const combined = (
            video.title + " " + video.channel
          ).toLowerCase();

          const matchedWords = artistWords.filter(word =>
            combined.includes(word)
          ).length;

          return {
            ...video,
            relevance: matchedWords
          };
        })
        .filter(video => video.relevance === artistWords.length)
        .sort((a, b) => b.relevance - a.relevance)
        .map(({ relevance, ...video }) => video);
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
        error: error.message
      })
    };
  }
};
