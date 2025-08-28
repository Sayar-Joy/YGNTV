async function loadNavbar() {
  const container = document.getElementById("navbar-container");
  if (!container) return;
  try {
    const res = await fetch("components/navbar.html", { cache: "no-store" });
    const html = await res.text();
    container.innerHTML = html;
    setActiveNavLink(); // NEW: highlight current page
    initNavbarInteractions();
    initSearchDemo();
  } catch (e) {
    console.error("Failed to load navbar:", e);
  }
}

function setActiveNavLink() {
  // Get last part of path (e.g. movies.html). Treat empty as [index.html](http://_vscodecontentref_/1)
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
  burger.addEventListener("click", () => {
    mobileNav.classList.toggle("show");
  });
  // Optional: close on outside click
  document.addEventListener("click", (e) => {
    if (!mobileNav.classList.contains("show")) return;
    if (!mobileNav.contains(e.target) && e.target !== burger) {
      mobileNav.classList.remove("show");
    }
  });
  // Optional: reset on resize above breakpoint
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
    console.log("hi", input.value);
  });
}

// Render ad.html content inside #ad-container
async function renderAdHtml() {
  const adContainer = document.getElementById("ad-container");
  if (!adContainer) return;
  try {
    const res = await fetch("components/ad.html", { cache: "no-store" });
    const html = await res.text();
    adContainer.innerHTML = html;
  } catch (e) {
    adContainer.innerHTML = "<p style='color:red;'>Failed to load ad.</p>";
    console.error("Failed to load ad.html:", e);
  }
}

// Render slider.html content inside #slider-container and initialize slider
async function renderSliderHtml() {
  const sliderContainer = document.getElementById("slider-container");
  if (!sliderContainer) return;
  try {
    const res = await fetch("components/slider.html", { cache: "no-store" });
    const html = await res.text();
    sliderContainer.innerHTML = html;
    initSlider();
  } catch (e) {
    sliderContainer.innerHTML =
      "<p style='color:red;'>Failed to load slider.</p>";
    console.error("Failed to load slider.html:", e);
  }
}

// Automated slider logic
function initSlider() {
  const slider = document.querySelector("#slider-container .slider");
  const slides = slider?.querySelector(".slides");
  const slideImgs = slides?.querySelectorAll(".slide");
  const dots = slider?.querySelectorAll(".slider-dot");
  if (!slider || !slides || !slideImgs || slideImgs.length === 0) return;

  let current = 0;
  const total = slideImgs.length;
  let intervalId;

  function goToSlide(idx) {
    slides.style.transform = `translateX(-${idx * 100}%)`;
    if (dots) {
      dots.forEach((dot) => dot.classList.remove("active"));
      if (dots[idx]) dots[idx].classList.add("active");
    }
  }

  function nextSlide() {
    current = (current + 1) % total;
    goToSlide(current);
  }

  // Start auto sliding
  intervalId = setInterval(nextSlide, 3000);

  // Pause on hover
  slider.addEventListener("mouseenter", () => clearInterval(intervalId));
  slider.addEventListener("mouseleave", () => {
    intervalId = setInterval(nextSlide, 3000);
  });

  // Dot controls
  if (dots) {
    dots.forEach((dot, idx) => {
      dot.addEventListener("click", () => {
        current = idx;
        goToSlide(current);
      });
    });
  }

  // Initialize position and active dot
  goToSlide(current);
}

// helper: determine type from URL like "?series" or "?movies"
function typeFromLocation() {
  const q = (window.location.search || "").replace(/^\?/, "");
  return q === "series" ? "series" : q === "movies" ? "movies" : "movies";
}

/* ---------- API DATA LOADING (REVISED) ---------- */

// Build a safe absolute API URL
function buildApiUrl() {
  // Hardcode base to localhost root instead of window.origin
  const base =
    window.location.protocol === "file:"
      ? "http://localhost"
      : `${window.location.protocol}//${window.location.hostname}`;
  return `${base}/movie_api/api.php?type=both&ts=${Date.now()}`;
}

function showLoading() {
  ["popular-movies-container", "trending-movies-container"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = "<p class='loading-msg'>Loading...</p>";
  });
}

function showDataError(msg, raw = "") {
  ["popular-movies-container", "trending-movies-container"].forEach((id) => {
    const el = document.getElementById(id);
    if (el)
      el.innerHTML = `<div style="color:#f66;font-size:.75rem;">
        ${msg}
        <button id="retryFetch" style="margin-left:6px;">Retry</button>
        ${
          raw
            ? `<details style="margin-top:4px;"><summary style="cursor:pointer;">Details</summary><pre style="white-space:pre-wrap;font-size:.65rem;">${raw
                .replace(
                  /[<>&]/g,
                  (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])
                )
                .slice(0, 2000)}</pre></details>`
            : ""
        }
      </div>`;
  });
}

async function fetchApiData() {
  const url = buildApiUrl();
  console.log("[API] Fetching:", url);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout
  let res;
  try {
    res = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timeout);
    if (e.name === "AbortError")
      throw new Error("Timeout (10s) contacting API");
    throw new Error("Network / CORS error: " + e.message);
  }
  clearTimeout(timeout);

  const status = res.status;
  const ct = res.headers.get("content-type") || "";
  const raw = await res.text();
  const trimmed = raw.trim();

  console.log("[API] Status:", status, "Content-Type:", ct);
  if (!res.ok) {
    throw new Error(`HTTP ${status} (body length ${raw.length})`);
  }

  try {
    const json = JSON.parse(trimmed);
    if (
      !json ||
      typeof json !== "object" ||
      (!Array.isArray(json.movies) && !Array.isArray(json.series))
    ) {
      throw new Error("Missing movies/series arrays");
    }
    console.log("[API] Parsed OK:", {
      movies: json.movies?.length,
      series: json.series?.length,
    });
    return json;
  } catch (e) {
    console.error("[API] Parse failed. Raw snippet:", trimmed.slice(0, 500));
    throw new Error("Invalid JSON: " + e.message);
  }
}

// Fetch movies list (pageed movies endpoint)
async function fetchMoviesList(page = 1) {
  const url = `http://localhost/movie_api/api.php?type=movies&page=${encodeURIComponent(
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
    // API returns { count, data: [...] }
    if (!json || !Array.isArray(json.data))
      throw new Error("Invalid API response");
    return json.data;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

// Replace DOMContentLoaded initializer to use movies endpoint and render 12 items each
document.addEventListener("DOMContentLoaded", async () => {
  loadNavbar();
  renderAdHtml();
  renderSliderHtml();

  showLoading();

  let movies;
  try {
    movies = await fetchMoviesList(1); // use page=1 as requested
  } catch (e) {
    console.error("[API] Failed to load movies:", e);
    showDataError("Failed to load movies: " + (e.message || e));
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

  // Ensure we have an array
  if (!Array.isArray(movies)) {
    showDataError("API returned no movies.");
    return;
  }

  // Render 12 items for popular and 12 for trending
  const popular12 = movies.slice(0, 12);
  const trending12 = movies.slice(0, 12).slice().reverse();

  renderMoviesInto("popular-movies-container", popular12);
  renderMoviesInto("trending-movies-container", trending12);
});

// (Optional) expose for console debugging
window.__dumpMediaData = () => {
  console.log(
    "Popular container HTML:",
    document.getElementById("popular-movies-container")?.innerHTML
  );
  console.log(
    "Trending container HTML:",
    document.getElementById("trending-movies-container")?.innerHTML
  );
};

// Update initMediaToggle to NOT fallback to local data.js
function initMediaToggle(globalData) {
  if (!globalData) return;

  const container = document.getElementById("mediaToggle");
  if (!container) return;
  const links = container.querySelectorAll("a[data-type]");

  links.forEach((a) => a.setAttribute("href", `index.html?${a.dataset.type}`));

  function setActive(type, push = true) {
    links.forEach((a) => a.classList.toggle("active", a.dataset.type === type));

    const typeTitle = type === "series" ? "Series" : "Movies";

    // Because duplicate id="header-container" exists, use all matching elements
    document.querySelectorAll("#header-container h5").forEach((h5, idx) => {
      h5.textContent = (idx === 0 ? "Popular " : "Trending ") + typeTitle;
    });

    const popular = getItemsForType(globalData, type);
    const trending = popular.slice().reverse();

    renderMoviesInto("popular-movies-container", popular);
    renderMoviesInto("trending-movies-container", trending);

    if (push) history.pushState({ type }, "", `index.html?${type}`);
  }

  links.forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      setActive(a.dataset.type, true);
    });
  });

  window.addEventListener("popstate", () => {
    setActive(typeFromLocation(), false);
  });

  setActive(typeFromLocation(), false);
}

// getItemsForType unchanged but now only uses provided globalData
function getItemsForType(globalData, type) {
  if (!globalData) return [];
  if (type === "series" && Array.isArray(globalData.series))
    return globalData.series.slice(0, 6);
  if (type !== "series" && Array.isArray(globalData.movies))
    return globalData.movies.slice(0, 6);
  return [];
}

function renderMoviesInto(containerId, movies, options = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = "";
  if (!movies || movies.length === 0) {
    container.innerHTML = "<p>No movies available.</p>";
    return;
  }

  // PAGE IS MOVIES-ONLY: force type to 'movies'
  const currentType = "movies";

  movies.forEach((item) => {
    const title = item.title || item.name || "Untitled";
    const poster = item.image || item.poster || "images/placeholder.png";
    const duration = item.duration || "";
    const year =
      item.year || (item.release_date ? item.release_date.split("-")[0] : "");
    const id = item.id || "";

    const itemCardLink = document.createElement("a");
    itemCardLink.classList.add("movie-card");
    itemCardLink.setAttribute(
      "href",
      `detail.html?id=${encodeURIComponent(id)}${
        currentType === "series" ? "&type=series" : ""
      }`
    );
    itemCardLink.setAttribute("role", "link");
    itemCardLink.setAttribute("aria-label", title);
    itemCardLink.dataset.id = id;
    itemCardLink.dataset.type = currentType;

    itemCardLink.innerHTML = `
            <div class="movie-poster-wrap">
              <img src="${poster}" alt="${title}" onerror="this.src='images/placeholder.png'">
            </div>
            <h6>${title}</h6>
            ${duration ? `<p>${duration} mins</p>` : ""}
            ${year ? `<p>${year}</p>` : ""}
        `;

    itemCardLink.addEventListener("click", (e) => {
      e.preventDefault();
      if (id) {
        window.location.href = `detail.html?id=${encodeURIComponent(id)}`;
      }
    });

    container.appendChild(itemCardLink);
  });
}

// Replace DOMContentLoaded initializer: movies-only page
document.addEventListener("DOMContentLoaded", async () => {
  loadNavbar();
  renderAdHtml();
  renderSliderHtml();

  showLoading();

  let globalData;
  try {
    globalData = await fetchApiData();
  } catch (e) {
    console.error("[API] Final failure:", e);
    showDataError("Failed to load data: " + e.message);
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

  // Render only movies (first 6 popular, trending reversed)
  const movies = Array.isArray(globalData.movies)
    ? globalData.movies.slice(0, 6)
    : [];
  const popularSix = movies;
  const trendingSixReversed = movies.slice().reverse();

  renderMoviesInto("popular-movies-container", popularSix);
  renderMoviesInto("trending-movies-container", trendingSixReversed);
});

// All references to data.js and window.data have been removed.
// This script now relies solely on the API for data loading.
