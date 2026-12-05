import { useEffect, useRef } from "react";

let openModalCount = 0;
let previousBodyOverflow = "";

/**
 * Shared modal UX behavior:
 * - Closes on Escape key without re-binding listeners on every render.
 * - Reference-counts document.body scroll lock so stacked modals never leave
 *   body overflow stuck or prematurely unlocked.
 */
export function useModalBehavior(onClose, { disabled = false } = {}) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (disabled) return;

    if (openModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    openModalCount += 1;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [disabled]);
}

/**
 * Safely parses an event date ("YYYY-MM-DD" or ISO) and time ("18:00",
 * "7:30 PM", or missing) into a valid Date without ever throwing RangeError.
 */
export function parseEventDateTime(dateStr, timeStr) {
  const baseDate = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  const safeDate = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;

  let hours = 19;
  let minutes = 0;

  if (typeof timeStr === "string" && timeStr.trim()) {
    const match = timeStr.trim().match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
    if (match) {
      hours = parseInt(match[1], 10);
      minutes = match[2] ? parseInt(match[2], 10) : 0;
      const meridiem = match[3]?.toUpperCase();
      if (meridiem === "PM" && hours < 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;
      hours = Math.min(23, Math.max(0, Number.isNaN(hours) ? 19 : hours));
      minutes = Math.min(59, Math.max(0, Number.isNaN(minutes) ? 0 : minutes));
    }
  }

  safeDate.setHours(hours, minutes, 0, 0);
  return safeDate;
}
