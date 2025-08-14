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

// Call renderAdHtml after DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  loadNavbar();
  renderAdHtml();
});
