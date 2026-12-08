function PhotoAttribution({ event, overlay = false }) {
  const photographerName = event?.imagePhotographerName;
  const photographerUrl = event?.imagePhotographerUrl;
  const sourceUrl = event?.imageSourceUrl;

  const isUnsplashUrl = (value) => {
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        (url.hostname === "unsplash.com" || url.hostname === "www.unsplash.com")
      );
    } catch {
      return false;
    }
  };

  if (
    !photographerName ||
    !isUnsplashUrl(photographerUrl) ||
    !isUnsplashUrl(sourceUrl)
  ) {
    return null;
  }

  return (
    <span
      className={`hp-photo-attribution${overlay ? " is-overlay" : ""}`}
      aria-label={`Photo by ${photographerName} on Unsplash`}
    >
      Photo by{" "}
      <a href={photographerUrl} target="_blank" rel="noreferrer">
        {photographerName}
      </a>{" "}
      on{" "}
      <a href={sourceUrl} target="_blank" rel="noreferrer">
        Unsplash
      </a>
    </span>
  );
}

export default PhotoAttribution;
