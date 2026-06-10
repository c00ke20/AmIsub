const API_KEY = "dc0f94d0e7b9af6f310c0bb8d7fb8bb4";
const BASE_URL = "https://api.themoviedb.org/3";

const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const resultsContainer = document.getElementById("results-container");

function getFlagIcon(countryCode) {
  if (!countryCode) return "";
  const code = countryCode.toLowerCase();
  return `<img src="https://flagcdn.com/w80/${code}.png" class="flag-img" title="${countryCode.toUpperCase()}">`;
}

searchBtn.addEventListener("click", performSearch);
searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") performSearch();
});

window.addEventListener("DOMContentLoaded", () => {
  searchInput.value = "The Matrix";
  performSearch();
});

async function performSearch() {
  const query = searchInput.value.trim();
  if (!query) return;
  resultsContainer.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding:100px; opacity:0.4; letter-spacing:2px;">SEARCHING...</div>`;
  try {
    const response = await fetch(
      `${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(query)}&language=en-US`,
    );
    const data = await response.json();
    let results = data.results.filter(
      (item) => item.media_type === "movie" || item.media_type === "tv",
    );
    if (results.length === 0) {
      resultsContainer.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding:100px;">NO DATA.</div>`;
      return;
    }
    renderResults(results);
  } catch (error) {
    resultsContainer.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding:100px;">ERROR.</div>`;
  }
}

async function renderResults(results) {
  resultsContainer.innerHTML = "";
  for (const item of results.slice(0, 15)) {
    const card = await createCard(item);
    if (card) resultsContainer.appendChild(card);
  }
}

async function createCard(item) {
  const isMovie = item.media_type === "movie";
  const imageUrl = item.poster_path
    ? `https://image.tmdb.org/t/p/w780${item.poster_path}`
    : null;
  if (!imageUrl) return null;
  const title = item.title || item.name;
  const year = (item.release_date || item.first_air_date || "").split("-")[0];
  let providerMap = new Map();
  try {
    const res = await fetch(
      `${BASE_URL}/${isMovie ? "movie" : "tv"}/${item.id}/watch/providers?api_key=${API_KEY}`,
    );
    const data = await res.json();
    const regions = data.results || {};
    for (const country in regions) {
      const countryData = regions[country];
      const available = [
        ...(countryData.flatrate || []),
        ...(countryData.free || []),
        ...(countryData.ads || []),
      ];
      available.forEach((p) => {
        if (!providerMap.has(p.provider_name)) {
          providerMap.set(p.provider_name, {
            name: p.provider_name,
            logo: p.logo_path,
            countries: new Set(),
          });
        }
        providerMap.get(p.provider_name).countries.add(country);
      });
    }
  } catch (e) {}
  if (providerMap.size === 0) return null;

  const cardElement = document.createElement("div");
  cardElement.className = "card";
  const sortedProviders = Array.from(providerMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  let providersHTML = sortedProviders
    .map((p) => {
      const searchLink = `https://www.google.com/search?q=Watch+${encodeURIComponent(title)}+on+${encodeURIComponent(p.name)}`;
      return `
    <div class="platform-group">
      <a href="${searchLink}" target="_blank" class="platform-link">
        <img src="https://image.tmdb.org/t/p/original${p.logo}" class="platform-logo-small">
        <span class="platform-name-small">${p.name}</span>
      </a>
      <div class="country-flags-row">${Array.from(p.countries).sort().map(getFlagIcon).join("")}</div>
    </div>
  `;
    })
    .join("");

  let compactIconsHTML = sortedProviders
    .slice(0, 6)
    .map(
      (p) => `
    <img src="https://image.tmdb.org/t/p/original${p.logo}" class="compact-logo-img">
  `,
    )
    .join("");

  cardElement.innerHTML = `
    <div class="card-bg" style="background-image: url('${imageUrl}')"></div>
    <div class="card-overlay"></div>
    <div class="card-content-default">
      <span class="card-year">${year || "N/A"}</span>
      <h3 class="card-title">${title}</h3>
      <span class="card-subtitle">Available on</span>
      <div class="compact-icons">${compactIconsHTML}</div>
    </div>
    <div class="card-content-expanded">
      <div style="margin-bottom:15px; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:10px;">
        <span class="card-year">${year || "N/A"}</span>
        <h3 class="card-title" style="font-size:1.2rem;">${title}</h3>
      </div>
      <div class="details-scroll-area">${providersHTML}</div>
    </div>
    <div class="chevron">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M7 10L12 15L17 10" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>
  `;
  return cardElement;
}
