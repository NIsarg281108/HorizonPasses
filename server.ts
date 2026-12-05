import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const ALLOWED_ASPECT_RATIOS = new Set(["3:4", "16:9", "4:3", "1:1", "9:16"]);
const ALLOWED_IMAGE_SIZES = new Set(["1K", "2K"]);
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_PROMPT_LENGTH = 1200;
const MAX_REVIEW_LENGTH = 4000;
const MAX_BASE64_CHARS = 11_000_000; // ~8 MB decoded

function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

function createDecisionsClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function createImageClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const e = err as {
    status?: number;
    code?: number;
    message?: string;
    error?: { code?: number; message?: string; status?: string };
  };
  const rawMessage =
    e?.error?.message || e?.message || "Upstream AI request failed.";
  const statusCode =
    Number(e?.status || e?.code || e?.error?.code) || 500;

  if (
    statusCode === 403 ||
    /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage)
  ) {
    return {
      status: statusCode === 403 ? 403 : 400,
      message:
        "Gemini API key is invalid or lacks permission. Please verify your key in Settings > Secrets.",
    };
  }
  if (statusCode === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        "API quota exceeded or this model requires a billing-enabled key. Check Settings > Secrets to select a paid API key.",
    };
  }
  if (statusCode === 400 || /safety|prohibited_content|blocklist|content_blocked/i.test(rawMessage)) {
    return {
      status: 400,
      message: rawMessage,
    };
  }
  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: rawMessage,
  };
}

const HELPFULNESS_CRITERIA = [
  "Low value: generic, vague, or unhelpful remark with no concrete details.",
  "Basic: shares an opinion but offers limited context for other attendees.",
  "Helpful: provides clear specifics on venue, seating, atmosphere, or value.",
  "Standout editorial review: vivid, balanced, detailed guidance worth featuring.",
];

const SENTIMENT_CRITERIA = [
  "Strongly negative experience with major complaints.",
  "Mostly negative experience with notable disappointment.",
  "Mixed or neutral experience with both pros and cons.",
  "Positive experience with high satisfaction.",
  "Enthusiastic endorsement recommending the event wholeheartedly.",
];

async function startServer() {
  const app = express();
  app.disable("x-powered-by");

  // Default tight JSON body limit; larger limit scoped strictly to image-edit route
  app.use("/api/decisions", express.json({ limit: "256kb" }));
  app.use("/api/images", express.json({ limit: "12mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(getApiKey()),
      hasTmdbKey: Boolean(process.env.TMDB_API_KEY?.trim()),
    });
  });

  // ---------------------------------------------------------------------------
  // 0. Dynamic Movie Poster & Stills API — GET /api/movies/poster?title=...
  //    Uses TMDB API if TMDB_API_KEY is configured, otherwise public film catalog API
  // ---------------------------------------------------------------------------
  type MoviePosterPayload = {
    found: boolean;
    source: "tmdb" | "imdb-public" | "none";
    query: string;
    matchedTitle: string | null;
    year: number | null;
    posterUrl: string | null;
    gallery: string[];
  };

  const moviePosterCache = new Map<
    string,
    { expiresAt: number; payload: MoviePosterPayload }
  >();
  const MOVIE_CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
  const ALLOWED_POSTER_HOSTS = new Set([
    "image.tmdb.org",
    "m.media-amazon.com",
    "ia.media-imdb.com",
  ]);

  function sanitizeFilmQuery(rawTitle: string): string {
    return rawTitle
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(
        /\b(imax|re-?release|experience|3d|4k|dolby|atmos|live|screening|premiere|special edition)\b/gi,
        " ",
      )
      .replace(/[()[\]–—-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 100);
  }

  function isAllowedPosterUrl(candidate: unknown): candidate is string {
    if (typeof candidate !== "string" || candidate.length > 500) return false;
    try {
      const parsed = new URL(candidate);
      return (
        parsed.protocol === "https:" &&
        ALLOWED_POSTER_HOSTS.has(parsed.hostname)
      );
    } catch {
      return false;
    }
  }

  function optimizeImdbPosterUrl(rawUrl: string): string {
    // Request crisp 780px-wide JPEG from Amazon media CDN while keeping original path intact
    return rawUrl.replace(/\._V1_.*\.(jpg|jpeg|png)$/i, "._V1_UX780_.jpg");
  }

  async function fetchFromTmdb(
    query: string,
    tmdbKey: string,
  ): Promise<MoviePosterPayload | null> {
    const searchUrl = new URL("https://api.themoviedb.org/3/search/movie");
    searchUrl.searchParams.set("api_key", tmdbKey);
    searchUrl.searchParams.set("query", query);
    searchUrl.searchParams.set("include_adult", "false");
    searchUrl.searchParams.set("language", "en-US");

    const searchResp = await fetch(searchUrl, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json", "User-Agent": "HorizonPass/1.0" },
    });
    if (!searchResp.ok) return null;

    const searchData = (await searchResp.json()) as {
      results?: Array<{
        id: number;
        title?: string;
        release_date?: string;
        poster_path?: string | null;
        backdrop_path?: string | null;
      }>;
    };
    const match = (searchData.results || []).find((m) => m.poster_path);
    if (!match || !match.poster_path) return null;

    const posterUrl = `https://image.tmdb.org/t/p/w780${match.poster_path}`;
    const gallery: string[] = [];
    if (isAllowedPosterUrl(posterUrl)) gallery.push(posterUrl);
    if (match.backdrop_path) {
      const bd = `https://image.tmdb.org/t/p/w1280${match.backdrop_path}`;
      if (isAllowedPosterUrl(bd) && !gallery.includes(bd)) gallery.push(bd);
    }

    // Fetch additional movie backdrops/stills when available
    try {
      const imgUrl = new URL(
        `https://api.themoviedb.org/3/movie/${encodeURIComponent(String(match.id))}/images`,
      );
      imgUrl.searchParams.set("api_key", tmdbKey);
      const imgResp = await fetch(imgUrl, {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: "application/json", "User-Agent": "HorizonPass/1.0" },
      });
      if (imgResp.ok) {
        const imgData = (await imgResp.json()) as {
          backdrops?: Array<{ file_path?: string }>;
        };
        for (const item of (imgData.backdrops || []).slice(0, 4)) {
          if (item.file_path && gallery.length < 4) {
            const url = `https://image.tmdb.org/t/p/w1280${item.file_path}`;
            if (isAllowedPosterUrl(url) && !gallery.includes(url)) {
              gallery.push(url);
            }
          }
        }
      }
    } catch {
      // Optional stills lookup failure is non-fatal
    }

    return {
      found: gallery.length > 0,
      source: "tmdb",
      query,
      matchedTitle: match.title || query,
      year: match.release_date
        ? Number(match.release_date.slice(0, 4)) || null
        : null,
      posterUrl: gallery[0] || null,
      gallery,
    };
  }

  async function fetchFromPublicFilmApi(
    query: string,
  ): Promise<MoviePosterPayload | null> {
    const slug = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .trim()
      .replace(/\s+/g, "_");
    if (!slug) return null;

    const firstChar = slug.charAt(0);
    if (!/^[a-z0-9]$/.test(firstChar)) return null;

    const apiUrl = `https://v3.sg.media-imdb.com/suggestion/${firstChar}/${encodeURIComponent(slug)}.json`;
    const resp = await fetch(apiUrl, {
      signal: AbortSignal.timeout(5000),
      headers: {
        Accept: "application/json",
        "User-Agent": "HorizonPass/1.0",
      },
    });
    if (!resp.ok) return null;

    const data = (await resp.json()) as {
      d?: Array<{
        l?: string;
        qid?: string;
        y?: number;
        i?: { imageUrl?: string };
      }>;
    };
    const items = (data.d || []).filter(
      (entry) => entry?.i?.imageUrl && isAllowedPosterUrl(entry.i.imageUrl),
    );
    if (items.length === 0) return null;

    // Prefer exact feature film matches over TV/shorts
    const movieMatches = items.filter(
      (entry) => entry.qid === "movie" || !entry.qid,
    );
    const ranked = movieMatches.length > 0 ? movieMatches : items;
    const best = ranked[0];
    const posterUrl = optimizeImdbPosterUrl(best.i!.imageUrl!);

    if (!isAllowedPosterUrl(posterUrl)) return null;

    return {
      found: true,
      source: "imdb-public",
      query,
      matchedTitle: best.l || query,
      year: typeof best.y === "number" ? best.y : null,
      posterUrl,
      gallery: [posterUrl],
    };
  }

  app.get("/api/movies/poster", async (req, res) => {
    const rawTitle =
      typeof req.query.title === "string" ? req.query.title.trim() : "";

    if (!rawTitle || rawTitle.length > 140) {
      res.status(400).json({
        error: "Please provide a valid movie title (1–140 characters).",
      });
      return;
    }

    const query = sanitizeFilmQuery(rawTitle) || rawTitle.slice(0, 100);
    const cacheKey = query.toLowerCase();
    const cached = moviePosterCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    try {
      const tmdbKey = process.env.TMDB_API_KEY?.trim();
      let payload: MoviePosterPayload | null = null;

      if (tmdbKey) {
        payload = await fetchFromTmdb(query, tmdbKey);
      }
      if (!payload || !payload.found) {
        payload = await fetchFromPublicFilmApi(query);
      }

      const finalPayload: MoviePosterPayload = payload || {
        found: false,
        source: "none",
        query,
        matchedTitle: null,
        year: null,
        posterUrl: null,
        gallery: [],
      };

      // Keep server memory cache bounded
      if (moviePosterCache.size >= 250) {
        const oldestKey = moviePosterCache.keys().next().value;
        if (oldestKey) moviePosterCache.delete(oldestKey);
      }
      moviePosterCache.set(cacheKey, {
        expiresAt: Date.now() + MOVIE_CACHE_TTL_MS,
        payload: finalPayload,
      });

      res.json(finalPayload);
    } catch {
      res.json({
        found: false,
        source: "none",
        query,
        matchedTitle: null,
        year: null,
        posterUrl: null,
        gallery: [],
      } satisfies MoviePosterPayload);
    }
  });

  // ---------------------------------------------------------------------------
  // 1. Gemini Decision 1 — Admin Review Moderation & Quality Scoring
  //    Uses ai.decisions.create with v1beta client and bare model "gemini-decision-1"
  // ---------------------------------------------------------------------------
  app.post("/api/decisions/moderate-review", async (req, res) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to run review scoring.",
      });
      return;
    }

    const body = req.body ?? {};
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    const eventTitle =
      typeof body.eventTitle === "string" ? body.eventTitle.trim().slice(0, 160) : "Unknown Event";
    const eventCategory =
      typeof body.eventCategory === "string" ? body.eventCategory.trim().slice(0, 80) : "General";
    const ratingNum = Number(body.rating);
    const rating =
      Number.isFinite(ratingNum) && ratingNum >= 1 && ratingNum <= 5
        ? Math.round(ratingNum)
        : null;

    if (!comment || comment.length < 2) {
      res.status(400).json({ error: "Review comment must be at least 2 characters." });
      return;
    }
    if (comment.length > MAX_REVIEW_LENGTH) {
      res.status(400).json({
        error: `Review comment exceeds the ${MAX_REVIEW_LENGTH}-character limit.`,
      });
      return;
    }

    try {
      const decisionsAi = createDecisionsClient(apiKey);
      const payload = {
        event_title: eventTitle,
        event_category: eventCategory,
        star_rating: rating,
        review_text: comment,
      };

      const result = await decisionsAi.decisions.create({
        model: "gemini-decision-1",
        input: [{ type: "text", text: JSON.stringify(payload) }],
        questions: {
          is_policy_violation: {
            type: "noul",
            instructions:
              "Does `review_text` violate community guidelines (spam, promotional links, profanity, hate speech, harassment, or gibberish unrelated to the event)?",
            criteria: {
              true_description:
                "Contains spam, abusive language, personal attacks, scam links, or off-topic gibberish.",
              false_description:
                "Genuine attendee opinion or constructive critique about the event, venue, pricing, or service.",
            },
          },
          is_actionable_feedback: {
            type: "noul",
            instructions:
              "Does `review_text` contain specific, concrete details about the event, venue, seats, sound, hospitality, or timing that help future guests or organizers?",
            criteria: {
              true_description:
                "Mentions concrete observations (seating, sound, staff, cleanliness, pacing, rooms, or value).",
              false_description:
                "Purely generic praise/complaint or spam with no specific details.",
            },
          },
          moderation_action: {
            type: "choice",
            instructions:
              "Which moderation action should an admin take for this review given `review_text` and `star_rating`?",
            criteria: {
              approve_featured:
                "Safe, articulate, detailed review that genuinely helps shoppers and deserves to be featured.",
              hold_for_review:
                "Borderline, ambiguous, rating-vs-text mismatch, or needs human moderator inspection.",
              publish_standard:
                "Safe, genuine review suitable for normal publication without featuring.",
              reject_spam:
                "Spam, promotional link, abusive/offensive language, or completely off-topic noise.",
            },
          },
          primary_topic: {
            type: "choice",
            instructions:
              "What is the primary topic discussed in `review_text`?",
            criteria: {
              booking_service:
                "Ticketing, check-in, staff hospitality, or customer support.",
              other: "General impression, spam, or uncategorized remarks.",
              performance_quality:
                "The movie, show, play, concert, workshop, or activity quality itself.",
              pricing_value:
                "Ticket price, room rate, discounts, or overall value for money.",
              venue_experience:
                "Seating, sound, screen quality, resort rooms, cleanliness, or ambiance.",
            },
          },
          helpfulness_score: {
            type: "score",
            instructions:
              "Rate how helpful and informative `review_text` is for other Horizon Pass guests deciding whether to book.",
            criteria: HELPFULNESS_CRITERIA,
          },
          sentiment_score: {
            type: "score",
            instructions:
              "Rate the overall guest sentiment expressed in `review_text`.",
            criteria: SENTIMENT_CRITERIA,
          },
        },
      });

      const answers = result.answers;
      if (!answers) {
        res.status(400).json({
          error:
            "Review could not be scored by the Decisions API (content may have triggered safety filtering).",
          promptFeedback: result.prompt_feedback ?? null,
        });
        return;
      }

      const policyAns = answers.is_policy_violation;
      const actionableAns = answers.is_actionable_feedback;
      const actionAns = answers.moderation_action;
      const topicAns = answers.primary_topic;
      const helpfulAns = answers.helpfulness_score;
      const sentimentAns = answers.sentiment_score;

      const helpfulNormalized =
        helpfulAns?.type === "score"
          ? helpfulAns.score / (HELPFULNESS_CRITERIA.length - 1)
          : null;
      const sentimentNormalized =
        sentimentAns?.type === "score"
          ? sentimentAns.score / (SENTIMENT_CRITERIA.length - 1)
          : null;

      res.json({
        model: "gemini-decision-1",
        scoredAt: new Date().toISOString(),
        policyViolation:
          policyAns?.type === "noul"
            ? {
                probability: policyAns.noul,
                confidence: policyAns.confidence,
                flagged: policyAns.noul >= 0.5,
              }
            : null,
        actionableFeedback:
          actionableAns?.type === "noul"
            ? {
                probability: actionableAns.noul,
                confidence: actionableAns.confidence,
                isActionable: actionableAns.noul >= 0.55,
              }
            : null,
        recommendedAction:
          actionAns?.type === "choice"
            ? {
                choice: actionAns.choice,
                confidence: actionAns.confidence,
                probabilities: actionAns.probabilities,
              }
            : null,
        primaryTopic:
          topicAns?.type === "choice"
            ? {
                choice: topicAns.choice,
                confidence: topicAns.confidence,
                probabilities: topicAns.probabilities,
              }
            : null,
        helpfulness:
          helpfulAns?.type === "score"
            ? {
                score: helpfulAns.score,
                maxScore: HELPFULNESS_CRITERIA.length - 1,
                normalized: helpfulNormalized,
                confidence: helpfulAns.confidence,
                legend: helpfulAns.legend,
              }
            : null,
        sentiment:
          sentimentAns?.type === "score"
            ? {
                score: sentimentAns.score,
                maxScore: SENTIMENT_CRITERIA.length - 1,
                normalized: sentimentNormalized,
                confidence: sentimentAns.confidence,
                legend: sentimentAns.legend,
              }
            : null,
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // 2. Gemini Image Generation — Create New Artwork
  //    Uses gemini-3.1-flash-lite-image for 1K standard and gemini-nano-banana-2.1 for 2K high detail
  // ---------------------------------------------------------------------------
  const ALLOWED_EDIT_SOURCE_HOSTS = new Set([
    "image.tmdb.org",
    "images.unsplash.com",
    "m.media-amazon.com",
    "ia.media-imdb.com",
    "upload.wikimedia.org",
    "thumb.wikimedia.org",
  ]);

  async function fetchRemoteImageAsBase64(
    sourceUrl: string,
  ): Promise<{ mimeType: string; imageBase64: string }> {
    let parsed: URL;
    try {
      parsed = new URL(sourceUrl);
    } catch {
      throw Object.assign(new Error("Invalid source image URL."), { status: 400 });
    }
    if (
      parsed.protocol !== "https:" ||
      !ALLOWED_EDIT_SOURCE_HOSTS.has(parsed.hostname)
    ) {
      throw Object.assign(
        new Error("Source image host is not supported. Please upload the image directly."),
        { status: 400 },
      );
    }

    const resp = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "HorizonPass/1.0" },
    });
    if (!resp.ok) {
      throw Object.assign(
        new Error(`Could not load source image (HTTP ${resp.status}).`),
        { status: 400 },
      );
    }

    const rawCt = (resp.headers.get("content-type") || "image/jpeg")
      .split(";")[0]
      .trim()
      .toLowerCase();
    const mimeType = ALLOWED_MIME_TYPES.has(rawCt) ? rawCt : "image/jpeg";
    const buf = Buffer.from(await resp.arrayBuffer());
    if (buf.length === 0 || buf.length > 8 * 1024 * 1024) {
      throw Object.assign(
        new Error("Source image is empty or exceeds the 8 MB limit."),
        { status: 400 },
      );
    }
    return { mimeType, imageBase64: buf.toString("base64") };
  }

  async function runGeminiImageTask(params: {
    apiKey: string;
    parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }>;
    aspectRatio: string;
    imageSize: string;
  }) {
    const imageAi = createImageClient(params.apiKey);
    const primaryModel =
      params.imageSize === "2K"
        ? "gemini-nano-banana-2.1"
        : "gemini-3.1-flash-lite-image";
    const fallbackModel =
      primaryModel === "gemini-3.1-flash-lite-image"
        ? "gemini-nano-banana-2.1"
        : "gemini-3.1-flash-lite-image";

    const callModel = async (model: string) => {
      const imageConfig =
        model === "gemini-nano-banana-2.1"
          ? { aspectRatio: params.aspectRatio, imageSize: params.imageSize }
          : { aspectRatio: params.aspectRatio };

      return imageAi.models.generateContent({
        model,
        contents: { parts: params.parts },
        config: { imageConfig },
      });
    };

    let usedModel = primaryModel;
    let response;
    try {
      response = await callModel(primaryModel);
    } catch (primaryErr) {
      const parsed = extractGeminiError(primaryErr);
      // Only fall back to the companion image model on 404 / model-unavailable errors
      if (parsed.status === 404 || /NOT_FOUND|not supported/i.test(parsed.message)) {
        usedModel = fallbackModel;
        response = await callModel(fallbackModel);
      } else {
        throw primaryErr;
      }
    }

    const outParts = response.candidates?.[0]?.content?.parts ?? [];
    let imageDataUrl: string | null = null;
    let outMime = "image/png";
    let note = "";

    for (const part of outParts) {
      if (part.inlineData?.data && !imageDataUrl) {
        outMime = part.inlineData.mimeType ?? "image/png";
        imageDataUrl = `data:${outMime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        note += (note ? "\n" : "") + part.text;
      }
    }

    return { usedModel, imageDataUrl, outMime, note };
  }

  app.post("/api/images/generate", async (req, res) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured yet. Please select a billing-enabled Gemini API key in Settings > Secrets to generate images.",
      });
      return;
    }

    const body = req.body ?? {};
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const aspectRatio =
      typeof body.aspectRatio === "string" && ALLOWED_ASPECT_RATIOS.has(body.aspectRatio)
        ? body.aspectRatio
        : "3:4";
    const imageSize =
      typeof body.imageSize === "string" && ALLOWED_IMAGE_SIZES.has(body.imageSize)
        ? body.imageSize
        : "1K";

    if (prompt.length < 3 || prompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({
        error: `Please provide an image prompt between 3 and ${MAX_PROMPT_LENGTH} characters.`,
      });
      return;
    }

    try {
      const { usedModel, imageDataUrl, outMime, note } = await runGeminiImageTask({
        apiKey,
        parts: [{ text: prompt }],
        aspectRatio,
        imageSize,
      });

      if (!imageDataUrl) {
        res.status(422).json({
          error:
            note ||
            `No image was returned by ${usedModel}. Try refining your prompt.`,
        });
        return;
      }

      res.json({
        model: usedModel,
        imageDataUrl,
        mimeType: outMime,
        aspectRatio,
        imageSize,
        note: note || null,
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // 3. Gemini Image Editing — Text-Guided Image Editing & Remix
  //    Supports direct base64 upload OR CORS-free server-side sourceUrl fetching
  // ---------------------------------------------------------------------------
  app.post("/api/images/edit", async (req, res) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured yet. Please select a billing-enabled Gemini API key in Settings > Secrets to edit and remix images.",
      });
      return;
    }

    const body = req.body ?? {};
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const sourceUrl =
      typeof body.sourceUrl === "string" ? body.sourceUrl.trim() : "";
    let mimeType = typeof body.mimeType === "string" ? body.mimeType.trim() : "";
    const rawBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const aspectRatio =
      typeof body.aspectRatio === "string" && ALLOWED_ASPECT_RATIOS.has(body.aspectRatio)
        ? body.aspectRatio
        : "3:4";
    const imageSize =
      typeof body.imageSize === "string" && ALLOWED_IMAGE_SIZES.has(body.imageSize)
        ? body.imageSize
        : "1K";

    if (prompt.length < 3 || prompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({
        error: `Please provide edit instructions between 3 and ${MAX_PROMPT_LENGTH} characters.`,
      });
      return;
    }

    let cleanBase64 = "";
    try {
      if (!rawBase64 && sourceUrl) {
        const fetched = await fetchRemoteImageAsBase64(sourceUrl);
        cleanBase64 = fetched.imageBase64;
        mimeType = fetched.mimeType;
      } else {
        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          res.status(400).json({
            error: "Unsupported image format. Please use PNG, JPEG, or WebP.",
          });
          return;
        }
        cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
        if (!cleanBase64 || cleanBase64.length > MAX_BASE64_CHARS) {
          res.status(400).json({
            error: "Source image is missing or exceeds the 8 MB upload limit.",
          });
          return;
        }
        if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)) {
          res.status(400).json({ error: "Invalid base64 image payload." });
          return;
        }
      }

      const { usedModel, imageDataUrl, outMime, note } = await runGeminiImageTask({
        apiKey,
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType,
            },
          },
          { text: prompt },
        ],
        aspectRatio,
        imageSize,
      });

      if (!imageDataUrl) {
        res.status(422).json({
          error:
            note ||
            `No edited image was returned by ${usedModel}. Try adjusting your edit prompt.`,
        });
        return;
      }

      res.json({
        model: usedModel,
        imageDataUrl,
        mimeType: outMime,
        aspectRatio,
        imageSize,
        note: note || null,
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Unknown API route guard
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API route not found." });
  });

  // Frontend middleware (Vite in dev, built static assets in production)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: "0.0.0.0",
        allowedHosts: true,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Horizon Pass server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start Horizon Pass server:", err);
  process.exit(1);
});
