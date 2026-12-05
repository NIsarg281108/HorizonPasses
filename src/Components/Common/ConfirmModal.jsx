import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { useModalBehavior } from "../../Utils/useModalBehavior";

function ConfirmModal({
  open,
  title = "Confirm action",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  onConfirm,
  onCancel,
}) {
  useModalBehavior(onCancel, { disabled: !open });

  if (!open) return null;

  return createPortal(
    <div
      className="hp-confirm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-confirm-title"
      onClick={onCancel}
    >
      <div className="hp-confirm-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="hp-confirm-head">
          <div className="hp-confirm-title-wrap">
            <span className={`hp-confirm-icon is-${tone}`} aria-hidden="true">
              <AlertTriangle size={18} strokeWidth={2} />
            </span>
            <h3 id="hp-confirm-title" className="hp-confirm-title">
              {title}
            </h3>
          </div>
          <button
            type="button"
            className="hp-icon-btn"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
          >
            <X size={16} />
          </button>
        </div>

        <p className="hp-confirm-message">{message}</p>

        <div className="hp-confirm-actions">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default ConfirmModal;
