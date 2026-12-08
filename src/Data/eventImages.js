// 100% unique verified online photography for all 28 listings (posters + every inside gallery thumbnail)
// with branded Horizon Pass onError fallback.
import {
  applyBrandedImageFallback,
  buildBrandedPlaceholder,
} from "../Services/moviePosterService";

// Verified high-resolution online movie posters & matching film backdrops/stills (all HTTP 200 image/jpeg)
const ONLINE_MOVIES = {
  cinemaBanner:
    "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=85",
  cinemaAuditorium:
    "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1600&q=85",

  // Interstellar (2014) — Official poster + 2 matching film stills
  interstellarPoster:
    "https://image.tmdb.org/t/p/w780/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
  interstellarStill1:
    "https://image.tmdb.org/t/p/w1280/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg",
  interstellarStill2:
    "https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg",

  // The Dark Knight (2008) — Official poster + 3 matching film stills
  darkKnightPoster:
    "https://image.tmdb.org/t/p/w780/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
  darkKnightStill1:
    "https://image.tmdb.org/t/p/w1280/dqK9Hag1054tghRQSqLSfrkvQnA.jpg",
  darkKnightStill2:
    "https://image.tmdb.org/t/p/w1280/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg",
  darkKnightStill3:
    "https://image.tmdb.org/t/p/w1280/oOv2oUXcAaNXakRqUPxYq5lJURz.jpg",

  // Oppenheimer (2023) — Official poster + 2 matching film stills
  oppenheimerPoster:
    "https://image.tmdb.org/t/p/w780/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
  oppenheimerStill1:
    "https://image.tmdb.org/t/p/w1280/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
  oppenheimerStill2:
    "https://image.tmdb.org/t/p/w1280/nb3xI8XI3w4pMVZ38VijbsyBqP4.jpg",

  // Dune: Part Two (2024) — Official poster + 2 matching film stills + alt poster
  duneTwoPoster:
    "https://image.tmdb.org/t/p/w780/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
  duneTwoStill1:
    "https://image.tmdb.org/t/p/w1280/uhUO7vQQKvCTfQWubOt5MAKokbL.jpg",
  duneTwoStill2:
    "https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
  duneTwoAlt:
    "https://image.tmdb.org/t/p/w780/qgAnqwaFKg0fsWVTFEo6vk82msE.jpg",

  // The Batman (2022) — Official poster + 2 matching film stills + alt poster
  theBatmanPoster:
    "https://image.tmdb.org/t/p/w780/74xTEgt7R36Fpooo50r9T25onhq.jpg",
  theBatmanStill1:
    "https://image.tmdb.org/t/p/w1280/rvtdN5XkWAfGX6xDuPL6yYS2seK.jpg",
  theBatmanStill2:
    "https://image.tmdb.org/t/p/w1280/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg",
  theBatmanAlt:
    "https://image.tmdb.org/t/p/w780/seyWFgGInaLqW7nOZvu0ZC95rtx.jpg",

  // Inception (2010) — Official poster + 2 matching film stills
  inceptionPoster:
    "https://image.tmdb.org/t/p/w780/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
  inceptionStill1:
    "https://image.tmdb.org/t/p/w1280/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg",
  inceptionStill2:
    "https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg",
};

// 66 completely unique, HTTP-200 verified high-res photos for Plays, Shows, Activities & Resorts
// (3 distinct images per listing — zero shared covers and zero shared inside gallery thumbnails)
const ONLINE_CATALOG = {
  // PLAYS (6 listings × 3 = 18 unique photos)
  "3": [
    // Hamlet - Live Theatre
    "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1514306191717-452ec28c7814?auto=format&fit=crop&w=1200&q=85",
  ],
  "4": [
    // The Lion King Musical
    "https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1518834107812-67b0b7c58434?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=1200&q=85",
  ],
  "15": [
    // Wicked – The Musical
    "https://images.unsplash.com/photo-1516307365426-bea591f05011?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1547153760-18fc86324498?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=85",
  ],
  "16": [
    // The Phantom of the Opera
    "https://images.unsplash.com/photo-1580809361436-42a7ec204889?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1508807526345-15e9b5f4eaff?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=85",
  ],
  "17": [
    // Hamilton
    "https://images.unsplash.com/photo-1507924538820-ede94a04019d?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=1200&q=85",
  ],
  "18": [
    // Death of a Salesman
    "https://images.unsplash.com/photo-1513106580091-1d82408b8cd6?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=85",
  ],

  // SHOWS & CONCERTS (6 listings × 3 = 18 unique photos)
  "7": [
    // Standup Comedy Night
    "https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1200&q=85",
  ],
  "8": [
    // Rock Concert: Coldplay Tribute
    "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=85",
  ],
  "19": [
    // Ed Sheeran – Live in Concert
    "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1200&q=85",
  ],
  "20": [
    // Kevin Hart – Standup Comedy
    "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=85",
  ],
  "21": [
    // Coldplay – Music of the Spheres Tour
    "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=85",
  ],
  "22": [
    // Magic Mike Live
    "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1504609813442-a8924e83f76e?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1566737236500-c8ac43014a67?auto=format&fit=crop&w=1200&q=85",
  ],

  // ACTIVITIES (4 listings × 3 = 12 unique photos)
  "5": [
    // Pottery Workshop
    "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1200&q=85",
  ],
  "6": [
    // City Bike Tour
    "https://images.unsplash.com/photo-1541625602330-2277a4c46182?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=1200&q=85",
  ],
  "27": [
    // Hot Air Balloon Ride
    "https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1473625247510-8ceb1760943f?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=85",
  ],
  "28": [
    // Sushi Making Workshop
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=1200&q=85",
  ],

  // RESORTS & HOTELS (6 listings × 3 = 18 unique photos)
  "9": [
    // Sunset Beach Resort – Weekend Getaway
    "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=85",
  ],
  "10": [
    // Mountain View Lodge
    "https://images.unsplash.com/photo-1518732714860-b62714ce0c59?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=85",
  ],
  "23": [
    // Lakeside Luxury Resort
    "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=85",
  ],
  "24": [
    // Royal Heritage Palace Hotel
    "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=85",
  ],
  "25": [
    // Mountain Adventure Lodge
    "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=85",
  ],
  "26": [
    // Tropical Paradise Resort
    "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=85",
  ],
};

export const EDITORIAL_ASSETS = {
  Movies: ONLINE_MOVIES.cinemaAuditorium,
  Plays: ONLINE_CATALOG["16"][0],
  Shows: ONLINE_CATALOG["21"][0],
  Activities: ONLINE_CATALOG["27"][0],
  "Resorts & Hotels": ONLINE_CATALOG["9"][0],
};

export const CATEGORY_BANNERS = {
  Movies: {
    image: ONLINE_MOVIES.cinemaBanner,
    eyebrow: "Cinema & IMAX",
    caption:
      "Curated premieres, restored classics, and large-format screenings.",
  },
  Plays: {
    image: ONLINE_CATALOG["16"][0],
    eyebrow: "Stage & Theatre",
    caption:
      "Evening matinees, Broadway musicals, and timeless live drama.",
  },
  Shows: {
    image: ONLINE_CATALOG["21"][0],
    eyebrow: "Live Music & Comedy",
    caption:
      "Standing stadium tours, intimate jazz sets, and headline standup nights.",
  },
  Activities: {
    image: ONLINE_CATALOG["27"][0],
    eyebrow: "Hands-On & Outdoors",
    caption:
      "Sunrise flights, artisan studio sessions, and guided city trails.",
  },
  Resorts: {
    image: ONLINE_CATALOG["24"][0],
    eyebrow: "Weekend Getaways",
    caption:
      "Coastal sanctuaries, alpine lodges, and restored heritage palaces.",
  },
};

const CATEGORY_GALLERY = {
  Movies: [ONLINE_MOVIES.cinemaBanner, ONLINE_MOVIES.cinemaAuditorium],
  Plays: [ONLINE_CATALOG["3"][0], ONLINE_CATALOG["4"][0], ONLINE_CATALOG["16"][0]],
  Shows: [ONLINE_CATALOG["7"][0], ONLINE_CATALOG["8"][0], ONLINE_CATALOG["21"][0]],
  Activities: [ONLINE_CATALOG["5"][0], ONLINE_CATALOG["6"][0], ONLINE_CATALOG["27"][0]],
  "Resorts & Hotels": [
    ONLINE_CATALOG["9"][0],
    ONLINE_CATALOG["10"][0],
    ONLINE_CATALOG["24"][0],
  ],
};

// 100% unique covers & 100% unique inside gallery photos for all 28 listings
const EVENT_OVERRIDES = {
  // Movies — Official online posters & movie-specific film stills
  "1": {
    main: ONLINE_MOVIES.interstellarPoster,
    gallery: [
      ONLINE_MOVIES.interstellarPoster,
      ONLINE_MOVIES.interstellarStill1,
      ONLINE_MOVIES.interstellarStill2,
    ],
  },
  "2": {
    main: ONLINE_MOVIES.darkKnightPoster,
    gallery: [
      ONLINE_MOVIES.darkKnightPoster,
      ONLINE_MOVIES.darkKnightStill1,
      ONLINE_MOVIES.darkKnightStill2,
      ONLINE_MOVIES.darkKnightStill3,
    ],
  },
  "11": {
    main: ONLINE_MOVIES.oppenheimerPoster,
    gallery: [
      ONLINE_MOVIES.oppenheimerPoster,
      ONLINE_MOVIES.oppenheimerStill1,
      ONLINE_MOVIES.oppenheimerStill2,
    ],
  },
  "12": {
    main: ONLINE_MOVIES.duneTwoPoster,
    gallery: [
      ONLINE_MOVIES.duneTwoPoster,
      ONLINE_MOVIES.duneTwoStill1,
      ONLINE_MOVIES.duneTwoStill2,
      ONLINE_MOVIES.duneTwoAlt,
    ],
  },
  "13": {
    main: ONLINE_MOVIES.theBatmanPoster,
    gallery: [
      ONLINE_MOVIES.theBatmanPoster,
      ONLINE_MOVIES.theBatmanStill1,
      ONLINE_MOVIES.theBatmanStill2,
      ONLINE_MOVIES.theBatmanAlt,
    ],
  },
  "14": {
    main: ONLINE_MOVIES.inceptionPoster,
    gallery: [
      ONLINE_MOVIES.inceptionPoster,
      ONLINE_MOVIES.inceptionStill1,
      ONLINE_MOVIES.inceptionStill2,
    ],
  },

  // Plays — 6/6 unique covers + 18/18 unique inside gallery thumbnails
  "3": { main: ONLINE_CATALOG["3"][0], gallery: ONLINE_CATALOG["3"] },
  "4": { main: ONLINE_CATALOG["4"][0], gallery: ONLINE_CATALOG["4"] },
  "15": { main: ONLINE_CATALOG["15"][0], gallery: ONLINE_CATALOG["15"] },
  "16": { main: ONLINE_CATALOG["16"][0], gallery: ONLINE_CATALOG["16"] },
  "17": { main: ONLINE_CATALOG["17"][0], gallery: ONLINE_CATALOG["17"] },
  "18": { main: ONLINE_CATALOG["18"][0], gallery: ONLINE_CATALOG["18"] },

  // Shows & Concerts — 6/6 unique covers + 18/18 unique inside gallery thumbnails
  "7": { main: ONLINE_CATALOG["7"][0], gallery: ONLINE_CATALOG["7"] },
  "8": { main: ONLINE_CATALOG["8"][0], gallery: ONLINE_CATALOG["8"] },
  "19": { main: ONLINE_CATALOG["19"][0], gallery: ONLINE_CATALOG["19"] },
  "20": { main: ONLINE_CATALOG["20"][0], gallery: ONLINE_CATALOG["20"] },
  "21": { main: ONLINE_CATALOG["21"][0], gallery: ONLINE_CATALOG["21"] },
  "22": { main: ONLINE_CATALOG["22"][0], gallery: ONLINE_CATALOG["22"] },

  // Activities — 4/4 unique covers + 12/12 unique inside gallery thumbnails
  "5": { main: ONLINE_CATALOG["5"][0], gallery: ONLINE_CATALOG["5"] },
  "6": { main: ONLINE_CATALOG["6"][0], gallery: ONLINE_CATALOG["6"] },
  "27": { main: ONLINE_CATALOG["27"][0], gallery: ONLINE_CATALOG["27"] },
  "28": { main: ONLINE_CATALOG["28"][0], gallery: ONLINE_CATALOG["28"] },

  // Resorts & Hotels — 6/6 unique covers + 18/18 unique inside gallery thumbnails
  "9": { main: ONLINE_CATALOG["9"][0], gallery: ONLINE_CATALOG["9"] },
  "10": { main: ONLINE_CATALOG["10"][0], gallery: ONLINE_CATALOG["10"] },
  "23": { main: ONLINE_CATALOG["23"][0], gallery: ONLINE_CATALOG["23"] },
  "24": { main: ONLINE_CATALOG["24"][0], gallery: ONLINE_CATALOG["24"] },
  "25": { main: ONLINE_CATALOG["25"][0], gallery: ONLINE_CATALOG["25"] },
  "26": { main: ONLINE_CATALOG["26"][0], gallery: ONLINE_CATALOG["26"] },
};

// Verified official studio HD YouTube trailer IDs for built-in Movies
const MOVIE_TRAILERS = {
  "1": {
    videoId: "zSWdZVtXT7E",
    label: "Interstellar — Official Trailer",
    studio: "Warner Bros. Pictures",
  },
  "2": {
    videoId: "EXeTwQWrcwY",
    label: "The Dark Knight — Official Trailer",
    studio: "Warner Bros. Pictures",
  },
  "11": {
    videoId: "uYPbbksJxIg",
    label: "Oppenheimer — Official Trailer",
    studio: "Universal Pictures",
  },
  "12": {
    videoId: "Way9Dexny3w",
    label: "Dune: Part Two — Official Trailer",
    studio: "Warner Bros. Pictures",
  },
  "13": {
    videoId: "mqqft2x_Aa4",
    label: "The Batman — Official Main Trailer",
    studio: "Warner Bros. Pictures",
  },
  "14": {
    videoId: "YoHD9XEInc0",
    label: "Inception — Official Trailer",
    studio: "Warner Bros. Pictures",
  },
};

const BACKEND_EVENT_TITLE_MAPPINGS = {
  Movies: [
    ["interstellar", "1"],
    ["dark knight", "2"],
    ["oppenheimer", "11"],
    ["dune", "12"],
    ["batman", "13"],
    ["inception", "14"],
  ],
  Plays: [
    ["hamlet", "3"],
    ["lion king", "4"],
    ["wicked", "15"],
    ["phantom of the opera", "16"],
    ["hamilton", "17"],
    ["death of a salesman", "18"],
  ],
  Shows: [
    ["standup comedy night", "7"],
    ["coldplay tribute", "8"],
    ["ed sheeran", "19"],
    ["kevin hart", "20"],
    ["music of the spheres", "21"],
    ["magic mike", "22"],
  ],
  Activities: [
    ["pottery workshop", "5"],
    ["city bike tour", "6"],
    ["hot air balloon", "27"],
    ["sushi making", "28"],
  ],
  "Resorts & Hotels": [
    ["sunset beach resort", "9"],
    ["mountain view lodge", "10"],
    ["lakeside luxury resort", "23"],
    ["royal heritage", "24"],
    ["mountain adventure lodge", "25"],
    ["tropical paradise", "26"],
  ],
};

function getBuiltInEventId(event) {
  if (!event) return null;
  const title = String(event.title || "").toLowerCase();
  const titleMappings = BACKEND_EVENT_TITLE_MAPPINGS[event.category] || [];
  return titleMappings.find(([keyword]) => title.includes(keyword))?.[1] || null;
}

function getBuiltInMovieId(event) {
  if (!event || event.category !== "Movies") return null;
  return getBuiltInEventId(event);
}

function extractYouTubeId(url = "") {
  if (typeof url !== "string" || !url.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    if (
      parsed.hostname === "youtu.be" &&
      /^[A-Za-z0-9_-]{11}$/.test(parsed.pathname.slice(1))
    ) {
      return parsed.pathname.slice(1);
    }
    if (
      /(^|\.)youtube\.com$|(^|\.)youtube-nocookie\.com$/.test(parsed.hostname)
    ) {
      const v = parsed.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const embedIdx = parts.indexOf("embed");
      if (
        embedIdx !== -1 &&
        parts[embedIdx + 1] &&
        /^[A-Za-z0-9_-]{11}$/.test(parts[embedIdx + 1])
      ) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getMovieTrailer(event) {
  if (!event || event.category !== "Movies") return null;
  const customId = extractYouTubeId(event.trailerUrl);
  if (customId) {
    return {
      videoId: customId,
      label: `${event.title} — Official Trailer`,
      studio: "Official HD Preview",
      embedUrl: `https://www.youtube-nocookie.com/embed/${customId}?rel=0&modestbranding=1`,
      autoplayUrl: `https://www.youtube-nocookie.com/embed/${customId}?autoplay=1&rel=0&modestbranding=1`,
    };
  }
  const builtInId = event.backendManaged
    ? getBuiltInMovieId(event)
    : event.id;
  const builtIn = builtInId ? MOVIE_TRAILERS[builtInId] : null;
  if (!builtIn) return null;
  return {
    ...builtIn,
    embedUrl: `https://www.youtube-nocookie.com/embed/${builtIn.videoId}?rel=0&modestbranding=1`,
    autoplayUrl: `https://www.youtube-nocookie.com/embed/${builtIn.videoId}?autoplay=1&rel=0&modestbranding=1`,
  };
}

export function hasBuiltInMovieMedia(eventId) {
  return Boolean(EVENT_OVERRIDES[eventId]);
}

export function hasBuiltInMovieMediaForEvent(event) {
  const builtInId = event?.backendManaged
    ? getBuiltInMovieId(event)
    : event?.id;
  return Boolean(builtInId && EVENT_OVERRIDES[builtInId]);
}

export function getEventImages(event, dynamicMovieMedia = null) {
  const fallbackId = event?.backendManaged
    ? getBuiltInEventId(event)
    : event?.id;
  const override = fallbackId ? EVENT_OVERRIDES[fallbackId] : null;
  const baseGallery =
    override?.gallery ||
    CATEGORY_GALLERY[event?.category] ||
    CATEGORY_GALLERY.Movies;

  const isUploadedDataCover =
    typeof event?.imageUrl === "string" &&
    event.imageUrl.startsWith("data:image/") &&
    !event.imageUrl.startsWith("data:image/svg");

  const hasCustomImage =
    isUploadedDataCover ||
    (Boolean(event?.customCover) &&
      typeof event?.imageUrl === "string" &&
      event.imageUrl.trim().length > 0);

  // For custom/admin-added Movies without a built-in override, use live fetched API poster & stills
  if (
    !hasCustomImage &&
    !override &&
    event?.category === "Movies" &&
    dynamicMovieMedia?.found &&
    dynamicMovieMedia.posterUrl
  ) {
    const dynamicGallery =
      dynamicMovieMedia.gallery?.length > 0
        ? dynamicMovieMedia.gallery
        : [dynamicMovieMedia.posterUrl];
    return {
      main: dynamicMovieMedia.posterUrl,
      gallery: dynamicGallery.slice(0, 4),
    };
  }

  // For built-in Movies, also append any extra live-fetched official poster/still if unique
  if (!hasCustomImage && override && event?.category === "Movies") {
    const mergedGallery = [...override.gallery];
    if (dynamicMovieMedia?.gallery?.length) {
      for (const url of dynamicMovieMedia.gallery) {
        if (url && !mergedGallery.includes(url) && mergedGallery.length < 4) {
          mergedGallery.push(url);
        }
      }
    }
    return {
      main: override.main,
      gallery: mergedGallery,
    };
  }

  const hasExternalUrl =
    !override &&
    typeof event?.imageUrl === "string" &&
    (event.imageUrl.startsWith("http://") ||
      event.imageUrl.startsWith("https://"));

  const main =
    hasCustomImage || hasExternalUrl
      ? event.imageUrl
      : override?.main ||
        baseGallery[0] ||
        buildBrandedPlaceholder(event?.title, event?.category);

  const gallery =
    hasCustomImage || hasExternalUrl
      ? [
          event.imageUrl,
          ...baseGallery.filter((img) => img !== event.imageUrl),
        ].slice(0, 4)
      : baseGallery;

  return { main, gallery };
}

/**
 * Branded Horizon Pass onError fallback handler so broken images always render
 * a crisp branded poster placeholder instead of a missing image icon.
 */
export function handleImageError(e, label = "Horizon Pass", category = "Movies") {
  applyBrandedImageFallback(e, label, category);
}