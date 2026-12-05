// Client-side helpers for Horizon Pass server-side Gemini routes.

export async function generateStudioImage({
  prompt,
  aspectRatio = "3:4",
  imageSize = "1K",
}) {
  const res = await fetch("/api/images/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, aspectRatio, imageSize }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Image generation failed (HTTP ${res.status}).`);
  }
  return data;
}

export async function editStudioImage({
  prompt,
  imageBase64,
  mimeType,
  sourceUrl,
  aspectRatio = "3:4",
  imageSize = "1K",
}) {
  const res = await fetch("/api/images/edit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      ...(imageBase64 ? { imageBase64, mimeType } : {}),
      ...(sourceUrl ? { sourceUrl } : {}),
      aspectRatio,
      imageSize,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Image edit failed (HTTP ${res.status}).`);
  }
  return data;
}

export async function moderateReviewWithGemini({
  comment,
  rating,
  eventTitle,
  eventCategory,
}) {
  const res = await fetch("/api/decisions/moderate-review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ comment, rating, eventTitle, eventCategory }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Review scoring failed (HTTP ${res.status}).`);
  }
  return data;
}

export async function imageUrlToBase64(url) {
  if (typeof url === "string" && url.startsWith("data:image/")) {
    const match = url.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      throw new Error("Unsupported inline image data format.");
    }
    return { mimeType: match[1], imageBase64: match[2] };
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load source image for editing.");
  }
  const blob = await response.blob();
  const mimeType =
    blob.type && ["image/png", "image/jpeg", "image/webp"].includes(blob.type)
      ? blob.type
      : "image/jpeg";

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      if (idx === -1) {
        reject(new Error("Failed to encode source image."));
        return;
      }
      resolve({ mimeType, imageBase64: result.slice(idx + 1) });
    };
    reader.onerror = () => reject(new Error("Failed to read source image."));
    reader.readAsDataURL(blob);
  });
}
