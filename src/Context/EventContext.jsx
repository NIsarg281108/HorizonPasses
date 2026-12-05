/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useReducer, useEffect } from "react";
import { mockEvents } from "../Data/mockEvents";
import { getEventImages } from "../Data/eventImages";

const EventContext = createContext();
const STORAGE_KEY = "horizon_events";

// Preserve custom covers generated in Poster Studio (data URLs) or explicitly flagged by an admin.
const isCustomAdminImage = (event) => {
  const url = event?.imageUrl;
  if (typeof url !== "string") return false;
  if (url.startsWith("data:image/") && !url.startsWith("data:image/svg")) {
    return true;
  }
  return Boolean(event?.customCover);
};

// Built-in mock events always pick up the latest verified online posters & editorial photos
// while leaving Studio-generated and explicitly custom-flagged covers intact.
function refreshImages(events) {
  const mockIds = new Set(mockEvents.map((e) => e.id));
  return events.map((event) => {
    if (!mockIds.has(event.id)) return event;
    if (!isCustomAdminImage(event)) {
      return { ...event, imageUrl: getEventImages(event).main };
    }
    return event;
  });
}

function loadEvents() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(stored)) return refreshImages(stored);
  } catch {
    // Corrupt or missing data: fall back to the mock list
  }
  return refreshImages(mockEvents);
}

function eventReducer(state, action) {
  switch (action.type) {
    case "ADD_EVENT":
      return {
        ...state,
        events: [...state.events, action.payload],
      };
    case "UPDATE_EVENT":
      return {
        ...state,
        events: state.events.map((event) =>
          event.id === action.payload.id ? action.payload : event,
        ),
      };
    case "DELETE_EVENT":
      return {
        ...state,
        events: state.events.filter((event) => event.id !== action.payload),
      };
    case "UPDATE_TICKETS":
      return {
        ...state,
        events: state.events.map((event) =>
          event.id === action.payload.eventId
            ? {
                ...event,
                availableTickets: action.payload.availableTickets,
              }
            : event,
        ),
      };
    case "ADJUST_TICKETS":
      return {
        ...state,
        events: state.events.map((event) =>
          event.id === action.payload.eventId
            ? {
                ...event,
                availableTickets: Math.min(
                  event.totalTickets,
                  Math.max(0, event.availableTickets + action.payload.delta),
                ),
              }
            : event,
        ),
      };
    default:
      return state;
  }
}

export function EventProvider({ children }) {
  const [state, dispatch] = useReducer(
    eventReducer,
    undefined,
    () => ({ events: loadEvents() }),
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.events));
  }, [state.events]);

  return (
    <EventContext.Provider value={{ state, dispatch }}>
      {children}
    </EventContext.Provider>
  );
}

export function useEvents() {
  return useContext(EventContext);
}