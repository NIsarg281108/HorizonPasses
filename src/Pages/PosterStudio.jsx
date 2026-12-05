import { useState, useMemo } from "react";
import { useSearchParams } from "react-router";
import { motion } from "motion/react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ImagePlus,
  Layers,
  Loader2,
  RefreshCw,
  Upload,
  Wand2,
} from "lucide-react";
import { useEvents } from "../Context/EventContext";
import { useAuth } from "../Context/AuthContext";
import { getEventImages } from "../Data/eventImages";
import {
  editStudioImage,
  generateStudioImage,
  imageUrlToBase64,
} from "../Utils/imageStudioClient";

const ASPECT_OPTIONS = [
  { value: "3:4", label: "3:4 Poster" },
  { value: "16:9", label: "16:9 Banner" },
  { value: "4:3", label: "4:3 Card" },
  { value: "1:1", label: "1:1 Square" },
];

const SIZE_OPTIONS = [
  { value: "1K", label: "1K Standard" },
  { value: "2K", label: "2K High Detail" },
];

const CREATE_RECIPES = [
  {
    label: "Cinema Premiere",
    prompt:
      "Editorial documentary poster art of an atmospheric Art Deco movie theatre marquee glowing in warm amber dusk light after light rain, subtle 35mm film grain, rich midnight navy shadows, no text.",
    ratio: "3:4",
  },
  {
    label: "Coastal Getaway",
    prompt:
      "Architectural digest editorial photograph of a cliffside infinity pool villa overlooking a calm Mediterranean sunset bay, warm travertine stone and terracotta lanterns, golden hour light, no text.",
    ratio: "16:9",
  },
  {
    label: "Intimate Jazz Club",
    prompt:
      "Moody editorial photograph of a candlelit velvet jazz lounge with a brass saxophone silhouette under a single warm spotlight, shallow depth of field, Leica 35mm aesthetic, no text.",
    ratio: "3:4",
  },
  {
    label: "Artisan Pottery",
    prompt:
      "Sunlit minimalist ceramics studio with handcrafted terracotta vessels on a weathered oak worktable, soft natural window shadows, calm editorial lifestyle photography, no text.",
    ratio: "4:3",
  },
];

const EDIT_RECIPES = [
  "Transform the lighting into a warm golden-hour sunset glow with subtle floating lantern reflections.",
  "Restyle the scene into a serene twilight evening with deep midnight-blue sky and warm architectural accent lights.",
  "Add subtle autumn foliage and soft morning mist while keeping the main architecture and subject crisp.",
];

function PosterStudio() {
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get("eventId") || "";
  const { state: eventState, dispatch: eventDispatch } = useEvents();
  const { user } = useAuth();

  const initialEvent = useMemo(
    () => eventState.events.find((e) => e.id === initialEventId) || null,
    [eventState.events, initialEventId],
  );

  const [mode, setMode] = useState(initialEvent ? "edit" : "create");
  const [prompt, setPrompt] = useState(
    initialEvent
      ? `Reimagine this scene for "${initialEvent.title}" with warm editorial golden-hour lighting and crisp architectural depth.`
      : "",
  );
  const [aspectRatio, setAspectRatio] = useState(
    initialEvent?.category === "Resorts & Hotels" ? "16:9" : "3:4",
  );
  const [imageSize, setImageSize] = useState("1K");
  const [selectedEventId, setSelectedEventId] = useState(
    initialEvent?.id || eventState.events[0]?.id || "",
  );
  const [uploadedSource, setUploadedSource] = useState(null);
  const [applyTargetId, setApplyTargetId] = useState(
    initialEvent?.id || eventState.events[0]?.id || "",
  );

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [resultImage, setResultImage] = useState(null);
  const [showBefore, setShowBefore] = useState(false);
  const [history, setHistory] = useState([]);

  const selectedEvent = useMemo(
    () => eventState.events.find((e) => e.id === selectedEventId) || null,
    [eventState.events, selectedEventId],
  );

  const activeSourcePreview =
    uploadedSource?.previewUrl ||
    (selectedEvent ? getEventImages(selectedEvent).main : "");

  const handleUploadFile = (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please upload a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setError("Uploaded image must be smaller than 7 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || "");
      const idx = dataUrl.indexOf(",");
      if (idx !== -1) {
        setUploadedSource({
          name: file.name,
          mimeType: file.type,
          imageBase64: dataUrl.slice(idx + 1),
          previewUrl: dataUrl,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRunStudio = async (e) => {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    const trimmed = prompt.trim();
    if (trimmed.length < 3) {
      setError("Describe the visual or edit you want to create.");
      return;
    }

    setIsLoading(true);
    try {
      let data;
      let sourceSnapshot = null;

      if (mode === "create") {
        data = await generateStudioImage({
          prompt: trimmed,
          aspectRatio,
          imageSize,
        });
      } else {
        if (!activeSourcePreview) {
          throw new Error("Choose an event photo or upload an image to edit.");
        }
        sourceSnapshot = activeSourcePreview;

        if (uploadedSource) {
          data = await editStudioImage({
            prompt: trimmed,
            imageBase64: uploadedSource.imageBase64,
            mimeType: uploadedSource.mimeType,
            aspectRatio,
            imageSize,
          });
        } else if (activeSourcePreview.startsWith("https://")) {
          // Fetch remote catalog image server-side to avoid browser CORS errors
          data = await editStudioImage({
            prompt: trimmed,
            sourceUrl: activeSourcePreview,
            aspectRatio,
            imageSize,
          });
        } else {
          const payload = await imageUrlToBase64(activeSourcePreview);
          data = await editStudioImage({
            prompt: trimmed,
            imageBase64: payload.imageBase64,
            mimeType: payload.mimeType,
            aspectRatio,
            imageSize,
          });
        }
      }

      const entry = {
        id: Date.now().toString(),
        mode,
        prompt: trimmed,
        imageDataUrl: data.imageDataUrl,
        sourcePreview: sourceSnapshot,
        aspectRatio: data.aspectRatio,
        imageSize: data.imageSize,
        note: data.note,
      };
      setResultImage(entry);
      setShowBefore(false);
      setHistory((prev) => [entry, ...prev].slice(0, 8));
    } catch (err) {
      setError(err.message || "Could not generate image.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemixOutput = () => {
    if (!resultImage) return;
    const match = resultImage.imageDataUrl.match(
      /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/,
    );
    if (!match) return;
    setUploadedSource({
      name: "Previous studio output",
      mimeType: match[1],
      imageBase64: match[2],
      previewUrl: resultImage.imageDataUrl,
    });
    setMode("edit");
    setPrompt("");
    setStatusMessage("Loaded generated image into Edit mode for another pass.");
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const a = document.createElement("a");
    a.href = resultImage.imageDataUrl;
    a.download = `horizon-pass-studio-${resultImage.id}.png`;
    a.click();
  };

  const handleApplyToEvent = () => {
    if (!resultImage || !applyTargetId) return;
    const target = eventState.events.find((ev) => ev.id === applyTargetId);
    if (!target) return;
    eventDispatch({
      type: "UPDATE_EVENT",
      payload: {
        ...target,
        imageUrl: resultImage.imageDataUrl,
        customCover: true,
      },
    });
    setStatusMessage(`Applied artwork as the live cover for "${target.title}".`);
  };

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <div className="hp-studio-page">
      {/* Editorial Studio Header */}
      <header className="hp-studio-header">
        <div>
          <span className="hp-section-kicker">Horizon Pass Visual Studio</span>
          <h1 className="hp-studio-title">Poster & Cover Studio</h1>
          <p className="hp-studio-subtitle">
            Create bespoke editorial event posters from a text prompt, or remix
            existing photography and uploads in seconds.
          </p>
        </div>

        {/* Sliding Mode Switcher */}
        <div className="hp-studio-mode-switch" role="tablist" aria-label="Studio mode">
          {[
            { id: "create", label: "Create New", icon: ImagePlus },
            { id: "edit", label: "Edit & Remix", icon: Wand2 },
          ].map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`hp-studio-mode-btn ${active ? "is-active" : ""}`}
                onClick={() => {
                  setMode(item.id);
                  setError("");
                  setStatusMessage("");
                }}
              >
                {active && (
                  <motion.span
                    layoutId="hp-studio-mode-pill"
                    className="hp-studio-mode-pill"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  />
                )}
                <Icon size={15} strokeWidth={1.9} className="hp-segment-label" aria-hidden="true" />
                <span className="hp-segment-label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="hp-studio-grid">
        {/* Left: Controls & Prompting */}
        <form className="hp-studio-controls" onSubmit={handleRunStudio}>
          {mode === "edit" && (
            <div className="hp-studio-source-box">
              <div className="hp-studio-source-head">
                <label className="hp-studio-label" htmlFor="hp-studio-source-select">
                  Source image
                </label>
                <label className="hp-upload-trigger">
                  <Upload size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>Upload photo</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleUploadFile}
                    hidden
                  />
                </label>
              </div>

              <select
                id="hp-studio-source-select"
                className="form-select mb-2"
                value={uploadedSource ? "__upload__" : selectedEventId || ""}
                onChange={(e) => {
                  if (e.target.value !== "__upload__") {
                    setUploadedSource(null);
                    setSelectedEventId(e.target.value ?? "");
                  }
                }}
              >
                {uploadedSource && (
                  <option value="__upload__">
                    Uploaded: {uploadedSource.name}
                  </option>
                )}
                {eventState.events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.category})
                  </option>
                ))}
              </select>

              {activeSourcePreview && (
                <div className="hp-studio-source-preview">
                  <img
                    src={activeSourcePreview}
                    alt="Selected source artwork"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>
          )}

          <div className="hp-studio-field">
            <label className="hp-studio-label" htmlFor="hp-studio-prompt">
              {mode === "create" ? "Describe your visual" : "Describe your edit"}
            </label>
            <textarea
              id="hp-studio-prompt"
              className="form-control hp-studio-textarea"
              rows="4"
              placeholder={
                mode === "create"
                  ? "e.g., Sunset amphitheatre concert overlooking coastal cliffs, warm terracotta glow, editorial 35mm photography..."
                  : "e.g., Add warm lantern lights along the terrace and shift the sky to golden twilight..."
              }
              value={prompt ?? ""}
              onChange={(e) => setPrompt(e.target.value ?? "")}
            />
          </div>

          {/* Starter Recipes */}
          <div className="hp-studio-recipes">
            <span className="hp-studio-recipe-label">Quick prompts</span>
            <div className="hp-studio-recipe-list">
              {mode === "create"
                ? CREATE_RECIPES.map((recipe) => (
                    <button
                      key={recipe.label}
                      type="button"
                      className="hp-recipe-btn"
                      onClick={() => {
                        setPrompt(recipe.prompt);
                        setAspectRatio(recipe.ratio);
                      }}
                    >
                      {recipe.label}
                    </button>
                  ))
                : EDIT_RECIPES.map((text, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="hp-recipe-btn"
                      onClick={() => setPrompt(text)}
                    >
                      {idx === 0
                        ? "Golden hour glow"
                        : idx === 1
                          ? "Midnight twilight"
                          : "Morning mist"}
                    </button>
                  ))}
            </div>
          </div>

          <div className="hp-studio-options-row">
            <div className="hp-studio-field">
              <label className="hp-studio-label" htmlFor="hp-studio-ratio">
                Aspect ratio
              </label>
              <select
                id="hp-studio-ratio"
                className="form-select"
                value={aspectRatio || "3:4"}
                onChange={(e) => setAspectRatio(e.target.value || "3:4")}
              >
                {ASPECT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="hp-studio-field">
              <label className="hp-studio-label" htmlFor="hp-studio-size">
                Resolution
              </label>
              <select
                id="hp-studio-size"
                className="form-select"
                value={imageSize || "1K"}
                onChange={(e) => setImageSize(e.target.value || "1K")}
              >
                {SIZE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="hp-inline-notice is-error" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {statusMessage && (
            <div className="hp-inline-notice is-success" role="status">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-lg w-100 hp-btn-icon"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 size={17} className="hp-spin" aria-hidden="true" />
                <span>
                  {mode === "create" ? "Generating artwork..." : "Applying edits..."}
                </span>
              </>
            ) : (
              <>
                <Wand2 size={17} aria-hidden="true" />
                <span>
                  {mode === "create" ? "Generate Artwork" : "Apply Visual Edit"}
                </span>
              </>
            )}
          </button>
        </form>

        {/* Right: Output Stage */}
        <section className="hp-studio-canvas">
          {isLoading ? (
            <div className="hp-studio-loading">
              <Loader2 size={32} className="hp-spin" aria-hidden="true" />
              <h3>Crafting your image</h3>
              <p className="text-muted">
                Rendering at {imageSize} ({aspectRatio}) with editorial lighting...
              </p>
            </div>
          ) : resultImage ? (
            <div className="hp-studio-result">
              <div className="hp-studio-result-bar">
                <span className="hp-studio-result-meta hp-tabular">
                  {resultImage.mode === "edit" ? "Edited visual" : "Generated poster"} ·{" "}
                  {resultImage.aspectRatio} · {resultImage.imageSize}
                </span>
                {resultImage.sourcePreview && (
                  <button
                    type="button"
                    className="hp-action-chip"
                    onClick={() => setShowBefore((b) => !b)}
                  >
                    <Layers size={14} aria-hidden="true" />
                    <span>{showBefore ? "Show Edited" : "Compare Original"}</span>
                  </button>
                )}
              </div>

              <div className="hp-studio-frame">
                <img
                  src={
                    showBefore && resultImage.sourcePreview
                      ? resultImage.sourcePreview
                      : resultImage.imageDataUrl
                  }
                  alt={resultImage.prompt}
                  className="hp-studio-output-img"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="hp-studio-result-actions">
                <button
                  type="button"
                  className="btn btn-primary hp-btn-icon"
                  onClick={handleDownload}
                >
                  <Download size={15} aria-hidden="true" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary hp-btn-icon"
                  onClick={handleRemixOutput}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  <span>Iterate in Edit Mode</span>
                </button>
              </div>

              {user?.role === "admin" && (
                <div className="hp-studio-admin-apply">
                  <label className="hp-studio-label" htmlFor="hp-apply-event">
                    Admin: Apply directly as live event cover
                  </label>
                  <div className="hp-studio-apply-row">
                    <select
                      id="hp-apply-event"
                      className="form-select"
                      value={applyTargetId || ""}
                      onChange={(e) => setApplyTargetId(e.target.value ?? "")}
                    >
                      {eventState.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={handleApplyToEvent}
                    >
                      Set Cover
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hp-studio-empty">
              <div className="hp-studio-empty-icon">
                <Wand2 size={28} strokeWidth={1.6} />
              </div>
              <h3>Your artwork preview appears here</h3>
              <p className="text-muted">
                Write a prompt on the left or pick a starter recipe to create a
                custom poster, or switch to Edit & Remix to restyle any listing
                photo.
              </p>
            </div>
          )}

          {history.length > 1 && (
            <div className="hp-studio-history">
              <span className="hp-studio-label">Session history</span>
              <div className="hp-studio-history-strip">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`hp-studio-history-thumb ${
                      resultImage?.id === item.id ? "active" : ""
                    }`}
                    onClick={() => {
                      setResultImage(item);
                      setShowBefore(false);
                    }}
                    aria-label={`View previous generation: ${item.prompt}`}
                  >
                    <img
                      src={item.imageDataUrl}
                      alt={item.prompt}
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default PosterStudio;
