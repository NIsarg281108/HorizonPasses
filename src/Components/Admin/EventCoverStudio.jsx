import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Search,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
import { unsplashApi } from "../../Services/Api";
import {
  editStudioImage,
  generateStudioImage,
  imageUrlToBase64,
} from "../../Utils/imageStudioClient";
import { EDITORIAL_ASSETS } from "../../Data/eventImages";

function EventCoverStudio({
  title,
  category,
  venue,
  currentImageUrl,
  onApplyImage,
}) {
  const isResort = category === "Resorts & Hotels";
  const defaultAspect = isResort ? "16:9" : "3:4";
  const previewSrc = currentImageUrl || EDITORIAL_ASSETS[category] || EDITORIAL_ASSETS.Movies;

  const [studioMode, setStudioMode] = useState("generate");
  const [prompt, setPrompt] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [unsplashQuery, setUnsplashQuery] = useState("");
  const [unsplashPhotos, setUnsplashPhotos] = useState([]);
  const [isSearchingPhotos, setIsSearchingPhotos] = useState(false);

  const handleUnsplashSearch = async () => {
    const query = unsplashQuery.trim() || [title, category].filter(Boolean).join(" ");
    if (query.length < 2) {
      setError("Enter at least two characters to search Unsplash.");
      return;
    }

    setError("");
    setNotice("");
    setIsSearchingPhotos(true);
    try {
      const photos = await unsplashApi.search(query);
      setUnsplashPhotos(photos || []);
    } catch (err) {
      setError(err.message || "Could not search Unsplash.");
    } finally {
      setIsSearchingPhotos(false);
    }
  };

  const handleSelectUnsplashPhoto = async (photo) => {
    setError("");
    setNotice("");
    setIsBusy(true);
    try {
      await unsplashApi.trackDownload(photo.downloadLocation);
      onApplyImage(photo.imageUrl, photo);
      setNotice(`Selected photo by ${photo.photographerName}.`);
    } catch (err) {
      setError(err.message || "Could not select this Unsplash photo.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleAutofillPrompt = () => {
    const cleanTitle = title?.trim() || "Horizon Pass Signature Event";
    const cleanVenue = venue?.trim() ? ` at ${venue.trim()}` : "";
    if (studioMode === "generate") {
      setPrompt(
        isResort
          ? `Editorial hospitality photograph for "${cleanTitle}"${cleanVenue}, warm sunset architectural lighting, inviting luxury atmosphere, crisp 35mm photography, no text.`
          : `Editorial documentary poster photograph for "${cleanTitle}" (${category})${cleanVenue}, atmospheric warm amber and midnight lighting, 35mm Leica film aesthetic, no text.`,
      );
    } else {
      setPrompt(
        "Enhance the atmosphere with warm sunset rim lighting, richer architectural depth, and refined editorial color grading.",
      );
    }
  };

  const handleFileUpload = (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please upload a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError("Image file must be under 6 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string" && reader.result) {
        onApplyImage(reader.result);
        setNotice(
          "Preview only: image data is not saved. Choose an Unsplash result or use a direct image URL to save this listing.",
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRun = async () => {
    setError("");
    setNotice("");
    const trimmed = prompt.trim();
    if (trimmed.length < 3) {
      setError("Enter a short prompt (or click Suggest Prompt) first.");
      return;
    }

    setIsBusy(true);
    try {
      let data;
      if (studioMode === "generate") {
        data = await generateStudioImage({
          prompt: trimmed,
          aspectRatio: defaultAspect,
          imageSize: "1K",
        });
      } else if (previewSrc.startsWith("https://")) {
        data = await editStudioImage({
          prompt: trimmed,
          sourceUrl: previewSrc,
          aspectRatio: defaultAspect,
          imageSize: "1K",
        });
      } else {
        const encoded = await imageUrlToBase64(previewSrc);
        data = await editStudioImage({
          prompt: trimmed,
          imageBase64: encoded.imageBase64,
          mimeType: encoded.mimeType,
          aspectRatio: defaultAspect,
          imageSize: "1K",
        });
      }
      if (!data?.imageDataUrl) {
        throw new Error("No image was returned from the studio service.");
      }
      onApplyImage(data.imageDataUrl);
      setNotice(
        "Preview only: generated image data is not saved. Choose an Unsplash result or use a direct image URL to save this listing.",
      );
    } catch (err) {
      setError(err.message || "Could not update cover artwork.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="hp-cover-studio">
      <div className="hp-cover-studio-top">
        <div>
          <h5 className="hp-cover-studio-title">Event Cover Studio</h5>
          <p className="text-muted small mb-0">
            Generate or edit bespoke cover photography for this listing ({defaultAspect}).
          </p>
        </div>
        <div className="hp-cover-studio-tabs">
          <button
            type="button"
            className={`hp-mini-tab ${studioMode === "generate" ? "active" : ""}`}
            onClick={() => setStudioMode("generate")}
          >
            <ImagePlus size={13} aria-hidden="true" />
            <span>Generate</span>
          </button>
          <button
            type="button"
            className={`hp-mini-tab ${studioMode === "edit" ? "active" : ""}`}
            onClick={() => setStudioMode("edit")}
          >
            <Wand2 size={13} aria-hidden="true" />
            <span>Edit Current</span>
          </button>
          <button
            type="button"
            className={`hp-mini-tab ${studioMode === "unsplash" ? "active" : ""}`}
            onClick={() => setStudioMode("unsplash")}
          >
            <Search size={13} aria-hidden="true" />
            <span>Unsplash</span>
          </button>
        </div>
      </div>

      <div className="hp-cover-studio-body">
        <div className="hp-cover-studio-preview">
          <img
            src={previewSrc}
            alt={title || "Event cover preview"}
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="hp-cover-studio-form">
          {studioMode === "unsplash" ? (
            <>
              <div className="hp-unsplash-search">
                <input
                  className="form-control"
                  value={unsplashQuery}
                  onChange={(e) => setUnsplashQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleUnsplashSearch();
                    }
                  }}
                  placeholder={`Search photos (e.g. ${title || category})`}
                  aria-label="Search Unsplash photos"
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm hp-btn-icon"
                  onClick={handleUnsplashSearch}
                  disabled={isSearchingPhotos}
                >
                  {isSearchingPhotos ? (
                    <Loader2 size={14} className="hp-spin" aria-hidden="true" />
                  ) : (
                    <Search size={14} aria-hidden="true" />
                  )}
                  <span>{isSearchingPhotos ? "Searching..." : "Search"}</span>
                </button>
              </div>
              <div className="hp-unsplash-results" aria-live="polite">
                {unsplashPhotos.map((photo) => (
                  <article className="hp-unsplash-result" key={photo.id}>
                    <img src={photo.thumbnailUrl} alt="" loading="lazy" />
                    <p className="hp-unsplash-credit">
                      Photo by{" "}
                      <a href={photo.photographerUrl} target="_blank" rel="noreferrer">
                        {photo.photographerName}
                      </a>{" "}
                      on{" "}
                      <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
                        Unsplash
                      </a>
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => handleSelectUnsplashPhoto(photo)}
                      disabled={isBusy}
                    >
                      Use photo
                    </button>
                  </article>
                ))}
                {!isSearchingPhotos && unsplashPhotos.length === 0 && (
                  <p className="text-muted small mb-0">
                    Search Unsplash to choose a remotely hosted cover. Only the image URL and attribution are saved.
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <textarea
                className="form-control mb-2"
                rows="3"
                placeholder={
                  studioMode === "generate"
                    ? "Describe the cover artwork you want to generate..."
                    : "Describe how to edit the current cover photo..."
                }
                value={prompt ?? ""}
                onChange={(e) => setPrompt(e.target.value)}
              />

              <div className="hp-cover-studio-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm hp-btn-icon"
                  onClick={handleRun}
                  disabled={isBusy}
                >
                  {isBusy ? (
                    <>
                      <Loader2 size={14} className="hp-spin" aria-hidden="true" />
                      <span>Rendering...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 size={14} aria-hidden="true" />
                      <span>
                        {studioMode === "generate" ? "Generate Cover" : "Apply Edit"}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm hp-btn-icon"
                  onClick={handleAutofillPrompt}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>Suggest Prompt</span>
                </button>

                <label className="btn btn-outline-secondary btn-sm hp-btn-icon mb-0">
                  <Upload size={14} aria-hidden="true" />
                  <span>Upload File</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    hidden
                  />
                </label>
              </div>
            </>
          )}

          {error && (
            <div className="hp-inline-notice is-error mt-2">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="hp-inline-notice is-success mt-2">
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default EventCoverStudio;
