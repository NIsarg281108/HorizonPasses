/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
} from "react";
import { bookingsApi, foodOrdersApi } from "../Services/Api";
import { useAuth } from "./AuthContext";

const BookingContext = createContext(null);

const initialState = {
  bookings: [],
  loading: false,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: true, error: null };
    case "SET_BOOKINGS":
      return { ...state, bookings: action.payload, loading: false, error: null };
    case "SET_ERROR":
      return { ...state, loading: false, error: action.payload };
    case "ADD_BOOKING":
      return { ...state, bookings: [action.payload, ...state.bookings] };
    case "CANCEL_BOOKING":
      return {
        ...state,
        bookings: state.bookings.map((b) =>
          String(b.id) === String(action.payload)
            ? { ...b, status: "cancelled" }
            : b,
        ),
      };
    case "ADD_FOOD_ORDER": {
      const { bookingId, foodOrder } = action.payload;
      return {
        ...state,
        bookings: state.bookings.map((b) =>
          String(b.id) === String(bookingId)
            ? {
                ...b,
                foodOrders: [...(b.foodOrders || []), foodOrder],
              }
            : b,
        ),
      };
    }
    default:
      return state;
  }
}

function normalizeBooking(b) {
  if (!b) return b;
  const seats =
    typeof b.seats === "string" && b.seats
      ? b.seats.split(",").map((s) => s.trim()).filter(Boolean)
      : Array.isArray(b.seats)
        ? b.seats
        : [];
  const addOnItems = Array.isArray(b.addOns)
    ? b.addOns.map((addOn) => ({
        id: addOn.itemId,
        name: addOn.name,
        category: addOn.category,
        quantity: Number(addOn.quantity),
        price: Number(addOn.unitPrice),
      }))
    : [];
  const persistedFoodOrders =
    addOnItems.length > 0
      ? [
          {
            items: addOnItems,
            total: addOnItems.reduce(
              (sum, item) => sum + item.price * item.quantity,
              0,
            ),
            orderDate: b.bookingDate,
            status: b.status === "confirmed" ? "paid" : "pending",
            paymentMethod: "razorpay",
          },
        ]
      : [];

  return {
    ...b,
    id: b.id,
    userId: b.userId ?? b.user?.id,
    eventId: b.eventId ?? b.event?.id,
    title: b.title || b.event?.title || "",
    category: b.category || b.event?.category || "",
    venue: b.venue || b.event?.venue || "",
    imageUrl: b.imageUrl || b.event?.imageUrl || "",
    imagePhotographerName:
      b.imagePhotographerName || b.event?.imagePhotographerName || "",
    imagePhotographerUrl:
      b.imagePhotographerUrl || b.event?.imagePhotographerUrl || "",
    imageSourceUrl: b.imageSourceUrl || b.event?.imageSourceUrl || "",
    seats,
    foodOrders: b.foodOrders || persistedFoodOrders,
    status: b.status || "confirmed",
  };
}

export function BookingProvider({ children }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(reducer, initialState);

  const refresh = useCallback(async () => {
    if (!user) {
      dispatch({ type: "SET_BOOKINGS", payload: [] });
      return;
    }
    dispatch({ type: "SET_LOADING" });
    try {
      const [list, foodOrders] = await Promise.all([
        bookingsApi.mine(),
        foodOrdersApi.mine(),
      ]);
      const ordersByBookingId = new Map();
      (foodOrders || []).forEach((order) => {
        const key = String(order.bookingId);
        const normalizedOrder = {
          id: order.id,
          paymentId: order.paymentId,
          items: (order.items || []).map((item) => ({
            id: item.itemId,
            name: item.name,
            category: item.category,
            quantity: Number(item.quantity),
            price: Number(item.unitPrice),
          })),
          total: Number(order.total),
          orderDate: order.createdAt,
          status: order.status,
          paymentMethod: order.paymentMethod,
        };
        ordersByBookingId.set(key, [
          ...(ordersByBookingId.get(key) || []),
          normalizedOrder,
        ]);
      });
      dispatch({
        type: "SET_BOOKINGS",
        payload: (list || []).map((booking) => {
          const normalized = normalizeBooking(booking);
          return {
            ...normalized,
            foodOrders: [
              ...(normalized.foodOrders || []),
              ...(ordersByBookingId.get(String(booking.id)) || []),
            ],
          };
        }),
      });
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message });
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /**
   * Create a booking on the backend.
   * body: { eventId, date, time, tier, seats, quantity, couponCode, addOns }
   */
  const createBooking = useCallback(async (body) => {
    const created = await bookingsApi.create(body);
    const normalized = normalizeBooking(created);
    dispatch({ type: "ADD_BOOKING", payload: normalized });
    return normalized;
  }, []);

  const cancelBooking = useCallback(async (id) => {
    await bookingsApi.cancel(id);
    dispatch({ type: "CANCEL_BOOKING", payload: id });
  }, []);

  /** Load taken seats for seat map UI */
  const fetchTakenSeats = useCallback(async (eventId, date, time) => {
    const data = await bookingsApi.takenSeats(eventId, date, time);
    return data?.takenSeats || [];
  }, []);

  // Dispatch for older code paths (AdminBookings cancel, food orders)
  const apiDispatch = useCallback(
    async (action) => {
      if (action.type === "CANCEL_BOOKING" || action.type === "cancel") {
        await cancelBooking(action.payload?.id ?? action.payload);
        return;
      }
      if (action.type === "ADD_FOOD_ORDER") {
        dispatch(action);
        return;
      }
      dispatch(action);
    },
    [cancelBooking],
  );

  return (
    <BookingContext.Provider
      value={{
        state,
        dispatch: apiDispatch,
        refresh,
        createBooking,
        cancelBooking,
        fetchTakenSeats,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error("useBookings must be used inside BookingProvider");
  return ctx;
}
