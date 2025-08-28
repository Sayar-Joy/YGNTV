/* Render paginated "all popular series" (18 per page) */

const SERIES_PER_PAGE = 18;

function getPageFromLocation() {
  const p = parseInt(
    new URLSearchParams(window.location.search).get("page") || "1",
    10
  );
  return Number.isNaN(p) || p < 1 ? 1 : p;
}

async function loadNavbar() {
  const container = document.getElementById("navbar-container");
  if (!container) return;
  try {
    const res = await fetch("components/navbar.html", { cache: "no-store" });
    container.innerHTML = await res.text();
    setActiveNavLink();
    initNavbarInteractions();
    initSearchDemo();
  } catch (e) {
    console.error("loadNavbar:", e);
  }
}

function setActiveNavLink() {
  let file = window.location.pathname.split("/").pop();
  if (!file || file === "") file = "index.html";
  document
    .querySelectorAll(
      "#navbar-container .nav-right a, #navbar-container .mobile-nav a"
    )
    .forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === file)
    );
}

function initNavbarInteractions() {
  const burger = document.getElementById("hamburger");
  const mobileNav = document.getElementById("navLinks");
  if (!burger || !mobileNav) return;
  burger.addEventListener("click", () => mobileNav.classList.toggle("show"));
  document.addEventListener("click", (e) => {
    if (!mobileNav.classList.contains("show")) return;
    if (!mobileNav.contains(e.target) && e.target !== burger)
      mobileNav.classList.remove("show");
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768 && mobileNav.classList.contains("show"))
      mobileNav.classList.remove("show");
  });
}

function initSearchDemo() {
  const form = document.getElementById("searchForm");
  const input = document.getElementById("searchInput");
  if (!form || !input) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    console.log("search:", input.value);
  });
}

async function renderAdHtml() {
  const adContainer = document.getElementById("ad-container");
  if (!adContainer) return;
  try {
    const res = await fetch("components/ad.html", { cache: "no-store" });
    adContainer.innerHTML = await res.text();
  } catch (e) {
    adContainer.innerHTML = "<p style='color:red;'>Failed to load ad.</p>";
    console.error("renderAdHtml:", e);
  }
}

async function fetchSeriesPage(page = 1) {
  const url = `http://localhost/movie_api/api.php?type=series&page=${encodeURIComponent(
    page
  )}&ts=${Date.now()}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json || !Array.isArray(json.data))
      throw new Error("Invalid API response: missing data array");
    return json;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

function renderSeriesGridInto(containerId, items) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  if (!items || items.length === 0) {
    container.innerHTML = "<p>No series available.</p>";
    return;
  }
  items.forEach((item) => {
    const title = item.title || item.name || "Untitled";
    const poster = item.image || "images/placeholder.png";
    const duration = item.duration ? `${item.duration} mins` : "";
    const year = item.year || "";
    const id = item.id || "";
    const a = document.createElement("a");
    a.className = "movie-card";
    a.href = `detail.html?id=${encodeURIComponent(id)}&type=series`;
    a.setAttribute("role", "link");
    a.setAttribute("aria-label", title);
    a.dataset.id = id;
    a.dataset.type = "series";
    a.innerHTML = `
      <div class="movie-poster-wrap">
        <img src="${poster}" alt="${title}" onerror="this.src='images/placeholder.png'">
      </div>
      <h6>${title}</h6>
      ${duration ? `<p>${duration}</p>` : ""}
      ${year ? `<p>${year}</p>` : ""}
    `;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (id)
        window.location.href = `detail.html?id=${encodeURIComponent(
          id
        )}&type=series`;
    });
    container.appendChild(a);
  });
}

function renderPagination(
  containerId,
  totalCount,
  currentPage,
  perPage = SERIES_PER_PAGE
) {
  const totalPages = Math.max(
    1,
    Math.ceil((Number(totalCount) || 0) / perPage)
  );
  let pagContainer = document.getElementById(containerId + "-pagination");
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!pagContainer) {
    pagContainer = document.createElement("div");
    pagContainer.id = containerId + "-pagination";
    pagContainer.className = "pagination";
    container.insertAdjacentElement("afterend", pagContainer);
  }

  pagContainer.dataset.currentPage = String(currentPage);
  pagContainer.dataset.perPage = String(perPage);

  const windowSize = 7;
  let start = Math.max(1, currentPage - Math.floor(windowSize / 2));
  let end = start + windowSize - 1;
  if (end > totalPages) {
    end = totalPages;
    start = Math.max(1, end - windowSize + 1);
  }

  const makeBtn = (p, label = null, cls = "") =>
    typeof p === "number"
      ? `<button class="pg-btn ${cls}" data-page="${p}">${label ?? p}</button>`
      : `<button class="pg-btn ${cls}" data-action="${p}">${
          label ?? p
        }</button>`;

  let html = "";
  html += makeBtn("prev", "Prev", currentPage === 1 ? "disabled" : "");
  if (start > 1) html += makeBtn(1, "1");
  if (start > 2) html += `<span class="pg-ellipsis">…</span>`;
  for (let p = start; p <= end; p++)
    html += makeBtn(p, String(p), p === currentPage ? "active" : "");
  if (end < totalPages - 1) html += `<span class="pg-ellipsis">…</span>`;
  if (end < totalPages) html += makeBtn(totalPages, String(totalPages));
  html += makeBtn("next", "Next", currentPage === totalPages ? "disabled" : "");

  pagContainer.innerHTML = html;

  // renderer selection (series file only renders series)
  const renderer = containerId.includes("trending")
    ? renderTrendingAll
    : renderPopularAll;

  pagContainer.removeEventListener?.("click", pagContainer._pgHandler);
  pagContainer._pgHandler = function (ev) {
    const btn = ev.target.closest(".pg-btn");
    if (!btn) return;
    if (btn.classList.contains("disabled")) return;

    let p;
    const cur = parseInt(pagContainer.dataset.currentPage || "1", 10);
    if (btn.dataset.page) {
      p = Math.max(
        1,
        Math.min(totalPages, parseInt(btn.dataset.page, 10) || 1)
      );
    } else if (btn.dataset.action === "prev") {
      p = Math.max(1, cur - 1);
    } else if (btn.dataset.action === "next") {
      p = Math.min(totalPages, cur + 1);
    } else {
      return;
    }

    if (p === cur) return;

    const params = new URLSearchParams(window.location.search);
    params.set("page", String(p));
    history.pushState({}, "", `${location.pathname}?${params.toString()}`);

    pagContainer.dataset.currentPage = String(p);
    renderer(p);

    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 200, behavior: "smooth" });
  };
  pagContainer.addEventListener("click", pagContainer._pgHandler);
}

async function renderPopularAll(page = 1) {
  const containerId = "popular-series-container-all";
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "<p class='loading-msg'>Loading...</p>";
  try {
    const json = await fetchSeriesPage(page);
    const perPage = Number(json.perPage) || SERIES_PER_PAGE;
    const total = Number(json.total) || Number(json.count) || 0;

    renderSeriesGridInto(containerId, json.data || []);
    renderPagination(containerId, total, Number(json.page) || page, perPage);
  } catch (err) {
    container.innerHTML = `<div style="color:#f66">Failed to load series: ${String(
      err.message || err
    )}</div>`;
    console.error("renderPopularAll (series):", err);
  }
}

async function renderTrendingAll(page = 1) {
  const containerId = "trending-series-container-all";
  const container = document.getElementById(containerId);
  if (!container) {
    console.warn(
      "[allSeries] renderTrendingAll: container not found:",
      containerId
    );
    return;
  }
  container.innerHTML = "<p class='loading-msg'>Loading...</p>";
  try {
    const json = await fetchSeriesPage(page);
    const perPage = Number(json.perPage) || SERIES_PER_PAGE;
    const total = Number(json.total) || Number(json.count) || 0;
    const apiPage = Number(json.page) || page;

    const itemsAll = Array.isArray(json.data)
      ? json.data.slice().reverse()
      : [];
    const itemsPage = itemsAll.slice(0, perPage);

    renderSeriesGridInto(containerId, itemsPage);
    renderPagination(containerId, total, apiPage, perPage);
  } catch (err) {
    container.innerHTML = `<div style="color:#f66">Failed to load trending series: ${String(
      err.message || err
    )}</div>`;
    console.error("[allSeries] renderTrendingAll error:", err);
  }
}

// Init handler
document.addEventListener("DOMContentLoaded", () => {
  const popularContainer = document.getElementById(
    "popular-series-container-all"
  );
  const trendingContainer = document.getElementById(
    "trending-series-container-all"
  );
  if (!popularContainer && !trendingContainer) return;

  loadNavbar();
  renderAdHtml();

  const page = getPageFromLocation();

  if (popularContainer) renderPopularAll(page);
  if (trendingContainer) renderTrendingAll(page);

  window.addEventListener("popstate", () => {
    const p = getPageFromLocation();
    if (popularContainer) renderPopularAll(p);
    if (trendingContainer) renderTrendingAll(p);
  });
});
