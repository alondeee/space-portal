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

function initSearch(retries = 0) {
  const searchInput = [
    document.getElementById("site-search"),
    document.getElementById("index-site-search"),
  ].filter(Boolean);
  const resultsContainer = document.getElementById("search-results", "hero-dropdown");

  if (!searchInput || !resultsContainer) {
    // If navigation.html hasn't finished loading yet, try again in 100ms
    if (retries < 30) {
      setTimeout(() => initSearch(retries + 1), 100);
    }
    return;
  }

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

document.addEventListener("DOMContentLoaded", () => initSearch());
