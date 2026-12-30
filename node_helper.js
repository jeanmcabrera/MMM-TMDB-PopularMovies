/* node_helper.js - MMM-TMDB-PopularMovies */
const NodeHelper = require("node_helper");

let fetchFn = global.fetch;
async function getFetch() {
  if (fetchFn) return fetchFn;
  const mod = await import("node-fetch");
  fetchFn = mod.default;
  return fetchFn;
}

module.exports = NodeHelper.create({
  start() {
    console.log("MMM-TMDB-PopularMovies node_helper started");
  },

  socketNotificationReceived(notification, payload) {
    //console.log("MMM-TMDB-PopularMovies node_helper received:", notification, payload);
    if (notification === "TMDB_POPULAR_MOVIES_FETCH") {
      this.fetchPopular(payload);
    }
  },

  async fetchPopular({ language = "en-US", page = 1, apiToken }) {
    console.log("MMM-TMDB-PopularMovies fetchPopular called with:", { language, page });

    const token = apiToken || process.env.TMDB_TOKEN;
    if (!token) {
      console.error("MMM-TMDB-PopularMovies: apiToken in config or TMDB_TOKEN env is missing");
      this.sendSocketNotification("TMDB_POPULAR_MOVIES_ERROR", {
        message: "Missing apiToken in config (or TMDB_TOKEN environment variable)"
      });
      return;
    }

    const url = new URL("https://api.themoviedb.org/3/movie/popular");
    url.searchParams.set("language", language);
    url.searchParams.set("page", String(page));

    console.log("MMM-TMDB-PopularMovies requesting:", url.toString());

    try {
      const fetch = await getFetch();
      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json"
        }
      });

      console.log("MMM-TMDB-PopularMovies response status:", res.status, res.statusText);

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`TMDB HTTP ${res.status} ${res.statusText} ${text}`.trim());
      }

      const data = await res.json();
      console.log("MMM-TMDB-PopularMovies received results count:", data.results?.length);

      this.sendSocketNotification("TMDB_POPULAR_MOVIES_DATA", data);
    } catch (err) {
      console.error("MMM-TMDB-PopularMovies error:", err);
      this.sendSocketNotification("TMDB_POPULAR_MOVIES_ERROR", { message: err.message });
    }
  }
});
