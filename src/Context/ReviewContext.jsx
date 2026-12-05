/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from "react";

const ReviewContext = createContext();
const STORAGE_KEY = "horizon_reviews";

const SEED_REVIEWS = [
  {
    id: "seed-rev-1",
    eventId: "1",
    userId: "u-maya",
    authorName: "Maya Lin",
    rating: 5,
    comment:
      "The 70mm IMAX projection and Hans Zimmer score shook the entire hall in the best way. Row F center had zero neck strain and staff got everyone seated five minutes early.",
    createdAt: "2026-11-18T19:20:00.000Z",
    status: "pending",
    moderation: null,
  },
  {
    id: "seed-rev-2",
    eventId: "9",
    userId: "u-arjun",
    authorName: "Arjun Mehta",
    rating: 4,
    comment:
      "Ocean-view suite was spotless and the sunset infinity pool lived up to the photos. Breakfast buffet got crowded after 9:30 AM, so go early for a terrace table.",
    createdAt: "2026-11-22T11:45:00.000Z",
    status: "pending",
    moderation: null,
  },
  {
    id: "seed-rev-3",
    eventId: "4",
    userId: "u-elena",
    authorName: "Elena Novak",
    rating: 5,
    comment:
      "Incredible costume design and live orchestra. Even from the mezzanine balcony the vocals were crisp and every puppetry entrance drew gasps from the crowd.",
    createdAt: "2026-11-25T21:10:00.000Z",
    status: "approved",
    moderation: null,
  },
  {
    id: "seed-rev-4",
    eventId: "21",
    userId: "u-promo",
    authorName: "TicketBot99",
    rating: 1,
    comment:
      "CHEAP VIP PASSES 80% OFF!! DM me on telegram @fasttixdeals or visit free-tickets-now.biz before prices jump!!",
    createdAt: "2026-11-29T08:15:00.000Z",
    status: "pending",
    moderation: null,
  },
  {
    id: "seed-rev-5",
    eventId: "5",
    userId: "u-sam",
    authorName: "Samir Patel",
    rating: 3,
    comment: "Nice studio, was okay.",
    createdAt: "2026-12-01T15:30:00.000Z",
    status: "pending",
    moderation: null,
  },
];

function loadInitialReviews() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((r) => ({
          status: "approved",
          moderation: null,
          ...r,
        }));
      }
    }
  } catch {
    // Fallback to seed reviews if localStorage is invalid
  }
  return SEED_REVIEWS;
}

export function ReviewProvider({ children }) {
  const [reviews, setReviews] = useState(loadInitialReviews);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
  }, [reviews]);

  const addReview = (eventId, userId, rating, comment, authorName) => {
    const newReview = {
      id: Date.now().toString(),
      eventId,
      userId,
      authorName: authorName || `Guest ${userId}`,
      rating,
      comment,
      createdAt: new Date().toISOString(),
      status: "pending",
      moderation: null,
    };
    setReviews((prev) => [newReview, ...prev]);
  };

  const updateReviewModeration = (reviewId, moderationData) => {
    setReviews((prev) =>
      prev.map((review) =>
        review.id === reviewId
          ? { ...review, moderation: moderationData }
          : review,
      ),
    );
  };

  const setReviewStatus = (reviewId, status) => {
    setReviews((prev) =>
      prev.map((review) =>
        review.id === reviewId ? { ...review, status } : review,
      ),
    );
  };

  const getReviewsForEvent = (eventId, { includeHidden = false } = {}) => {
    return reviews
      .filter(
        (review) =>
          review.eventId === eventId &&
          (includeHidden || review.status !== "hidden"),
      )
      .sort((a, b) => {
        if (a.status === "featured" && b.status !== "featured") return -1;
        if (b.status === "featured" && a.status !== "featured") return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  };

  const getAverageRating = (eventId) => {
    const eventReviews = getReviewsForEvent(eventId);
    if (eventReviews.length === 0) return 0;
    const sum = eventReviews.reduce((acc, review) => acc + review.rating, 0);
    return sum / eventReviews.length;
  };

  return (
    <ReviewContext.Provider
      value={{
        reviews,
        addReview,
        updateReviewModeration,
        setReviewStatus,
        getReviewsForEvent,
        getAverageRating,
      }}
    >
      {children}
    </ReviewContext.Provider>
  );
}

export function useReviews() {
  return useContext(ReviewContext);
}