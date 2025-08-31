// Helper: get query param by name
function getQueryParam(name) {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

// Render related movies/series cards (same style as main cards)
function renderRelatedCards(related, type = "movies") {
  if (!Array.isArray(related) || related.length === 0)
    return "<p>No related found.</p>";

  // Use the same markup as renderMoviesInto
  return `
    <div class="movie-card-container related-movie-card-container">
      ${related
        .map(
          (item) => `
        <a class="movie-card" href="detail.html?id=${encodeURIComponent(
          item.id
        )}${type === "series" ? "&type=series" : ""}" role="link" aria-label="${
            item.title || ""
          }" data-id="${item.id}" data-type="${type}">
          <div class="movie-poster-wrap">
            <img src="${item.image || "images/placeholder.png"}" alt="${
            item.title || ""
          }" onerror="this.src='images/placeholder.png'">
          </div>
          <h6>${item.title || "Untitled"}</h6>
          ${item.duration ? `<p>${item.duration} mins</p>` : ""}
          ${item.year ? `<p>${item.year}</p>` : ""}
        </a>
      `
        )
        .join("")}
    </div>
  `;
}

async function renderDetail() {
  const id = getQueryParam("id");
  const type = getQueryParam("type") === "series" ? "series" : "movies";
  const container = document.getElementById("detail-container");
  if (!container) return;

  if (!id) {
    container.innerHTML = "<p style='color:red'>No ID provided.</p>";
    return;
  }

  // Fetch detail from API
  const apiUrl = `http://localhost/movie_api/api.php?type=${type}&id=${encodeURIComponent(
    id
  )}`;
  let data;
  try {
    const res = await fetch(apiUrl, { cache: "no-store" });
    if (!res.ok) throw new Error("API error");
    data = await res.json();
  } catch (e) {
    container.innerHTML = "<p style='color:red'>Failed to load details.</p>";
    return;
  }

  // Support both old and new API formats
  const item = data.detail || data.movie || data.series || data || {};
  const related = data.related || [];

  // Set document title for nicer breadcrumb label
  try {
    const base = type === "series" ? "Series" : "Movies";
    if (item.title) document.title = `${item.title} - ${base}`;
  } catch {}

  // Render genres as badges
  let genresHtml = "";
  if (Array.isArray(item.genres)) {
    genresHtml = item.genres
      .map(
        (g, i) =>
          `<a class="genre-link"><span class="genre-badge">${g}</span></a>${
            i < item.genres.length - 1 ? "," : ""
          }`
      )
      .join(" ");
  } else if (typeof item.genre === "string") {
    genresHtml = item.genre
      .split(",")
      .map(
        (g, i, arr) =>
          `<a class="genre-link"><span class="genre-badge">${g.trim()}</span></a>${
            i < arr.length - 1 ? "," : ""
          }`
      )
      .join(" ");
  }

  // YouTube embed (if available)
  let youTubeEmbed = "";
  if (item.youTube) {
    // Extract video ID from various YouTube URL formats
    let videoId = "";
    try {
      const ytUrl = new URL(item.youTube);
      if (ytUrl.hostname.includes("youtu.be")) {
        videoId = ytUrl.pathname.replace("/", "");
      } else if (ytUrl.searchParams.has("v")) {
        videoId = ytUrl.searchParams.get("v");
      } else {
        // fallback: try to extract last path segment
        videoId = ytUrl.pathname.split("/").pop();
      }
    } catch {
      // fallback: try regex
      const match = item.youTube.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/);
      if (match) videoId = match[1];
    }
    if (videoId) {
      youTubeEmbed = `
        <div class="youtube-embed-wrap" style="margin-bottom:1.5rem;">
          <iframe width="100%" height="340" src="https://www.youtube.com/embed/${videoId}" 
            title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen>
          </iframe>
        </div>
      `;
    }
  }

  container.innerHTML = `
    <div class="movie-container">
      <div class="row-custom">
        <div class="col-img text-center-custom">
          <img src="${
            item.image || "images/example.jpg"
          }" class="movie-poster" alt="${item.title || ""}" />
        </div>
        <div class="col-info">
          <h2>${item.title || "Title"}${item.year ? ` (${item.year})` : ""}</h2>
          <p>IMDB Rating: <strong>${
            item.rating ? item.rating + "%" : "N/A"
          }</strong></p>
          <p>Budget: <strong>${
            item.budget ? "$" + item.budget : "N/A"
          }</strong> / Revenue: <strong>${
    item.revenue ? "$" + item.revenue : "N/A"
  }</strong></p>
          <div class="genre-list">
            ${genresHtml}
          </div>
          <p>${item.review || item.description || "No review available."}</p>
        </div>
      </div>

      ${youTubeEmbed}

      <div class="action-buttons">
        <a href="${
          item.watchlink ? item.watchlink : "#"
        }" class="btn-warning" target="_blank" rel="noopener">Watch Now</a>
        <a href="${
          item.subcribe ? item.subcribe : "#"
        }" class="btn-red" target="_blank" rel="noopener">Subscribe to YouTube channel</a>
      </div>
      <p></p>
      <p></p>

      <div class="related-header">
        <h5>Related ${type === "series" ? "Series" : "Movies"}</h5>
      </div>
      ${renderRelatedCards(related, type)}
    </div>
  `;

  // Enable SPA-like navigation for related cards
  document
    .querySelectorAll(".related-movie-card-container .movie-card")
    .forEach((card) => {
      card.addEventListener("click", function (e) {
        e.preventDefault();
        const rid = card.dataset.id;
        const rtype = card.dataset.type;
        if (rid) {
          window.location.href = `detail.html?id=${encodeURIComponent(rid)}${
            rtype === "series" ? "&type=series" : ""
          }`;
        }
      });
      card.style.cursor = "pointer";
    });
}

// Run on page load
document.addEventListener("DOMContentLoaded", renderDetail);

// If breadcrumb script is loaded, update after detail renders
document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.updateBreadcrumb === "function") {
    // slight delay to ensure title has been set
    setTimeout(() => window.updateBreadcrumb(), 0);
  }
});
