
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // YouTube API endpoint
    if (
      url.pathname === "/api/youtube-search" &&
      request.method === "GET"
    ) {
      const query = url.searchParams.get("q")?.trim();

      if (!query) {
        return Response.json(
          { error: "Search query is required" },
          { status: 400 }
        );
      }

      if (!env.YOUTUBE_API_KEY) {
        return Response.json(
          { error: "YouTube API key is missing" },
          { status: 500 }
        );
      }

      try {
        const youtubeURL = new URL(
          "https://www.googleapis.com/youtube/v3/search"
        );

        youtubeURL.search = new URLSearchParams({
          part: "snippet",
          type: "video",
          maxResults: "10",
          q: query,
          videoCategoryId: "10",
          key: env.YOUTUBE_API_KEY
        });

        const response = await fetch(youtubeURL);
        const data = await response.json();

        if (!response.ok) {
          return Response.json(
            { error: data.error?.message || "YouTube API error" },
            { status: response.status }
          );
        }

        const results = (data.items || []).map(item => ({
          id: item.id.videoId,
          title: item.snippet.title,
          channel: item.snippet.channelTitle,
          thumbnail: item.snippet.thumbnails?.high?.url
        }));

        return Response.json({
          success: true,
          results
        });

      } catch (error) {
        return Response.json(
          { error: "Internal server error" },
          { status: 500 }
        );
      }
    }

    // Serve website files
    return env.ASSETS.fetch(request);
  }
};
