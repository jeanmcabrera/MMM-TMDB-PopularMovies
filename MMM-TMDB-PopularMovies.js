/* MMM-TMDB-PopularMovies.js - Popular movies via https://api.themoviedb.org/3/movie/popular */
Module.register("MMM-TMDB-PopularMovies", {
  defaults: {
    apiToken: "",
    language: "en-US",
    page: 1,
    maxMovies: 10,
    updateIntervalMs: 15 * 60 * 1000,
    imageBaseUrl: "https://image.tmdb.org/t/p/",
    imageSize: "w185"
  },

  start() {
    console.log(this.name, "starting with config:", this.config);

    this.popular = null;
    this.error = null;

    this.fetchNow();
    setInterval(() => this.fetchNow(), this.config.updateIntervalMs);
  },

  fetchNow() {
    console.log(this.name, "sending TMDB_POPULAR_MOVIES_FETCH");
    this.sendSocketNotification("TMDB_POPULAR_MOVIES_FETCH", {
      apiToken: this.config.apiToken,
      language: this.config.language,
      page: this.config.page
    });
  },

  socketNotificationReceived(notification, payload) {
    console.log(this.name, "received socket notification:", notification);

    if (notification === "TMDB_POPULAR_MOVIES_DATA") {
      console.log(this.name, "TMDB_POPULAR_MOVIES_DATA results length:", payload.results?.length);
      this.popular = payload;
      this.error = null;
      this.updateDom();
    } else if (notification === "TMDB_POPULAR_MOVIES_ERROR") {
      console.error(this.name, "TMDB_POPULAR_MOVIES_ERROR:", payload.message);
      this.error = payload.message;
      this.updateDom();
    }
  },

  getDom() {
    console.log(this.name, "rendering DOM. Has data:", !!this.popular, "Has error:", !!this.error);

    const wrapper = document.createElement("div");

    if (this.error) {
      wrapper.innerText = `TMDB error: ${this.error}`;
      return wrapper;
    }

    if (!this.popular) {
      wrapper.innerText = "Loading popular movies…";
      return wrapper;
    }

    const results = Array.isArray(this.popular.results) ? this.popular.results : [];
    console.log(this.name, "number of movies to display:", results.length);

    if (!results.length) {
      wrapper.innerText = "No popular movies found.";
      return wrapper;
    }

    const grid = document.createElement("div");
    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "200px 200px";
    grid.style.gridAutoRows = "auto";
    grid.style.columnGap = "12px";
    grid.style.rowGap = "8px";

    results.slice(0, this.config.maxMovies).forEach((movie, index) => {
      console.log(this.name, "rendering movie index", index, "title:", movie.title);

      const cell = document.createElement("div");
      cell.style.display = "flex";
      cell.style.alignItems = "center";

      if (movie.poster_path) {
        const img = document.createElement("img");
        img.src = `${this.config.imageBaseUrl}${this.config.imageSize}${movie.poster_path}`;
        img.style.width = "50px";
        img.style.height = "auto";
        img.style.marginRight = "6px";
        cell.appendChild(img);
      }
      
      const text = document.createElement("div");
      const year = (movie.release_date || "").slice(0, 4);
      const title = movie.title || movie.original_title || "Untitled";
      const rating = movie.vote_average != null ? movie.vote_average.toFixed(1) : "–";

      const titleEl = document.createElement("div");
      titleEl.style.fontWeight = "600";
      titleEl.style.fontSize = "0.9em";
      titleEl.innerText = year ? `${title} (${year})` : title;

      const metaEl = document.createElement("div");
      metaEl.style.fontSize = "0.75em";
      metaEl.innerText = `★ ${rating}`;

      text.appendChild(titleEl);
      text.appendChild(metaEl);
      cell.appendChild(text);

      grid.appendChild(cell);
    });

    wrapper.appendChild(grid);
    return wrapper;
  }
});
