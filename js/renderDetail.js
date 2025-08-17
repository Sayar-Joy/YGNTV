// Helper: get query param by name
function getQueryParam(name) {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

// Render movie detail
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

  // Fallback structure if API returns a single object
  const item = data.movie || data.series || data || {};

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
  }

  // Render HTML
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
            item.budget ? "$" + item.budget.toLocaleString() : "N/A"
          }</strong> / Revenue: <strong>${
    item.revenue ? "$" + item.revenue.toLocaleString() : "N/A"
  }</strong></p>
          <div class="genre-list">
            ${genresHtml}
          </div>
          <p>${item.review || item.description || "No review available."}</p>
        </div>
      </div>

      <div class="action-buttons">
        <a href="#" class="btn-warning">Watch Now</a>
        <a href="#" class="btn-red">Subscribe to YouTube channel</a>

      </div>
      <p></p>
      <p></p>

      <div class="related-header">
        <h5>Related ${type === "series" ? "Series" : "Movies"}</h5>
        <button class="red-button">See all<span class="arrow">→</span></button>
      </div>
    </div>
  `;
}

// Run on page load
document.addEventListener("DOMContentLoaded", renderDetail);
