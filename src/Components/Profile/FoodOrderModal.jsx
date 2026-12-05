import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  CreditCard,
  Minus,
  Plus,
  Smartphone,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import { useBookings } from "../../Context/BookingContext";
import { useEvents } from "../../Context/EventContext";
import { useToast } from "../../Context/ToastContext";
import { getMenuForBooking } from "../../Data/mockFoodMenu";
import { useModalBehavior } from "../../Utils/useModalBehavior";

const MERCHANT_UPI_ID = "9987645607@fam";
const MERCHANT_NAME = "Horizon Pass Food Order";

function FoodOrderModal({ bookingId, booking: bookingProp, onClose }) {
  const { state: bookingState, dispatch } = useBookings();
  const { state: eventState } = useEvents();
  const { showToast } = useToast();

  const [selectedItems, setSelectedItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("credit");
  const [isPaying, setIsPaying] = useState(false);
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState({});
  const payTimerRef = useRef(null);

  useModalBehavior(onClose, { disabled: isPaying });

  useEffect(() => {
    return () => {
      if (payTimerRef.current) clearTimeout(payTimerRef.current);
    };
  }, []);

  const booking = useMemo(() => {
    const found =
      bookingProp || bookingState.bookings.find((b) => b.id === bookingId);
    if (!found) return null;
    const matchedEvent = eventState.events.find((e) => e.id === found.eventId);
    return {
      ...found,
      category: found.category || matchedEvent?.category || "Movies",
      title: found.title || matchedEvent?.title || "",
      description: found.description || matchedEvent?.description || "",
      venue: found.venue || matchedEvent?.venue || "",
    };
  }, [bookingProp, bookingState.bookings, bookingId, eventState.events]);

  const menu = useMemo(() => getMenuForBooking(booking), [booking]);

  const selectedById = useMemo(
    () => new Map(selectedItems.map((i) => [i.id, i])),
    [selectedItems],
  );

  const total = useMemo(
    () =>
      selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems],
  );

  const upiQrUrl = useMemo(() => {
    if (paymentMethod !== "upi" || total <= 0) return "";
    const amount = total.toFixed(2);
    const upiString = `upi://pay?pa=${MERCHANT_UPI_ID}&pn=${encodeURIComponent(
      MERCHANT_NAME,
    )}&am=${amount}&cu=INR`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
      upiString,
    )}`;
  }, [paymentMethod, total]);

  const toggleItem = (item) => {
    setErrors((prev) => ({ ...prev, items: undefined }));
    setSelectedItems((prev) =>
      prev.some((i) => i.id === item.id)
        ? prev.filter((i) => i.id !== item.id)
        : [...prev, { ...item, quantity: 1 }],
    );
  };

  const updateQuantity = (itemId, quantity) => {
    const safeQuantity = Number.isFinite(quantity)
      ? Math.min(20, Math.max(1, quantity))
      : 1;
    setSelectedItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, quantity: safeQuantity } : item,
      ),
    );
  };

  const validateCreditCard = () => {
    const newErrors = {};
    const cardNumberClean = cardNumber.replace(/\s+/g, "");
    if (!/^\d{16}$/.test(cardNumberClean)) {
      newErrors.cardNumber = "Card number must be 16 digits";
    }

    const expiryRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;
    if (!expiryRegex.test(expiry)) {
      newErrors.expiry = "Expiry must be MM/YY";
    } else {
      const [month, year] = expiry.split("/");
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear() % 100;
      const currentMonth = currentDate.getMonth() + 1;
      if (
        parseInt(year, 10) < currentYear ||
        (parseInt(year, 10) === currentYear &&
          parseInt(month, 10) < currentMonth)
      ) {
        newErrors.expiry = "Card is expired";
      }
    }

    if (!/^\d{3}$/.test(cvv)) {
      newErrors.cvv = "CVV must be 3 digits";
    }

    return newErrors;
  };

  const handleSafeClose = () => {
    if (isPaying) return;
    onClose();
  };

  const handlePlaceOrder = () => {
    if (selectedItems.length === 0) {
      setErrors({
        items: "Select at least one item from the menu to continue.",
      });
      return;
    }

    if (isPaying) return;

    if (paymentMethod === "credit") {
      const validationErrors = validateCreditCard();
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }
    }

    setErrors({});
    setIsPaying(true);

    const itemsSnapshot = selectedItems;
    const totalSnapshot = total;
    const methodSnapshot = paymentMethod;

    payTimerRef.current = setTimeout(() => {
      payTimerRef.current = null;
      const foodOrder = {
        items: itemsSnapshot,
        total: totalSnapshot,
        orderDate: new Date().toISOString(),
        status: "paid",
        paymentMethod: methodSnapshot,
      };
      dispatch({
        type: "ADD_FOOD_ORDER",
        payload: { bookingId, foodOrder },
      });
      setIsPaying(false);
      showToast(
        `Add-on order confirmed ($${totalSnapshot.toFixed(2)}).`,
        "success",
      );
      onClose();
    }, 800);
  };

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);
    setErrors({});
  };

  return createPortal(
    <div
      className="hp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-food-modal-title"
      onClick={handleSafeClose}
    >
      <div className="hp-modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="hp-modal-head">
          <div>
            <span className="hp-section-kicker">
              {booking?.category || "Booking Add-Ons"}
              {booking?.title ? ` · ${booking.title}` : ""}
            </span>
            <h3 id="hp-food-modal-title" className="hp-modal-title">
              <UtensilsCrossed size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{menu.heading}</span>
            </h3>
            <p className="text-muted small mb-0">{menu.subtitle}</p>
          </div>
          <button
            type="button"
            className="hp-icon-btn"
            onClick={handleSafeClose}
            disabled={isPaying}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="hp-modal-body">
          <div className="hp-food-grid">
            {menu.items.map((item) => {
              const selectedItem = selectedById.get(item.id);
              const isChecked = Boolean(selectedItem);
              return (
                <div
                  key={item.id}
                  className={`hp-food-card ${isChecked ? "is-selected" : ""}`}
                >
                  <label className="hp-food-card-main">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleItem(item)}
                      className="form-check-input mt-0"
                    />
                    <div className="hp-food-info">
                      <span className="hp-food-cat">{item.category}</span>
                      <strong className="hp-food-name">{item.name}</strong>
                    </div>
                    <span className="hp-food-price hp-tabular">
                      ${item.price}
                    </span>
                  </label>

                  {selectedItem && (
                    <div className="hp-food-qty">
                      <span className="small text-muted">Qty</span>
                      <div className="hp-food-stepper">
                        <button
                          type="button"
                          className="hp-stepper-btn"
                          onClick={() =>
                            updateQuantity(item.id, selectedItem.quantity - 1)
                          }
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          <Minus size={13} />
                        </button>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={selectedItem.quantity ?? 1}
                          onChange={(e) => {
                            const parsed = parseInt(e.target.value, 10);
                            updateQuantity(
                              item.id,
                              Number.isNaN(parsed) ? 1 : parsed,
                            );
                          }}
                          className="hp-stepper-input hp-tabular"
                          aria-label={`${item.name} quantity`}
                        />
                        <button
                          type="button"
                          className="hp-stepper-btn"
                          onClick={() =>
                            updateQuantity(item.id, selectedItem.quantity + 1)
                          }
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {errors.items && (
            <div className="hp-inline-notice is-error mt-3" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{errors.items}</span>
            </div>
          )}

          <div className="hp-food-payment">
            <h4 className="hp-subheading mb-2">Payment method</h4>
            <div className="hp-food-pay-tabs">
              {[
                { id: "credit", label: "Card", icon: CreditCard },
                { id: "upi", label: "UPI QR", icon: Smartphone },
                { id: "paypal", label: "PayPal", icon: Wallet },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`hp-food-pay-option ${active ? "active" : ""}`}
                  >
                    <input
                      type="radio"
                      name="foodPayment"
                      value={opt.id}
                      checked={active}
                      onChange={(e) =>
                        handlePaymentMethodChange(e.target.value)
                      }
                      className="visually-hidden"
                    />
                    <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>

            {paymentMethod === "credit" && (
              <div className="hp-food-card-inputs">
                <div>
                  <input
                    className={`form-control hp-tabular ${
                      errors.cardNumber ? "is-invalid" : ""
                    }`}
                    placeholder="Card Number (16 digits)"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                  />
                  {errors.cardNumber && (
                    <div className="invalid-feedback">{errors.cardNumber}</div>
                  )}
                </div>
                <div className="hp-food-card-row">
                  <div>
                    <input
                      className={`form-control hp-tabular ${
                        errors.expiry ? "is-invalid" : ""
                      }`}
                      placeholder="MM/YY"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                    />
                    {errors.expiry && (
                      <div className="invalid-feedback">{errors.expiry}</div>
                    )}
                  </div>
                  <div>
                    <input
                      type="password"
                      className={`form-control hp-tabular ${
                        errors.cvv ? "is-invalid" : ""
                      }`}
                      placeholder="CVV"
                      maxLength="3"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                    />
                    {errors.cvv && (
                      <div className="invalid-feedback">{errors.cvv}</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === "upi" && (
              <div className="hp-food-upi">
                {upiQrUrl ? (
                  <>
                    <img
                      src={upiQrUrl}
                      alt="UPI QR Code"
                      className="hp-food-qr"
                      referrerPolicy="no-referrer"
                    />
                    <p className="small mb-0 hp-tabular">
                      UPI ID: <strong>{MERCHANT_UPI_ID}</strong> · $
                      {total.toFixed(2)}
                    </p>
                  </>
                ) : (
                  <p className="text-muted small mb-0">
                    Select one or more items above to generate a UPI QR code.
                  </p>
                )}
              </div>
            )}

            {paymentMethod === "paypal" && (
              <p className="text-muted small mt-2 mb-0">
                Your order will be authorized securely with your linked PayPal
                account.
              </p>
            )}
          </div>
        </div>

        <div className="hp-modal-footer">
          <div className="hp-modal-total hp-tabular">
            <span className="text-muted small">Order total</span>
            <strong>${total.toFixed(2)}</strong>
          </div>
          <div className="hp-modal-actions">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={handleSafeClose}
              disabled={isPaying}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handlePlaceOrder}
              disabled={isPaying}
            >
              {isPaying ? "Processing..." : `Confirm · $${total.toFixed(2)}`}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default FoodOrderModal;