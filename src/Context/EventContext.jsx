/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
} from "react";
import { eventsApi } from "../Services/Api";

const EventContext = createContext(null);

const initialState = {
  events: [],
  loading: true,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: true, error: null };
    case "SET_EVENTS":
      return { ...state, events: action.payload, loading: false, error: null };
    case "SET_ERROR":
      return { ...state, loading: false, error: action.payload };
    case "ADD_EVENT":
      return { ...state, events: [...state.events, action.payload] };
    case "UPDATE_EVENT":
      return {
        ...state,
        events: state.events.map((e) =>
          String(e.id) === String(action.payload.id) ? action.payload : e,
        ),
      };
    case "DELETE_EVENT":
      return {
        ...state,
        events: state.events.filter((e) => String(e.id) !== String(action.payload)),
      };
    default:
      return state;
  }
}

/** Normalize backend event → frontend shape (showtimes as array, id as string if needed) */
function normalizeEvent(e) {
  if (!e) return e;
  return {
    ...e,
    id: e.id,
    backendManaged: true,
    customCover: Boolean(
      typeof e.imageUrl === "string" && e.imageUrl.trim().length > 0,
    ),
    showtimes:
      typeof e.showtimes === "string" && e.showtimes
        ? e.showtimes.split(",").map((s) => s.trim()).filter(Boolean)
        : Array.isArray(e.showtimes)
          ? e.showtimes
          : undefined,
    roomTypes:
      typeof e.roomTypes === "string" && e.roomTypes
        ? e.roomTypes.split(",").map((s) => s.trim()).filter(Boolean)
        : Array.isArray(e.roomTypes)
          ? e.roomTypes
          : undefined,
    facilities:
      typeof e.facilities === "string" && e.facilities
        ? e.facilities.split(",").map((s) => s.trim()).filter(Boolean)
        : Array.isArray(e.facilities)
          ? e.facilities
          : undefined,
    date: e.date || e.eventDate || "",
  };
}

function toBackendBody(event) {
  const body = { ...event };
  // Backend expects comma-separated strings for these fields
  if (Array.isArray(body.showtimes)) {
    body.showtimes = body.showtimes.join(",");
  }
  if (Array.isArray(body.roomTypes)) {
    body.roomTypes = body.roomTypes.join(",");
  }
  if (Array.isArray(body.facilities)) {
    body.facilities = body.facilities.join(",");
  }
  // Don't send client-only fields
  delete body.customCover;
  delete body.backendManaged;
  return body;
}

export function EventProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const refresh = useCallback(async (category) => {
    dispatch({ type: "SET_LOADING" });
    try {
      const list = await eventsApi.list(category);
      dispatch({
        type: "SET_EVENTS",
        payload: (list || []).map(normalizeEvent),
      });
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Dispatch-compatible API so existing admin pages keep working
  const apiDispatch = useCallback(
    async (action) => {
      switch (action.type) {
        case "ADD_EVENT": {
          const created = await eventsApi.create(toBackendBody(action.payload));
          const normalized = normalizeEvent(created);
          dispatch({ type: "ADD_EVENT", payload: normalized });
          return normalized;
        }
        case "UPDATE_EVENT": {
          const updated = await eventsApi.update(
            action.payload.id,
            toBackendBody(action.payload),
          );
          const normalized = normalizeEvent(updated);
          dispatch({ type: "UPDATE_EVENT", payload: normalized });
          return normalized;
        }
        case "DELETE_EVENT": {
          await eventsApi.remove(action.payload);
          dispatch({ type: "DELETE_EVENT", payload: action.payload });
          return null;
        }
        default:
          dispatch(action);
          return null;
      }
    },
    [],
  );

  return (
    <EventContext.Provider
      value={{ state, dispatch: apiDispatch, refresh }}
    >
      {children}
    </EventContext.Provider>
  );
}

export function useEvents() {
  const ctx = useContext(EventContext);
  if (!ctx) throw new Error("useEvents must be used inside EventProvider");
  return ctx;
}
