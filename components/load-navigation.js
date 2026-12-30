document.addEventListener("DOMContentLoaded", function () {
  loadNavigation();
});

function fixNavigationLinks() {
  const basePath = "/space-portal/";
  const links = document.querySelectorAll(
    '.site-nav a[href^="/"]:not([href^="/space-portal/"])',
  );

  links.forEach((link) => {
    const href = link.getAttribute("href");
    if (href.startsWith("/") && !href.startsWith("/space-portal/")) {
      const newHref = "/space-portal" + href;
      link.setAttribute("href", newHref);
      console.log("Fixed link:", href, "→", newHref);
    }
  });
}

function enableSeamlessNavigation() {
  document.addEventListener("click", async function (e) {
    const link = e.target.closest("a");
    if (!link) return;

    const href = link.getAttribute("href");
    if (
      !href ||
      href.startsWith("http") ||
      href.startsWith("#") ||
      link.target === "_blank" ||
      link.hasAttribute("data-no-spa")
    ) {
      return; // Let external links, anchor links, and new-tab links work normally
    }

    // Check if both current and target pages have a <main> container
    const currentMain = document.querySelector("main");
    if (!currentMain) return;

    e.preventDefault(); // Stop full browser reload so music keeps playing!

    try {
      const response = await fetch(link.href);
      const htmlText = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, "text/html");
      const newMain = doc.querySelector("main");

      if (!newMain) {
        window.location.href = link.href; // Fallback if target page has no <main>
        return;
      }

      // 1. Swap <main> content and page title
      currentMain.innerHTML = newMain.innerHTML;
      document.title = doc.title;
      window.history.pushState({}, "", link.href);
      window.scrollTo(0, 0);

      // 2. Re-run any inline/page scripts inside the new <main>
      newMain.querySelectorAll("script").forEach((oldScript) => {
        const newScript = document.createElement("script");
        if (oldScript.src) {
          newScript.src = oldScript.src;
        } else {
          newScript.textContent = oldScript.textContent;
        }
        document.body.appendChild(newScript);
      });

      // 3. Close mobile menu panel if it was open
      const menuPanel = document.getElementById("menuPanel");
      const menuOverlay = document.getElementById("menuOverlay");
      if (menuPanel) menuPanel.classList.remove("active");
      menuOverlay.style.display = "none"; 
      document.body.style.overflow = "";
    } catch (err) {
      window.location.href = link.href; // Safe fallback on error
    }
  });

  // Support browser Back / Forward buttons
  window.addEventListener("popstate", () => {
    window.location.reload();
  });
}
enableSeamlessNavigation();


async function loadNavigation() {
  try {
    console.log("Current location:", window.location.pathname);
    console.log("Root path:", window.location.origin);

    console.log(`Fetching: /components/navigation.html`);
    const navResponse = await fetch(`/space-portal/navigation.html`);
    console.log("navigation.html status:", navResponse.status);

    if (!navResponse.ok) {
      console.log("💡 Trying absolute path...");
      const absoluteResponse = await fetch("/space-portal/navigation.html");
      if (absoluteResponse.ok) {
        const navHtml = await absoluteResponse.text();
        document.body.insertAdjacentHTML("afterbegin", navHtml);
        console.log("Navigation loaded from absolute path");
      } else {
        throw new Error("navigation.html not found");
      }
    } else {
      const navHtml = await navResponse.text();
      document.body.insertAdjacentHTML("afterbegin", navHtml);
      console.log("Navigation loaded from:", `/space-portal/navigation.html`);
    }

    console.log(`Fetching: /components/footer.html`);
    const footerResponse = await fetch(`/space-portal/components/footer.html`);

    if (!footerResponse.ok) {
      const absoluteFooter = await fetch("/space-portal/components/footer.html");
      if (absoluteFooter.ok) {
        const footerHtml = await absoluteFooter.text();
        document.body.insertAdjacentHTML("beforeend", footerHtml);
        console.log("Footer loaded from absolute path");
      }
    } else {
      const footerHtml = await footerResponse.text();
      document.body.insertAdjacentHTML("beforeend", footerHtml);
      console.log("Footer loaded from:", `/components/footer.html`);
    }

    // Fix the links
    fixNavigationLinks();
    await loadMusicPlayer();
    initMenu();
    initDropdowns();
    highlightCurrentPage();
  } catch (error) {
    console.error("Navigation loading error:", error);
  }
}

function initMenu() {
  const menuToggle = document.getElementById("menuToggle");
  const menuPanel = document.getElementById("menuPanel");
  const menuOverlay = document.getElementById("menuOverlay");
  const closeMenu = document.getElementById("closeMenu");

  if (!menuToggle || !menuPanel || !menuOverlay) {
    return;
  }

  menuToggle.addEventListener("click", function () {
    console.log("Menu button clicked - opening menu");
    menuPanel.classList.add("active");
    menuOverlay.style.display = "block";
    document.body.style.overflow = "hidden";
  });

  function closeMenuFunc() {
    menuPanel.classList.remove("active");
    menuOverlay.style.display = "none";
    document.body.style.overflow = "";
  }
  if (closeMenu) {
    closeMenu.addEventListener("click", closeMenuFunc);
  }

  if (menuOverlay) {
    menuOverlay.addEventListener("click", closeMenuFunc);
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menuPanel.classList.contains("active")) {
      closeMenuFunc();
    }
  });

  document.querySelectorAll(".menu-panel .site-nav a").forEach((link) => {
    link.addEventListener("click", function (e) {});
  });

  document.addEventListener("click", function (e) {
    if (
      menuPanel.classList.contains("active") &&
      !menuPanel.contains(e.target) &&
      e.target !== menuToggle &&
      !menuToggle.contains(e.target)
    ) {
      closeMenuFunc();
    }
  });
}

function initDropdowns() {
  const dropdowns = document.querySelectorAll(".nav-item.dropdown");

  dropdowns.forEach((dropdown) => {
    const toggle = dropdown.querySelector(".dropdown-toggle");
    const content = dropdown.querySelector(".dropdown-content");

    if (!toggle || !content) {
      console.warn("Dropdown missing toggle or content", dropdown);
      return;
    }

    dropdown.addEventListener("mouseenter", function () {
      if (window.innerWidth > 768) {
        this.classList.add("active");
        content.style.opacity = "1";
        content.style.visibility = "visible";
        content.style.transform = "translateY(0)";
      }
    });

    dropdown.addEventListener("mouseleave", function () {
      if (window.innerWidth > 768) {
        this.classList.remove("active");
        content.style.opacity = "0";
        content.style.visibility = "hidden";
        content.style.transform = "translateY(10px)";
      }
    });

    toggle.addEventListener("click", function (e) {
      if (window.innerWidth <= 768) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const isActive = dropdown.classList.contains("active");

        document.querySelectorAll(".nav-item.dropdown").forEach((item) => {
          if (item !== dropdown) {
            item.classList.remove("active");
            const otherContent = item.querySelector(".dropdown-content");
            if (otherContent) {
              otherContent.style.opacity = "0";
              otherContent.style.visibility = "hidden";
            }
          }
        });
        if (!isActive) {
          dropdown.classList.add("active");
          content.style.opacity = "1";
          content.style.visibility = "visible";
          content.style.transform = "translateY(0)";
        } else {
          dropdown.classList.remove("active");
          content.style.display = "none";
          content.style.opacity = "0";
          content.style.visibility = "hidden";
        }
        return false;
      }
    });
  });

  document.addEventListener("click", function (e) {
    if (window.innerWidth <= 768 && !e.target.closest(".nav-item.dropdown")) {
      document.querySelectorAll(".nav-item.dropdown").forEach((dropdown) => {
        dropdown.classList.remove("active");
        const content = dropdown.querySelector(".dropdown-content");
        if (content) {
          content.style.opacity = "0";
          content.style.visibility = "hidden";
        }
      });
    }
  });
}

function highlightCurrentPage() {
  const currentPage = window.location.pathname.split("/").pop();

  document.querySelectorAll(".site-nav a").forEach((link) => {
    link.classList.remove("active");
  });

  document.querySelectorAll(".site-nav a").forEach((link) => {
    const linkHref = link.getAttribute("href");

    if (
      (currentPage === "" || currentPage === "index.html") &&
      (linkHref === "index.html" || linkHref === "./")
    ) {
      link.classList.add("active");
    } else if (linkHref === currentPage) {
      link.classList.add("active");
    }
  });
}

async function loadAndInitMusicPlayer() {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/space-portal/components/music-player.js";
    script.onload = () => {
      setTimeout(() => {
        if (typeof initMusicPlayer === "function") {
          initMusicPlayer();
        }
        resolve();
      }, 100);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function loadMusicPlayer() {
  try {
    const response = await fetch("/space-portal/components/music-player.html");
    if (!response.ok) {
      console.log("Music player HTML not found (optional)");
      return;
    }

    const html = await response.text();
    document.body.insertAdjacentHTML("beforeend", html);

    console.log("✓ Music player HTML loaded");

    await loadAndInitMusicPlayer();
  } catch (error) {
    console.log("Music player not loaded:", error);
  }
}

// Monitor browser-native fullscreen (F11 / browser fullscreen) and toggle body class
function monitorBrowserFullscreen() {
  function update() {
    try {
      if (
        document.fullscreenElement ||
        document.webkitIsFullScreen ||
        document.mozFullScreen
      ) {
        document.body.classList.add("in-fullscreen");
      } else {
        document.body.classList.remove("in-fullscreen");
      }
    } catch (e) {
      // ignore
    }
  }

  document.addEventListener("fullscreenchange", update);
  document.addEventListener("webkitfullscreenchange", update);
  document.addEventListener("mozfullscreenchange", update);
  document.addEventListener("MSFullscreenChange", update);

  // initial check
  setTimeout(update, 50);
}

try {
  monitorBrowserFullscreen();
} catch (e) {}
