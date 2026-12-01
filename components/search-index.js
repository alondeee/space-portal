let universeData = [];

function formatCatalogId(rawId) {
  return rawId.replace(/^([A-Za-z]+)(\d+)/, "$1 $2");
}

fetch("/space-portal/assets/data/NGC-IC-M-essentials.json")
  .then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then((data) => {
    universeData = data.sort((a, b) =>
      (a.id || "").localeCompare(b.id || "", undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );
  })
  .catch((err) => console.error("Could not load database:", err));

function setupSearchBar(searchInput, resultsContainer) {
  // Skip if missing on this page or already set up
  if (!searchInput || !resultsContainer || searchInput.dataset.bound) return;
  searchInput.dataset.bound = "true";

  let currentMatches = [];

  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.trim().toLowerCase();
    resultsContainer.innerHTML = "";

    if (query.length < 2) {
      resultsContainer.style.display = "none";
      return;
    }

    const compactQuery = query.replace(/\s+/g, "");

    const startsWithMatches = universeData.filter(
      (item) => item.id && item.id.toLowerCase().startsWith(compactQuery),
    );

    const otherMatches = universeData.filter((item) => {
      if (item.id && item.id.toLowerCase().startsWith(compactQuery))
        return false;
      const idMatch = item.id && item.id.toLowerCase().includes(compactQuery);
      const nameMatch = item.name && item.name.toLowerCase().includes(query);
      return idMatch || nameMatch;
    });

    currentMatches = [...startsWithMatches, ...otherMatches].slice(0, 10);

    if (currentMatches.length > 0) {
      resultsContainer.style.display = "block";
      currentMatches.forEach((item) => {
        const div = document.createElement("div");
        div.className = "search-result-item";
        const formattedId = formatCatalogId(item.id);
        const label = item.name ? `${formattedId}: ${item.name}` : formattedId;

        div.innerHTML = `<a href="/space-portal/components/details.html?id=${encodeURIComponent(item.id)}">${label} <span>(${item.type || "Object"})</span></a>`;
        resultsContainer.appendChild(div);
      });
    } else {
      resultsContainer.style.display = "none";
    }
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && currentMatches.length > 0) {
      e.preventDefault();
      window.location.href = `/space-portal/components/details.html?id=${encodeURIComponent(currentMatches[0].id)}`;
    }
  });

  document.addEventListener("click", (e) => {
    if (
      !searchInput.contains(e.target) &&
      !resultsContainer.contains(e.target)
    ) {
      resultsContainer.style.display = "none";
    }
  });
}

function initSearch(retries = 0) {
  // Set up Index search (runs immediately if on index.html)
  const indexInput = document.getElementById("index-site-search");
  const indexResults = document.getElementById("index-search-results");
  setupSearchBar(indexInput, indexResults);

  // Set up Nav search (retries until navigation.html finishes loading)
  const navInput = document.getElementById("site-search");
  const navResults = document.getElementById("search-results");

  if (!navInput || !navResults) {
    if (retries < 30) {
      setTimeout(() => initSearch(retries + 1), 100);
    }
    return;
  }

  setupSearchBar(navInput, navResults);
}

document.addEventListener("DOMContentLoaded", () => initSearch());
