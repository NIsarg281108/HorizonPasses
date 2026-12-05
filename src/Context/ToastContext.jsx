/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const ToastContext = createContext();

let toastCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const clearTimer = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const removeToast = useCallback(
    (id) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    },
    [clearTimer],
  );

  const showToast = useCallback(
    (message, type = "success", options = {}) => {
      const id = `toast-${toastCounter++}`;
      const duration = options.duration || 4000;
      const persistent = Boolean(options.persistent);

      const newToast = {
        id,
        message,
        type,
        title: options.title || null,
        icon: options.icon || null,
        actions: options.actions || [],
        persistent,
      };

      setToasts((prev) => [...prev, newToast]);

      if (!persistent) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((toast) => toast.id !== id));
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [],
  );

  const clearAllToasts = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ showToast, removeToast, clearAllToasts }),
    [showToast, removeToast, clearAllToasts],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast-enhanced toast-${toast.type}`}
            role="alert"
          >
            <div className="toast-content">
              {toast.icon && <span className="toast-icon">{toast.icon}</span>}
              <div className="toast-message">
                {toast.title && (
                  <strong className="toast-title">{toast.title}</strong>
                )}
                <span className="toast-text">{toast.message}</span>
              </div>
              <button
                type="button"
                className="toast-close"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
            {toast.actions.length > 0 && (
              <div className="toast-actions">
                {toast.actions.map((action, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`btn btn-sm ${action.className || "btn-outline-light"}`}
                    onClick={() => {
                      action.handler();
                      if (action.closeOnClick !== false) {
                        removeToast(toast.id);
                      }
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}