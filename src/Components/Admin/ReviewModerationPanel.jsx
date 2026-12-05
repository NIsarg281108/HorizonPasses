import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Loader2,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { useReviews } from "../../Context/ReviewContext";
import { useEvents } from "../../Context/EventContext";
import { moderateReviewWithGemini } from "../../Utils/imageStudioClient";

const ACTION_LABELS = {
  approve_featured: "Feature Review",
  publish_standard: "Publish Standard",
  hold_for_review: "Hold for Review",
  reject_spam: "Reject / Hide Spam",
};

const TOPIC_LABELS = {
  venue_experience: "Venue & Ambiance",
  performance_quality: "Performance Quality",
  pricing_value: "Pricing & Value",
  booking_service: "Booking & Service",
  other: "General / Other",
};

function mapChoiceToStatus(choice) {
  if (choice === "approve_featured") return "featured";
  if (choice === "publish_standard") return "approved";
  if (choice === "reject_spam") return "hidden";
  return "pending";
}

function pct(val) {
  if (typeof val !== "number" || Number.isNaN(val)) return "—";
  return `${Math.round(val * 100)}%`;
}

function analyzePreTriage(review) {
  const text = (review.comment || "").trim();
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const riskReasons = [];
  if (/(https?:\/\/|\.[a-z]{2,4}\b|www\.)/i.test(text)) {
    riskReasons.push("External link/domain");
  }
  if (/@[a-z0-9_]{3,}|telegram|whatsapp|dm me|free-tickets|80% off/i.test(text)) {
    riskReasons.push("Off-platform solicitation");
  }
  const letters = text.replace(/[^a-zA-Z]/g, "");
  const upperLetters = text.replace(/[^A-Z]/g, "");
  if (letters.length >= 12 && upperLetters.length / letters.length > 0.45) {
    riskReasons.push("Excessive ALL-CAPS");
  }
  if (/!!+/.test(text)) {
    riskReasons.push("Promo punctuation");
  }

  const hasLocalRisk = riskReasons.length > 0;
  let detailLevel = "Moderate detail";
  if (wordCount === 0) detailLevel = "Rating only";
  else if (wordCount < 8) detailLevel = "Brief note";
  else if (wordCount >= 18) detailLevel = "Detailed feedback";

  let quickGuidance = "Ready for standard approval or calibrated scoring.";
  let priorityScore = 1;
  if (hasLocalRisk) {
    quickGuidance = "Suspected spam or solicitation — score to verify and hide.";
    priorityScore = 4;
  } else if (review.rating <= 2) {
    quickGuidance = "Low star rating — inspect venue/service issue before publishing.";
    priorityScore = 3;
  } else if (wordCount >= 18 && review.rating >= 4) {
    quickGuidance = "Specific, positive review — strong candidate to feature.";
    priorityScore = 2;
  } else if (wordCount < 8) {
    quickGuidance = "Very short text — low helpfulness for other guests.";
    priorityScore = 1;
  }

  return {
    wordCount,
    detailLevel,
    riskReasons,
    hasLocalRisk,
    quickGuidance,
    priorityScore,
  };
}

function ReviewModerationPanel() {
  const { reviews, updateReviewModeration, setReviewStatus } = useReviews();
  const { state: eventState } = useEvents();

  const [filterTab, setFilterTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("needs_attention");
  const [showRubricGuide, setShowRubricGuide] = useState(false);
  const [scoringIds, setScoringIds] = useState({});
  const [isBatchScoring, setIsBatchScoring] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  const eventLookup = useMemo(() => {
    const map = {};
    eventState.events.forEach((ev) => {
      map[ev.id] = ev;
    });
    return map;
  }, [eventState.events]);

  const enrichedReviews = useMemo(() => {
    return reviews.map((review) => ({
      ...review,
      preTriage: analyzePreTriage(review),
    }));
  }, [reviews]);

  const summary = useMemo(() => {
    const total = enrichedReviews.length;
    const pending = enrichedReviews.filter((r) => r.status === "pending").length;
    const scored = enrichedReviews.filter((r) => Boolean(r.moderation)).length;
    const flagged = enrichedReviews.filter(
      (r) =>
        r.moderation?.policyViolation?.flagged ||
        r.moderation?.recommendedAction?.choice === "reject_spam" ||
        r.preTriage.hasLocalRisk,
    ).length;
    const featured = enrichedReviews.filter((r) => r.status === "featured").length;
    const hidden = enrichedReviews.filter((r) => r.status === "hidden").length;
    const avgRating =
      total > 0
        ? enrichedReviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) /
          total
        : 0;

    return {
      all: total,
      pending,
      scored,
      flagged,
      featured,
      hidden,
      avgRating,
    };
  }, [enrichedReviews]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedReviews.filter((r) => {
      if (filterTab === "pending" && r.status !== "pending") return false;
      if (filterTab === "featured" && r.status !== "featured") return false;
      if (filterTab === "hidden" && r.status !== "hidden") return false;
      if (filterTab === "flagged") {
        const isFlagged =
          r.moderation?.policyViolation?.flagged ||
          r.moderation?.recommendedAction?.choice === "reject_spam" ||
          r.preTriage.hasLocalRisk;
        if (!isFlagged) return false;
      }

      if (q) {
        const ev = eventLookup[r.eventId];
        const haystack = [
          r.authorName || "",
          r.comment || "",
          ev?.title || "",
          ev?.category || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "lowest_rated") {
        return a.rating - b.rating || new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (sortBy === "highest_rated") {
        return b.rating - a.rating || new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (sortBy === "newest") {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      // needs_attention: flagged/risk first, then pending, then unscored, then newest
      const aRisk =
        a.moderation?.policyViolation?.flagged || a.preTriage.hasLocalRisk ? 1 : 0;
      const bRisk =
        b.moderation?.policyViolation?.flagged || b.preTriage.hasLocalRisk ? 1 : 0;
      if (bRisk !== aRisk) return bRisk - aRisk;

      const aPending = a.status === "pending" ? 1 : 0;
      const bPending = b.status === "pending" ? 1 : 0;
      if (bPending !== aPending) return bPending - aPending;

      if (b.preTriage.priorityScore !== a.preTriage.priorityScore) {
        return b.preTriage.priorityScore - a.preTriage.priorityScore;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [enrichedReviews, filterTab, searchQuery, sortBy, eventLookup]);

  const scoreSingleReview = async (review) => {
    setErrorBanner("");
    setScoringIds((prev) => ({ ...prev, [review.id]: true }));
    const ev = eventLookup[review.eventId];
    try {
      const result = await moderateReviewWithGemini({
        comment: review.comment || `${review.rating}-star rating with no text.`,
        rating: review.rating,
        eventTitle: ev?.title || "Horizon Pass Event",
        eventCategory: ev?.category || "General",
      });
      updateReviewModeration(review.id, result);
      return result;
    } catch (err) {
      setErrorBanner(
        err.message || "Failed to score review with Gemini Decision 1.",
      );
      return null;
    } finally {
      setScoringIds((prev) => {
        const next = { ...prev };
        delete next[review.id];
        return next;
      });
    }
  };

  const handleScorePending = async () => {
    const targets = reviews.filter((r) => !r.moderation || r.status === "pending");
    if (targets.length === 0) return;

    setErrorBanner("");
    setIsBatchScoring(true);
    try {
      for (const review of targets) {
        const res = await scoreSingleReview(review);
        if (!res) break;
      }
    } finally {
      setIsBatchScoring(false);
    }
  };

  return (
    <section className="hp-mod-panel">
      <div className="hp-mod-header">
        <div>
          <span className="hp-section-kicker">
            Calibrated Moderation & Rubric Scoring
          </span>
          <h3 className="hp-mod-title">Community Review Triage</h3>
          <p className="text-muted small mb-0">
            Inspect pre-triage signals immediately, then run calibrated rubric
            scoring to verify policy safety, helpfulness, and placement actions.
          </p>
        </div>

        <div className="hp-mod-head-actions">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm hp-btn-icon"
            onClick={() => setShowRubricGuide((prev) => !prev)}
            aria-expanded={showRubricGuide}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>Scoring Rubric</span>
            {showRubricGuide ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="btn btn-primary hp-btn-icon"
            onClick={handleScorePending}
            disabled={isBatchScoring || reviews.length === 0}
          >
            {isBatchScoring ? (
              <>
                <Loader2 size={15} className="hp-spin" aria-hidden="true" />
                <span>Scoring queue...</span>
              </>
            ) : (
              <>
                <Scale size={15} aria-hidden="true" />
                <span>Score Pending ({summary.pending})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Moderation Overview KPI Strip */}
      <div className="hp-mod-summary-strip hp-tabular">
        <div className="hp-mod-kpi">
          <span className="hp-mod-kpi-label">Total reviews</span>
          <strong className="hp-mod-kpi-value">{summary.all}</strong>
        </div>
        <div className="hp-mod-kpi">
          <span className="hp-mod-kpi-label">Average rating</span>
          <strong className="hp-mod-kpi-value hp-inline-rating">
            <Star size={14} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
            {summary.avgRating > 0 ? summary.avgRating.toFixed(1) : "—"}
          </strong>
        </div>
        <div className="hp-mod-kpi">
          <span className="hp-mod-kpi-label">Pending triage</span>
          <strong className="hp-mod-kpi-value">{summary.pending}</strong>
        </div>
        <div className="hp-mod-kpi">
          <span className="hp-mod-kpi-label">Calibrated scored</span>
          <strong className="hp-mod-kpi-value">
            {summary.scored} / {summary.all}
          </strong>
        </div>
        <div className="hp-mod-kpi">
          <span className="hp-mod-kpi-label">Risk watch / flagged</span>
          <strong
            className={`hp-mod-kpi-value ${summary.flagged > 0 ? "is-danger" : ""}`}
          >
            {summary.flagged}
          </strong>
        </div>
      </div>

      {/* Collapsible Rubric Guide */}
      {showRubricGuide && (
        <div className="hp-mod-rubric-guide">
          <div className="hp-mod-rubric-col">
            <strong>Policy & Spam Safety</strong>
            <p className="mb-0">
              Flags off-platform links, ticket scalping handles, abusive text,
              and promotional spam with calibrated risk probability.
            </p>
          </div>
          <div className="hp-mod-rubric-col">
            <strong>Helpfulness & Detail (0–5)</strong>
            <p className="mb-0">
              Scores whether a review shares concrete details (seating, sound,
              room quality, timing) that help future buyers decide.
            </p>
          </div>
          <div className="hp-mod-rubric-col">
            <strong>Sentiment & Placement Action</strong>
            <p className="mb-0">
              Recommends one of four queue actions: Feature Review, Publish
              Standard, Hold for Review, or Reject / Hide Spam.
            </p>
          </div>
        </div>
      )}

      {/* Filter Tabs + Search & Sort Toolbar */}
      <div className="hp-mod-toolbar">
        <div className="hp-mod-filters" role="tablist">
          {[
            { id: "all", label: `All (${summary.all})` },
            { id: "pending", label: `Pending (${summary.pending})` },
            { id: "flagged", label: `Flagged (${summary.flagged})` },
            { id: "featured", label: `Featured (${summary.featured})` },
            { id: "hidden", label: `Hidden (${summary.hidden})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filterTab === tab.id}
              className={`hp-mini-tab hp-tabular ${filterTab === tab.id ? "active" : ""}`}
              onClick={() => setFilterTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="hp-mod-controls">
          <div className="hp-mod-search-wrap">
            <Search size={14} className="hp-mod-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="form-control form-control-sm hp-mod-search-input"
              placeholder="Search guest, listing, or comment..."
              value={searchQuery ?? ""}
              onChange={(e) => setSearchQuery(e.target.value ?? "")}
              aria-label="Search reviews"
            />
          </div>
          <select
            className="form-select form-select-sm hp-mod-sort"
            value={sortBy ?? "needs_attention"}
            onChange={(e) => setSortBy(e.target.value ?? "needs_attention")}
            aria-label="Sort reviews"
          >
            <option value="needs_attention">Sort: Needs attention</option>
            <option value="newest">Sort: Newest first</option>
            <option value="lowest_rated">Sort: Lowest rated</option>
            <option value="highest_rated">Sort: Highest rated</option>
          </select>
        </div>
      </div>

      {errorBanner && (
        <div className="hp-inline-notice is-error mb-3" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Reviews Queue */}
      {filteredReviews.length === 0 ? (
        <div className="hp-empty-panel py-4">
          <p className="text-muted mb-0">
            No reviews match the current queue filter.
          </p>
        </div>
      ) : (
        <div className="hp-mod-list">
          {filteredReviews.map((review) => {
            const ev = eventLookup[review.eventId];
            const mod = review.moderation;
            const pre = review.preTriage;
            const isScoring = Boolean(scoringIds[review.id]);
            const recommendedChoice = mod?.recommendedAction?.choice;

            return (
              <article
                key={review.id}
                className={`hp-mod-card ${
                  mod?.policyViolation?.flagged || pre.hasLocalRisk
                    ? "is-risk"
                    : ""
                }`}
              >
                <div className="hp-mod-card-top">
                  <div className="hp-mod-meta">
                    <strong>{review.authorName || `Guest ${review.userId}`}</strong>
                    <span aria-hidden="true">·</span>
                    <span>{ev?.title || `Event #${review.eventId}`}</span>
                    {ev?.category && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{ev.category}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="hp-inline-rating hp-tabular">
                      <Star
                        size={12}
                        fill="currentColor"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      {review.rating}.0
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`hp-mod-status status-${review.status}`}>
                      {review.status}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm hp-btn-icon"
                    onClick={() => scoreSingleReview(review)}
                    disabled={isScoring}
                  >
                    {isScoring ? (
                      <>
                        <Loader2 size={13} className="hp-spin" aria-hidden="true" />
                        <span>Scoring...</span>
                      </>
                    ) : (
                      <>
                        <Scale size={13} aria-hidden="true" />
                        <span>{mod ? "Re-score" : "Score Review"}</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="hp-mod-comment">
                  {review.comment || "No written comment."}
                </p>

                {mod ? (
                  <div className="hp-mod-scores hp-tabular">
                    <div className="hp-mod-metric">
                      <span className="hp-mod-metric-label">Policy Check</span>
                      <strong
                        className={`hp-mod-metric-val ${
                          mod.policyViolation?.flagged ? "is-danger" : "is-safe"
                        }`}
                      >
                        {mod.policyViolation?.flagged ? (
                          <ShieldAlert size={14} aria-hidden="true" />
                        ) : (
                          <ShieldCheck size={14} aria-hidden="true" />
                        )}
                        <span>
                          {mod.policyViolation?.flagged ? "Policy Risk" : "Clean"} (
                          {pct(mod.policyViolation?.probability)})
                        </span>
                      </strong>
                    </div>

                    <div className="hp-mod-metric">
                      <span className="hp-mod-metric-label">
                        Recommended Action
                      </span>
                      <strong className="hp-mod-metric-val">
                        {ACTION_LABELS[recommendedChoice] ||
                          recommendedChoice ||
                          "—"}{" "}
                        · {pct(mod.recommendedAction?.confidence)} conf
                      </strong>
                    </div>

                    <div className="hp-mod-metric">
                      <span className="hp-mod-metric-label">Primary Topic</span>
                      <strong className="hp-mod-metric-val">
                        {TOPIC_LABELS[mod.primaryTopic?.choice] ||
                          mod.primaryTopic?.choice ||
                          "—"}
                      </strong>
                    </div>

                    <div className="hp-mod-metric">
                      <span className="hp-mod-metric-label">
                        Helpfulness Rubric ({mod.helpfulness?.score?.toFixed(2)}{" "}
                        / {mod.helpfulness?.maxScore})
                      </span>
                      <div className="hp-rubric-bar">
                        <div
                          className="hp-rubric-fill"
                          style={{
                            width: `${Math.round(
                              (mod.helpfulness?.normalized ?? 0) * 100,
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="hp-mod-metric">
                      <span className="hp-mod-metric-label">
                        Sentiment Rubric ({mod.sentiment?.score?.toFixed(2)} /{" "}
                        {mod.sentiment?.maxScore})
                      </span>
                      <div className="hp-rubric-bar">
                        <div
                          className="hp-rubric-fill is-accent"
                          style={{
                            width: `${Math.round(
                              (mod.sentiment?.normalized ?? 0) * 100,
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="hp-mod-metric">
                      <span className="hp-mod-metric-label">
                        Actionable Detail
                      </span>
                      <strong className="hp-mod-metric-val">
                        {mod.actionableFeedback?.isActionable
                          ? "Yes"
                          : "Low detail"}{" "}
                        ({pct(mod.actionableFeedback?.probability)})
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div className="hp-mod-pretriage">
                    <div className="hp-mod-pretriage-grid hp-tabular">
                      <div className="hp-mod-metric">
                        <span className="hp-mod-metric-label">
                          Quick Safety Scan
                        </span>
                        <strong
                          className={`hp-mod-metric-val ${
                            pre.hasLocalRisk ? "is-danger" : "is-safe"
                          }`}
                        >
                          {pre.hasLocalRisk ? (
                            <ShieldAlert size={14} aria-hidden="true" />
                          ) : (
                            <ShieldCheck size={14} aria-hidden="true" />
                          )}
                          <span>
                            {pre.hasLocalRisk
                              ? pre.riskReasons.join(" · ")
                              : "No obvious spam patterns"}
                          </span>
                        </strong>
                      </div>

                      <div className="hp-mod-metric">
                        <span className="hp-mod-metric-label">
                          Content Depth
                        </span>
                        <strong className="hp-mod-metric-val">
                          {pre.detailLevel} · {pre.wordCount} words
                        </strong>
                      </div>

                      <div className="hp-mod-metric">
                        <span className="hp-mod-metric-label">
                          Triage Guidance
                        </span>
                        <strong className="hp-mod-metric-val">
                          {pre.quickGuidance}
                        </strong>
                      </div>
                    </div>

                    <div className="hp-mod-pretriage-foot">
                      <span className="text-muted small">
                        Awaiting calibrated rubric score (Policy · Action ·
                        Topic · Helpfulness 0–5 · Sentiment 0–5 · Actionable
                        Detail)
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary hp-btn-icon"
                        onClick={() => scoreSingleReview(review)}
                        disabled={isScoring}
                      >
                        {isScoring ? (
                          <>
                            <Loader2
                              size={13}
                              className="hp-spin"
                              aria-hidden="true"
                            />
                            <span>Scoring...</span>
                          </>
                        ) : (
                          <>
                            <Scale size={13} aria-hidden="true" />
                            <span>Run Calibrated Score</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="hp-mod-actions">
                  {recommendedChoice && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        setReviewStatus(
                          review.id,
                          mapChoiceToStatus(recommendedChoice),
                        )
                      }
                    >
                      Apply: {ACTION_LABELS[recommendedChoice]}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm hp-btn-icon"
                    onClick={() => setReviewStatus(review.id, "approved")}
                  >
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm hp-btn-icon"
                    onClick={() => setReviewStatus(review.id, "featured")}
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    <span>Feature</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm hp-btn-icon"
                    onClick={() => setReviewStatus(review.id, "hidden")}
                  >
                    <EyeOff size={13} aria-hidden="true" />
                    <span>Hide</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default ReviewModerationPanel;
