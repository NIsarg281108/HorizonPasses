import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useToast } from "../../Context/ToastContext";
import { getEventImages, handleImageError } from "../../Data/eventImages";
import { useModalBehavior } from "../../Utils/useModalBehavior";

function SocialShare({ event, onClose }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useModalBehavior(onClose, { disabled: !event });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!event) return null;

  const shareUrl = window.location.href;
  const shareText = `Check out ${event.title} at ${event.venue} on ${event.date}!`;
  const previewImage = getEventImages(event).main;

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
    email: `mailto:?subject=${encodeURIComponent(event.title)}&body=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
  };

  const markCopied = () => {
    setCopied(true);
    showToast("Event link copied to clipboard.", "success");
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        markCopied();
        return;
      }
    } catch {
      // Fallback for sandboxed iframes without clipboard-write permission
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      markCopied();
    } catch {
      showToast("Select and copy the link from the box above.", "info");
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: event.title,
        text: shareText,
        url: shareUrl,
      });
      onClose();
    } catch {
      // Ignore user cancellation
    }
  };

  return createPortal(
    <div
      className="social-share-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-share-modal-title"
      onClick={onClose}
    >
      <div className="social-share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="share-header">
          <h3 id="hp-share-modal-title">Share this event</h3>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            ×
          </button>
        </div>

        <div className="share-preview">
          <img
            src={previewImage}
            alt={event.title}
            className="share-image"
            onError={handleImageError}
          />
          <div className="share-info">
            <h4>{event.title}</h4>
            <p>
              {event.venue} • {event.date}
            </p>
          </div>
        </div>

        {typeof navigator !== "undefined" && Boolean(navigator.share) && (
          <button
            type="button"
            className="btn btn-native-share w-100 mb-3"
            onClick={handleNativeShare}
          >
            📱 Share via...
          </button>
        )}

        <div className="share-buttons">
          <a
            href={shareLinks.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="share-btn facebook"
            onClick={onClose}
          >
            <span className="share-icon">📘</span>
            <span>Facebook</span>
          </a>
          <a
            href={shareLinks.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="share-btn twitter"
            onClick={onClose}
          >
            <span className="share-icon">🐦</span>
            <span>Twitter</span>
          </a>
          <a
            href={shareLinks.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="share-btn linkedin"
            onClick={onClose}
          >
            <span className="share-icon">💼</span>
            <span>LinkedIn</span>
          </a>
          <a
            href={shareLinks.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="share-btn whatsapp"
            onClick={onClose}
          >
            <span className="share-icon">💬</span>
            <span>WhatsApp</span>
          </a>
          <a
            href={shareLinks.email}
            className="share-btn email"
            onClick={onClose}
          >
            <span className="share-icon">📧</span>
            <span>Email</span>
          </a>
        </div>

        <div className="copy-link-section">
          <div className="copy-link-input">
            <input
              type="text"
              value={shareUrl}
              readOnly
              className="form-control"
              aria-label="Event share URL"
            />
            <button
              type="button"
              className={`btn btn-copy ${copied ? "copied" : ""}`}
              onClick={handleCopyLink}
            >
              {copied ? "✓ Copied!" : "📋 Copy"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default SocialShare;
