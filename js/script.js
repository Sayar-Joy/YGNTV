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

function initMediaToggle() {
  const toggle = document.getElementById("mediaToggle");
  if (!toggle) return;
  const links = toggle.querySelectorAll("a[data-type]");
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (link.classList.contains("active")) return;
      links.forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
      const type = link.dataset.type;
      const header = document.querySelector("#header-container h5");
      if (header)
        header.textContent =
          type === "movies" ? "Popular Movies" : "Popular Series";
      console.log("Switched to:", type);
    });
  });
}

// Call renderAdHtml after DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  loadNavbar();
  renderAdHtml();
  renderSliderHtml(); // Add this line
  initMediaToggle();
});
