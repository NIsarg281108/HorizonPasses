import { useEffect, useState } from "react";

const SESSION_CACHE_KEY = "hp_movie_poster_cache_v2";
const memoryCache = new Map();
const inflightRequests = new Map();

const BRAND_PALETTES = {
  Movies: { bg1: "#141A2E", bg2: "#242F52", accent: "#E85D3F", tag: "HORIZON CINEMA" },
  Plays: { bg1: "#1F1630", bg2: "#35244F", accent: "#D97736", tag: "HORIZON STAGE" },
  Shows: { bg1: "#172033", bg2: "#2B3954", accent: "#EA580C", tag: "HORIZON LIVE" },
  Activities: { bg1: "#132A23", bg2: "#1F4438", accent: "#D97706", tag: "HORIZON EXPERIENCES" },
  "Resorts & Hotels": { bg1: "#142638", bg2: "#223D57", accent: "#C97D45", tag: "HORIZON STAYS" },
};

function escapeSvgText(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapTitleLines(title, maxChars = 18, maxLines = 3) {
  const words = String(title || "Horizon Pass").trim().split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word.slice(0, maxChars);
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length > 0 ? lines : ["Horizon Pass"];
}

/**
 * Generates a crisp, self-contained Horizon Pass branded SVG poster placeholder.
 * Used as the universal onError fallback so no movie/event frame ever breaks.
 */
export function buildBrandedPlaceholder(title = "Horizon Pass", category = "Movies") {
  const palette = BRAND_PALETTES[category] || BRAND_PALETTES.Movies;
  const lines = wrapTitleLines(title, 18, 3);
  const lineStartY = lines.length === 1 ? 395 : lines.length === 2 ? 375 : 355;

  const titleMarkup = lines
    .map(
      (line, idx) =>
        `<text x="300" y="${lineStartY + idx * 44}" text-anchor="middle" fill="#F8F5F0" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="600" letter-spacing="-0.4">${escapeSvgText(line)}</text>`,
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800" role="img" aria-label="${escapeSvgText(title)}">
  <defs>
    <linearGradient id="hpBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg1}"/>
      <stop offset="100%" stop-color="${palette.bg2}"/>
    </linearGradient>
    <radialGradient id="hpGlow" cx="50%" cy="28%" r="55%">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="800" fill="url(#hpBg)"/>
  <rect width="600" height="800" fill="url(#hpGlow)"/>
  <rect x="28" y="28" width="544" height="744" rx="22" fill="none" stroke="rgba(248,245,240,0.16)" stroke-width="1.5"/>
  <rect x="240" y="130" width="120" height="4" rx="2" fill="${palette.accent}"/>
  <g transform="translate(262,175)" fill="none" stroke="${palette.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="14" width="68" height="48" rx="8"/>
    <line x1="20" y1="14" x2="20" y2="62"/>
    <line x1="56" y1="14" x2="56" y2="62"/>
    <polygon points="34,30 48,38 34,46" fill="${palette.accent}" stroke="none"/>
  </g>
  <text x="300" y="295" text-anchor="middle" fill="${palette.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="700" letter-spacing="3.2">${escapeSvgText(palette.tag)}</text>
  ${titleMarkup}
  <line x1="210" y1="530" x2="390" y2="530" stroke="rgba(248,245,240,0.22)" stroke-width="1"/>
  <text x="300" y="575" text-anchor="middle" fill="rgba(248,245,240,0.72)" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" letter-spacing="2.2">HORIZON PASS</text>
  <text x="300" y="602" text-anchor="middle" fill="rgba(248,245,240,0.46)" font-family="system-ui, -apple-system, sans-serif" font-size="12">Official Artwork Unavailable</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Resilient onError handler for any <img> tag — switches immediately to the
 * branded Horizon Pass placeholder and prevents infinite error loops.
 */
export function applyBrandedImageFallback(
  e,
  title = "Horizon Pass",
  category = "Movies",
) {
  const img = e?.currentTarget;
  if (!img || img.dataset.hpFallbackApplied === "1") return;
  img.dataset.hpFallbackApplied = "1";
  img.src = buildBrandedPlaceholder(title, category);
}

function loadSessionCache() {
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveSessionCache(key, value) {
  try {
    const current = loadSessionCache();
    current[key] = value;
    sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeMovieTitle(rawTitle = "") {
  return String(rawTitle)
    .replace(
      /\b(imax|re-?release|experience|3d|4k|dolby|atmos|live|screening|premiere|special edition)\b/gi,
      " ",
    )
    .replace(/[()[\]–—-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Dynamically fetches high-resolution movie poster & film stills from the
 * TMDB search through the Horizon Pass backend, with caching and deduplication.
 */
export async function fetchMoviePosterByTitle(title) {
  const cleaned = normalizeMovieTitle(title) || String(title || "").trim();
  if (!cleaned) {
    return { found: false, posterUrl: null, gallery: [] };
  }

  const cacheKey = cleaned.toLowerCase();
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey);
  }

  const sessionCached = loadSessionCache()[cacheKey];
  if (sessionCached && typeof sessionCached === "object") {
    memoryCache.set(cacheKey, sessionCached);
    return sessionCached;
  }

  if (inflightRequests.has(cacheKey)) {
    return inflightRequests.get(cacheKey);
  }

  const req = fetch(`/api/tmdb/search?q=${encodeURIComponent(cleaned)}`, {
    headers: { Accept: "application/json" },
  })
    .then(async (res) => {
      if (!res.ok) return { found: false, posterUrl: null, gallery: [] };
      const data = await res.json();
      const results = Array.isArray(data?.results) ? data.results : [];
      const match = results.find(
        (movie) => movie?.poster_path || movie?.backdrop_path,
      );
      const posterUrl = match?.poster_path
        ? `https://image.tmdb.org/t/p/w780${match.poster_path}`
        : match?.backdrop_path
          ? `https://image.tmdb.org/t/p/w1280${match.backdrop_path}`
          : null;
      const gallery = results
        .flatMap((movie) => [movie?.backdrop_path, movie?.poster_path])
        .filter(Boolean)
        .map((path) => `https://image.tmdb.org/t/p/w1280${path}`);
      const normalized = {
        found: Boolean(posterUrl),
        source: posterUrl ? "tmdb" : "none",
        matchedTitle: match?.title || cleaned,
        year: match?.release_date?.slice(0, 4) || null,
        posterUrl,
        gallery: [...new Set([posterUrl, ...gallery].filter(Boolean))].slice(0, 4),
      };
      memoryCache.set(cacheKey, normalized);
      saveSessionCache(cacheKey, normalized);
      return normalized;
    })
    .catch(() => ({ found: false, posterUrl: null, gallery: [] }))
    .finally(() => {
      inflightRequests.delete(cacheKey);
    });

  inflightRequests.set(cacheKey, req);
  return req;
}

/**
 * React hook that dynamically fetches high-resolution movie poster & gallery stills
 * for any Movie event (including newly added Admin movie titles) via TMDB search.
 */
export function useDynamicMoviePoster(event, { enabled = true } = {}) {
  const isMovie = event?.category === "Movies";
  const hasStudioDataUrl =
    typeof event?.imageUrl === "string" &&
    event.imageUrl.startsWith("data:image/") &&
    !event.imageUrl.startsWith("data:image/svg");

  const title = event?.title || "";
  const shouldFetch = Boolean(enabled && isMovie && title && !hasStudioDataUrl);
  const cacheKey = normalizeMovieTitle(title).toLowerCase();

  const [fetched, setFetched] = useState(() =>
    shouldFetch && memoryCache.has(cacheKey)
      ? { key: cacheKey, data: memoryCache.get(cacheKey) }
      : { key: "", data: null },
  );

  useEffect(() => {
    if (!shouldFetch) return;
    let cancelled = false;

    fetchMoviePosterByTitle(title).then((data) => {
      if (!cancelled) {
        setFetched({ key: cacheKey, data });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [shouldFetch, title, cacheKey]);

  const activeData = fetched.key === cacheKey ? fetched.data : null;
  return {
    posterUrl: activeData?.posterUrl || null,
    gallery: activeData?.gallery || [],
    found: Boolean(activeData?.found),
    source: activeData?.source || null,
  };
}
