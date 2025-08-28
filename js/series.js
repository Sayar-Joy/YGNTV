// Minimal series-only page script (mirrors movies.js behavior)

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
    console.error("Failed to load navbar:", e);
  }
}

function setActiveNavLink() {
  let file = window.location.pathname.split("/").pop();
  if (!file || file === "") file = "index.html";
  const links = document.querySelectorAll(
    "#navbar-container .nav-right a, #navbar-container .mobile-nav a"
  );
  links.forEach((a) => a.classList.remove("active"));
  links.forEach((a) => {
    const href = a.getAttribute("href");
    if (href === file || (file === "index.html" && href === "index.html")) {
      a.classList.add("active");
    }
  });
}

function initNavbarInteractions() {
  const burger = document.getElementById("hamburger");
  const mobileNav = document.getElementById("navLinks");
  if (!burger || !mobileNav) return;
  burger.addEventListener("click", () => mobileNav.classList.toggle("show"));
  document.addEventListener("click", (e) => {
    if (!mobileNav.classList.contains("show")) return;
    if (!mobileNav.contains(e.target) && e.target !== burger) {
      mobileNav.classList.remove("show");
    }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768 && mobileNav.classList.contains("show")) {
      mobileNav.classList.remove("show");
    }
  });
}

function initSearchDemo() {
  const form = document.getElementById("searchForm");
  const input = document.getElementById("searchInput");
  if (!form || !input) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    console.log("Search demo:", input.value);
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
    console.error("Failed to load ad.html:", e);
  }
}

/* ---------- Helpers & API ---------- */

function showLoading() {
  ["popular-series-container", "trending-series-container"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = "<p class='loading-msg'>Loading...</p>";
  });
}

function showDataError(msg, raw = "") {
  ["popular-series-container", "trending-series-container"].forEach((id) => {
    const el = document.getElementById(id);
    if (el)
      el.innerHTML = `<div style="color:#f66;font-size:.9rem;">
        ${msg}
        <button id="retryFetch" style="margin-left:8px;">Retry</button>
        ${
          raw
            ? `<details style="margin-top:6px;"><summary style="cursor:pointer;">Details</summary><pre style="white-space:pre-wrap;font-size:.75rem;">${String(
                raw
              ).slice(0, 2000)}</pre></details>`
            : ""
        }
      </div>`;
  });
}

async function fetchSeriesList(page = 1) {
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
    const raw = await res.text();
    const json = JSON.parse(raw);
    if (!json || !Array.isArray(json.data)) throw new Error("Invalid API response");
    return json.data;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/* ---------- Rendering ---------- */

function renderSeriesInto(containerId, items) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  if (!items || items.length === 0) {
    container.innerHTML = "<p>No items available.</p>";
    return;
  }

  items.forEach((item) => {
    const title = item.title || item.name || "Untitled";
    const poster = item.image || item.poster || "images/placeholder.png";
    const duration = item.duration || "";
    const year = item.year || (item.release_date ? item.release_date.split("-")[0] : "");
    const id = item.id || "";

    const link = document.createElement("a");
    link.className = "movie-card";
    // force type=series in detail link
    link.href = `detail.html?id=${encodeURIComponent(id)}&type=series`;
    link.setAttribute("role", "link");
    link.setAttribute("aria-label", title);
    link.dataset.id = id;
    link.dataset.type = "series";

    link.innerHTML = `
      <div class="movie-poster-wrap">
        <img src="${poster}" alt="${title}" onerror="this.src='images/placeholder.png'">
      </div>
      <h6>${title}</h6>
      ${duration ? `<p>${duration} mins</p>` : ""}
      ${year ? `<p>${year}</p>` : ""}
    `;

    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (id) window.location.href = `detail.html?id=${encodeURIComponent(id)}&type=series`;
    });

    container.appendChild(link);
  });
}

/* ---------- Init (series-only) ---------- */

document.addEventListener("DOMContentLoaded", async () => {
  loadNavbar();
  renderAdHtml();

  showLoading();

  let series;
  try {
    series = await fetchSeriesList(1);
  } catch (e) {
    console.error("[API] Failed to load series:", e);
    showDataError("Failed to load series: " + (e.message || e));
    document.addEventListener(
      "click",
      (ev) => {
        if (ev.target && ev.target.id === "retryFetch") {
          showLoading();
          setTimeout(() => location.reload(), 50);
        }
      },
      { once: true }
    );
    return;
  }

  const popular12 = series.slice(0, 12);
  const trending12 = series.slice(0, 12).slice().reverse();

  renderSeriesInto("popular-series-container", popular12);
  renderSeriesInto("trending-series-container", trending12);
});