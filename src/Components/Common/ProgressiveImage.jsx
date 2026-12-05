import { useMemo, useState } from "react";
import { buildBrandedPlaceholder } from "../../Services/moviePosterService";

function ProgressiveImage({
  src,
  alt,
  category = "Movies",
  className = "",
  style,
  ...props
}) {
  const fallbackSrc = useMemo(
    () => buildBrandedPlaceholder(alt || "Horizon Pass", category),
    [alt, category],
  );

  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);

  const activeSrc = !src || failedSrc === src ? fallbackSrc : src;
  const loaded = loadedSrc === activeSrc || activeSrc === fallbackSrc;

  return (
    <div className="hp-img-frame progressive-image-wrapper" style={style}>
      {!loaded && (
        <div className="progressive-image-placeholder" aria-hidden="true" />
      )}
      <img
        src={activeSrc}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`hp-img progressive-image ${loaded ? "loaded" : ""} ${className}`}
        onLoad={() => setLoadedSrc(activeSrc)}
        onError={() => {
          if (src && failedSrc !== src) {
            setFailedSrc(src);
          }
          setLoadedSrc(fallbackSrc);
        }}
        {...props}
      />
    </div>
  );
}

export default ProgressiveImage;