import { useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Tag,
  UtensilsCrossed,
} from "lucide-react";
import { findCoupon, calculateDiscount } from "../Data/mockCoupons";
import { getMenuForBooking } from "../Data/mockFoodMenu";
import { handleImageError } from "../Data/eventImages";
import PhotoAttribution from "../Components/Common/PhotoAttribution";
import { bookingsApi, paymentApi } from "../Services/Api";

const MERCHANT_UPI_ID = "9987645607@fam";
const MERCHANT_NAME = "Horizon Pass";
const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`,
    );
    if (existingScript) {
      existingScript.addEventListener("load", resolve, { once: true });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Could not load Razorpay Checkout.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load Razorpay Checkout."));
    document.body.appendChild(script);
  });
}

function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { bookingData } = location.state || {};

  const [currentStep, setCurrentStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [isProcessing, setIsProcessing] = useState(false);

  // Category-specific food & hospitality add-ons selected inline during Checkout Step 1
  const [selectedAddOns, setSelectedAddOns] = useState([]);

  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [errors, setErrors] = useState({});

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState(null);

  const addOnMenu = useMemo(
    () => getMenuForBooking(bookingData),
    [bookingData],
  );

  const ticketSubtotal = bookingData?.totalPrice ?? 0;
  const quantity = bookingData?.quantity ?? 0;

  const addOnsTotal = useMemo(
    () =>
      selectedAddOns.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      ),
    [selectedAddOns],
  );

  const subtotal = ticketSubtotal + addOnsTotal;
  const discount = calculateDiscount(appliedCoupon, subtotal, quantity);
  const finalTotal = Math.max(0, subtotal - discount);
  const currencySymbol = "₹";

  const booking = bookingData
    ? {
        ...bookingData,
        ticketSubtotal,
        addOnsTotal,
        totalPrice: finalTotal,
        discount,
        couponCode: appliedCoupon?.code ?? null,
        initialFoodOrder:
          selectedAddOns.length > 0
            ? {
                items: selectedAddOns,
                total: addOnsTotal,
                orderDate: new Date().toISOString(),
                status: "paid",
                paymentMethod,
              }
            : null,
      }
    : null;

  const upiQrUrl = useMemo(() => {
    if (paymentMethod === "upi" && finalTotal > 0) {
      const amount = finalTotal.toFixed(2);
      const upiString = `upi://pay?pa=${MERCHANT_UPI_ID}&pn=${encodeURIComponent(
        MERCHANT_NAME,
      )}&am=${amount}&cu=INR`;
      return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
        upiString,
      )}`;
    }
    return "";
  }, [paymentMethod, finalTotal]);

  const toggleAddOn = (item) => {
    setSelectedAddOns((prev) =>
      prev.some((a) => a.id === item.id)
        ? prev.filter((a) => a.id !== item.id)
        : [...prev, { ...item, quantity: 1 }],
    );
  };

  const updateAddOnQty = (itemId, nextQty) => {
    const safeQty = Number.isFinite(nextQty)
      ? Math.min(20, Math.max(1, nextQty))
      : 1;
    setSelectedAddOns((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, quantity: safeQty } : item,
      ),
    );
  };

  if (!bookingData) {
    return (
      <div className="checkout-error">
        <div className="error-content hp-empty-panel">
          <AlertCircle size={32} strokeWidth={1.5} className="hp-empty-icon" />
          <h3>No booking selected</h3>
          <p className="text-muted">
            Choose an event or getaway first to start checkout.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate("/")}
          >
            Explore Horizon Pass
          </button>
        </div>
      </div>
    );
  }

  const handleApplyCoupon = () => {
    const code = couponInput.trim();
    if (!code) return;

    const coupon = findCoupon(code);
    if (!coupon) {
      setAppliedCoupon(null);
      setCouponMessage({ type: "err", text: "That coupon code isn't valid." });
      return;
    }
    if (quantity < coupon.minTickets) {
      setAppliedCoupon(null);
      setCouponMessage({
        type: "err",
        text: `${coupon.code} requires at least ${coupon.minTickets} tickets.`,
      });
      return;
    }

    setAppliedCoupon(coupon);
    setCouponMessage({
      type: "ok",
      text: `${coupon.code} applied: ${coupon.description}.`,
    });
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage(null);
  };

  const validateCreditCard = () => {
    const newErrors = {};
    const cardNumberClean = cardNumber.replace(/\s+/g, "");

    if (!cardName.trim()) {
      newErrors.cardName = "Cardholder name is required";
    }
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

  const handleNextStep = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      let validationErrors = {};
      if (paymentMethod === "credit") {
        validationErrors = validateCreditCard();
      }

      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      setErrors({});
      setCurrentStep(3);
    }
  };

  const handlePayment = async () => {
    if (isProcessing) return;
    if (!agreedToTerms) {
      setErrors({
        terms: "Please accept the terms and cancellation policy to continue.",
      });
      return;
    }
    setErrors({});

    if (paymentMethod === "razorpay") {
      setIsProcessing(true);
      let serverBooking = null;
      let checkoutOpened = false;
      let paymentResponseReceived = false;

      const cancelUnpaidBooking = async (bookingId) => {
        try {
          await bookingsApi.cancel(bookingId);
        } catch (error) {
          setErrors({
            payment: `Could not release the reserved booking: ${error.message}`,
          });
        }
      };

      try {
        await loadRazorpayScript();
        serverBooking = await bookingsApi.create({
          eventId: bookingData.eventId,
          date: bookingData.date,
          time: bookingData.time,
          tier: bookingData.tier,
          seats: bookingData.seats || [],
          quantity: bookingData.quantity,
          couponCode: booking.couponCode,
          addOns: selectedAddOns.map(({ id, quantity: addOnQuantity }) => ({
            id,
            quantity: addOnQuantity,
          })),
        });

        const serverAmount = Number(serverBooking.totalPrice);
        if (!Number.isFinite(serverAmount) || serverAmount <= 0) {
          throw new Error("The server returned an invalid booking amount.");
        }
        if (Math.round(serverAmount * 100) !== Math.round(finalTotal * 100)) {
          await cancelUnpaidBooking(serverBooking.id);
          serverBooking = null;
          throw new Error(
            "The server checkout total differs from the displayed total. Please refresh and try again.",
          );
        }

        const order = await paymentApi.createOrder(
          serverAmount,
          serverBooking.id,
          "razorpay",
        );
        const checkout = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: "Horizon Pass",
          description: `${booking.title} · ${booking.quantity} ${
            booking.quantity === 1 ? "pass" : "passes"
          }`,
          order_id: order.orderId,
          handler: async (response) => {
            paymentResponseReceived = true;
            try {
              await paymentApi.confirm({
                paymentId: order.paymentId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              navigate("/payment-success", {
                state: {
                  bookingData: {
                    ...booking,
                    id: serverBooking.id,
                    eventId: bookingData.eventId,
                    totalPrice: serverAmount,
                    currency: "INR",
                  },
                  paymentId: order.paymentId,
                  persistedBookingId: serverBooking.id,
                },
              });
            } catch (error) {
              setErrors({
                payment: `Payment was received, but confirmation failed: ${error.message}`,
              });
            } finally {
              setIsProcessing(false);
            }
          },
          modal: {
            ondismiss: async () => {
              if (!paymentResponseReceived && serverBooking) {
                await cancelUnpaidBooking(serverBooking.id);
              }
              setIsProcessing(false);
            },
          },
          theme: { color: "#5b4bdb" },
        });
        checkout.open();
        checkoutOpened = true;
      } catch (error) {
        if (serverBooking && !checkoutOpened && !paymentResponseReceived) {
          await cancelUnpaidBooking(serverBooking.id);
        }
        setErrors({
          payment:
            error.status === 403
              ? "This booking is not authorized for the active account. Refresh the page and sign in again before paying."
              : error.message || "Unable to start Razorpay payment.",
        });
        setIsProcessing(false);
      }
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      navigate("/payment-success", {
        state: {
          bookingData: booking,
          paymentId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
      });
    }, 1200);
  };

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);
    setErrors({});
  };

  const steps = [
    { number: 1, label: "01", title: "Review & Add-Ons" },
    { number: 2, label: "02", title: "Payment" },
    { number: 3, label: "03", title: "Confirm" },
  ];

  const paymentLabel =
    paymentMethod === "razorpay"
      ? "Razorpay (Test)"
      : paymentMethod === "credit"
      ? "Credit / Debit Card"
      : "UPI Payment";

  return (
    <div className="checkout-page hp-checkout-page">
      <div className="hp-checkout-header">
        <div>
          <span className="hp-section-kicker">Horizon Pass Checkout</span>
          <h1>Complete your booking</h1>
        </div>

        {/* Guided 3-step Progress Rail */}
        <ol className="hp-step-rail" aria-label="Checkout progress">
          {steps.map((step, idx) => {
            const isComplete = currentStep > step.number;
            const isCurrent = currentStep === step.number;
            return (
              <li
                key={step.number}
                className={`hp-step-item ${isComplete ? "is-complete" : ""} ${
                  isCurrent ? "is-current" : ""
                }`}
              >
                <button
                  type="button"
                  className="hp-step-btn"
                  disabled={!isComplete}
                  onClick={() => isComplete && setCurrentStep(step.number)}
                >
                  <span className="hp-step-circle hp-tabular">
                    {isComplete ? (
                      <Check size={14} strokeWidth={2.4} />
                    ) : (
                      step.label
                    )}
                  </span>
                  <span className="hp-step-title">{step.title}</span>
                </button>
                {idx < steps.length - 1 && (
                  <span className="hp-step-connector" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="checkout-content">
        <div className="checkout-main">
          {/* Step 1: Order summary, Category Add-Ons, and Promo */}
          {currentStep === 1 && (
            <div className="checkout-card hp-checkout-card">
              <div className="hp-card-step-head">
                <span className="hp-step-tag hp-tabular">Step 1 of 3</span>
                <h2>Review your order & optional add-ons</h2>
              </div>

              <div className="order-summary">
                <div className="order-item">
                  <img
                    src={booking.imageUrl}
                    alt={booking.title}
                    className="order-image"
                    referrerPolicy="no-referrer"
                    onError={(e) =>
                      handleImageError(e, booking.title, booking.category)
                    }
                  />
                  <div className="order-details">
                    <h3>{booking.title}</h3>
                    <PhotoAttribution event={booking} />
                    <p className="order-meta">
                      {booking.venue} · {booking.date} · {booking.time}
                    </p>
                    <div className="order-specs hp-tabular">
                      <span className="spec-item">
                        <strong>Tier:</strong> {booking.tier}
                      </span>
                      <span className="spec-item">
                        <strong>Quantity:</strong> {booking.quantity}
                      </span>
                      {booking.seats?.length > 0 && (
                        <span className="spec-item">
                          <strong>Seats:</strong> {booking.seats.join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Category-Specific Food & Hospitality Add-Ons */}
                <div className="hp-checkout-addons">
                  <div className="hp-checkout-addons-head">
                    <div>
                      <span className="hp-section-kicker">
                        Optional · {addOnMenu.heading}
                      </span>
                      <h3 className="hp-checkout-addons-title">
                        <UtensilsCrossed
                          size={16}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <span>Pre-order food & experience add-ons</span>
                      </h3>
                      <p className="text-muted small mb-0">
                        {addOnMenu.subtitle}
                      </p>
                    </div>
                    {selectedAddOns.length > 0 && (
                      <span className="hp-addons-running hp-tabular">
                        +{currencySymbol}
                        {addOnsTotal.toFixed(2)} added
                      </span>
                    )}
                  </div>

                  <div className="hp-food-grid">
                    {addOnMenu.items.map((item) => {
                      const picked = selectedAddOns.find(
                        (a) => a.id === item.id,
                      );
                      const isChecked = Boolean(picked);
                      return (
                        <div
                          key={item.id}
                          className={`hp-food-card ${
                            isChecked ? "is-selected" : ""
                          }`}
                        >
                          <label className="hp-food-card-main">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleAddOn(item)}
                              className="form-check-input mt-0"
                            />
                            <div className="hp-food-info">
                              <span className="hp-food-cat">
                                {item.category}
                              </span>
                              <strong className="hp-food-name">
                                {item.name}
                              </strong>
                            </div>
                            <span className="hp-food-price hp-tabular">
                              {currencySymbol}
                              {item.price}
                            </span>
                          </label>

                          {picked && (
                            <div className="hp-food-qty">
                              <span className="small text-muted">Qty</span>
                              <div className="hp-food-stepper">
                                <button
                                  type="button"
                                  className="hp-stepper-btn"
                                  onClick={() =>
                                    updateAddOnQty(item.id, picked.quantity - 1)
                                  }
                                  aria-label={`Decrease ${item.name} quantity`}
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="hp-stepper-count hp-tabular">
                                  {picked.quantity}
                                </span>
                                <button
                                  type="button"
                                  className="hp-stepper-btn"
                                  onClick={() =>
                                    updateAddOnQty(item.id, picked.quantity + 1)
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
                </div>

                <div className="coupon-box">
                  <label
                    className="form-label hp-coupon-label"
                    htmlFor="coupon"
                  >
                    <Tag size={14} strokeWidth={1.8} aria-hidden="true" />
                    <span>Promo code</span>
                  </label>
                  <div className="coupon-row">
                    <input
                      id="coupon"
                      type="text"
                      className="form-control"
                      placeholder="Try HORIZON10, SAVE5 or GROUP20"
                      value={couponInput ?? ""}
                      onChange={(e) => setCouponInput(e.target.value ?? "")}
                      disabled={!!appliedCoupon}
                    />
                    {appliedCoupon ? (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={handleRemoveCoupon}
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={handleApplyCoupon}
                      >
                        Apply
                      </button>
                    )}
                  </div>
                  {couponMessage && (
                    <p className={`coupon-message ${couponMessage.type}`}>
                      {couponMessage.text}
                    </p>
                  )}
                </div>

                <div className="order-breakdown hp-tabular">
                  <div className="breakdown-row">
                    <span>
                      Passes ({quantity}× {booking.tier})
                    </span>
                    <span>{currencySymbol}{ticketSubtotal.toFixed(2)}</span>
                  </div>
                  {addOnsTotal > 0 && (
                    <div className="breakdown-row">
                      <span>
                        {addOnMenu.heading} ({selectedAddOns.length})
                      </span>
                      <span>{currencySymbol}{addOnsTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {discount > 0 && (
                    <div className="breakdown-row discount">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span>−{currencySymbol}{discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="breakdown-row">
                    <span>Service fee</span>
                    <span>{currencySymbol}0.00</span>
                  </div>
                  <div className="breakdown-row total">
                    <strong>Total</strong>
                    <strong className="total-amount">
                      {currencySymbol}{finalTotal.toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="checkout-actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate(-1)}
                >
                  <ArrowLeft size={15} className="me-1" aria-hidden="true" />
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleNextStep}
                >
                  Continue to payment
                  <ArrowRight size={15} className="ms-1" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Payment */}
          {currentStep === 2 && (
            <div className="checkout-card hp-checkout-card">
              <div className="hp-card-step-head">
                <span className="hp-step-tag hp-tabular">Step 2 of 3</span>
                <h2>Choose payment method</h2>
              </div>

              <div className="payment-methods">
                <div
                  role="button"
                  tabIndex={0}
                  className={`payment-method ${
                    paymentMethod === "razorpay" ? "active" : ""
                  }`}
                  onClick={() => handlePaymentMethodChange("razorpay")}
                  onKeyDown={(e) =>
                    e.key === "Enter" && handlePaymentMethodChange("razorpay")
                  }
                >
                  <div className="payment-icon hp-pay-icon">
                    <CreditCard size={20} strokeWidth={1.8} />
                  </div>
                  <div className="payment-info">
                    <strong>Razorpay</strong>
                    <p className="text-muted mb-0">
                      Secure card, UPI, and wallet checkout · Test mode
                    </p>
                  </div>
                  <div className="payment-radio">
                    <input
                      type="radio"
                      name="payment"
                      value="razorpay"
                      checked={paymentMethod === "razorpay"}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handlePaymentMethodChange("razorpay")}
                      aria-label="Razorpay test payment"
                    />
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  className={`payment-method ${
                    paymentMethod === "credit" ? "active" : ""
                  }`}
                  onClick={() => handlePaymentMethodChange("credit")}
                  onKeyDown={(e) =>
                    e.key === "Enter" && handlePaymentMethodChange("credit")
                  }
                >
                  <div className="payment-icon hp-pay-icon">
                    <CreditCard size={20} strokeWidth={1.8} />
                  </div>
                  <div className="payment-info">
                    <strong>Credit / Debit Card</strong>
                    <p className="text-muted mb-0">
                      Visa, Mastercard, or Amex
                    </p>
                  </div>
                  <div className="payment-radio">
                    <input
                      type="radio"
                      name="payment"
                      value="credit"
                      checked={paymentMethod === "credit"}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handlePaymentMethodChange("credit")}
                      aria-label="Credit or debit card"
                    />
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  className={`payment-method ${
                    paymentMethod === "upi" ? "active" : ""
                  }`}
                  onClick={() => handlePaymentMethodChange("upi")}
                  onKeyDown={(e) =>
                    e.key === "Enter" && handlePaymentMethodChange("upi")
                  }
                >
                  <div className="payment-icon hp-pay-icon">
                    <Smartphone size={20} strokeWidth={1.8} />
                  </div>
                  <div className="payment-info">
                    <strong>UPI Payment</strong>
                    <p className="text-muted mb-0">
                      Scan QR code with any UPI app
                    </p>
                  </div>
                  <div className="payment-radio">
                    <input
                      type="radio"
                      name="payment"
                      value="upi"
                      checked={paymentMethod === "upi"}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handlePaymentMethodChange("upi")}
                      aria-label="UPI payment"
                    />
                  </div>
                </div>

              </div>

              {paymentMethod === "credit" && (
                <div className="card-details">
                  <h3>Card details</h3>
                  <div className="form-group">
                    <label>Cardholder name</label>
                    <input
                      type="text"
                      className={`form-control ${
                        errors.cardName ? "is-invalid" : ""
                      }`}
                      placeholder="Full name as printed on card"
                      value={cardName ?? ""}
                      onChange={(e) => setCardName(e.target.value ?? "")}
                    />
                    {errors.cardName && (
                      <div className="invalid-feedback">{errors.cardName}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label>Card number</label>
                    <input
                      type="text"
                      className={`form-control hp-tabular ${
                        errors.cardNumber ? "is-invalid" : ""
                      }`}
                      placeholder="1234 5678 9012 3456"
                      value={cardNumber ?? ""}
                      onChange={(e) => {
                        const value = (e.target.value ?? "")
                          .replace(/\s/g, "")
                          .replace(/(.{4})/g, "$1 ")
                          .trim();
                        setCardNumber(value);
                      }}
                      maxLength="19"
                    />
                    {errors.cardNumber && (
                      <div className="invalid-feedback">
                        {errors.cardNumber}
                      </div>
                    )}
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Expiry date</label>
                      <input
                        type="text"
                        className={`form-control hp-tabular ${
                          errors.expiry ? "is-invalid" : ""
                        }`}
                        placeholder="MM/YY"
                        value={expiry ?? ""}
                        onChange={(e) => {
                          const value = (e.target.value ?? "").replace(
                            /\D/g,
                            "",
                          );
                          if (value.length >= 2) {
                            setExpiry(
                              value.slice(0, 2) + "/" + value.slice(2, 4),
                            );
                          } else {
                            setExpiry(value);
                          }
                        }}
                        maxLength="5"
                      />
                      {errors.expiry && (
                        <div className="invalid-feedback">{errors.expiry}</div>
                      )}
                    </div>
                    <div className="form-group">
                      <label>CVV</label>
                      <input
                        type="password"
                        className={`form-control hp-tabular ${
                          errors.cvv ? "is-invalid" : ""
                        }`}
                        placeholder="123"
                        value={cvv ?? ""}
                        onChange={(e) =>
                          setCvv((e.target.value ?? "").replace(/\D/g, ""))
                        }
                        maxLength="3"
                      />
                      {errors.cvv && (
                        <div className="invalid-feedback">{errors.cvv}</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === "upi" && (
                <div className="upi-details">
                  <h3>Scan to pay</h3>
                  <div className="qr-container">
                    <img
                      src={upiQrUrl}
                      alt="UPI QR code"
                      className="qr-code"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="upi-info hp-tabular">
                    <p>
                      <strong>Merchant UPI ID:</strong> {MERCHANT_UPI_ID}
                    </p>
                    <p>
                      <strong>Amount:</strong> {currencySymbol}
                      {finalTotal.toFixed(2)}
                    </p>
                  </div>
                </div>
              )}

              {paymentMethod === "razorpay" && (
                <div className="alert alert-info mb-0">
                  Razorpay opens its secure checkout in test mode. Your
                  payment is confirmed by the backend after signature
                  verification. The amount must match the server-verified
                  ticket total; coupon and add-on adjustments are not yet
                  supported by the payment backend.
                </div>
              )}

              <div className="checkout-actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setCurrentStep(1)}
                >
                  <ArrowLeft size={15} className="me-1" aria-hidden="true" />
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleNextStep}
                >
                  Review & confirm
                  <ArrowRight size={15} className="ms-1" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Confirm */}
          {currentStep === 3 && (
            <div className="checkout-card hp-checkout-card">
              <div className="hp-card-step-head">
                <span className="hp-step-tag hp-tabular">Step 3 of 3</span>
                <h2>Confirm and issue pass</h2>
              </div>

              <div className="order-confirmation hp-tabular">
                <div className="confirm-item">
                  <span className="confirm-label">Experience</span>
                  <span className="confirm-value">{booking.title}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">Venue</span>
                  <span className="confirm-value">{booking.venue}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">Date & time</span>
                  <span className="confirm-value">
                    {booking.date} · {booking.time}
                  </span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">Tier</span>
                  <span className="confirm-value">{booking.tier}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">Quantity</span>
                  <span className="confirm-value">
                    {booking.quantity}{" "}
                    {booking.quantity === 1 ? "pass" : "passes"}
                  </span>
                </div>
                {booking.seats?.length > 0 && (
                  <div className="confirm-item">
                    <span className="confirm-label">Seats</span>
                    <span className="confirm-value">
                      {booking.seats.join(", ")}
                    </span>
                  </div>
                )}
                {selectedAddOns.length > 0 && (
                  <div className="confirm-item">
                    <span className="confirm-label">{addOnMenu.heading}</span>
                    <span className="confirm-value">
                      {selectedAddOns
                        .map((a) => `${a.quantity}× ${a.name}`)
                        .join(", ")}{" "}
                      ({currencySymbol}{addOnsTotal.toFixed(2)})
                    </span>
                  </div>
                )}
                {discount > 0 && (
                  <div className="confirm-item">
                    <span className="confirm-label">
                      Discount ({appliedCoupon.code})
                    </span>
                    <span className="confirm-value">
                      −{currencySymbol}{discount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="confirm-item">
                  <span className="confirm-label">Payment method</span>
                  <span className="confirm-value">{paymentLabel}</span>
                </div>
                <div className="confirm-item total">
                  <span className="confirm-label">Total due</span>
                  <span className="confirm-value total-amount">
                    {currencySymbol}{finalTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="terms-checkbox">
                <label className="form-check">
                  <input
                    type="checkbox"
                    checked={Boolean(agreedToTerms)}
                    onChange={(e) => {
                      setAgreedToTerms(e.target.checked);
                      if (e.target.checked) setErrors({});
                    }}
                  />
                  <span className="form-check-label">
                    I agree to the Horizon Pass Terms & Conditions and
                    Cancellation Policy.
                  </span>
                </label>
                {errors.terms && (
                  <p className="hp-inline-notice is-error mt-2 mb-0">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.terms}</span>
                  </p>
                )}
              </div>
              {errors.payment && (
                <p className="hp-inline-notice is-error mt-2 mb-0">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{errors.payment}</span>
                </p>
              )}

              <div className="checkout-actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setCurrentStep(2)}
                >
                  <ArrowLeft size={15} className="me-1" aria-hidden="true" />
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={handlePayment}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Processing...
                    </>
                  ) : (
                    `Confirm & Pay ${currencySymbol}${finalTotal.toFixed(2)}`
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Order Summary Sidebar */}
        <aside className="checkout-sidebar">
          <div className="sidebar-card">
            <h3>Order summary</h3>
            <div className="sidebar-item">
              <img
                src={booking.imageUrl}
                alt={booking.title}
                className="sidebar-image"
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleImageError(e, booking.title, booking.category)
                }
              />
              <div className="sidebar-details">
                <strong>{booking.title}</strong>
                <PhotoAttribution event={booking} />
                <p className="text-muted mb-0">{booking.venue}</p>
              </div>
            </div>
            <div className="sidebar-breakdown hp-tabular">
              <div className="breakdown-row">
                <span>
                  {booking.quantity}× {booking.tier}
                </span>
                <span>{currencySymbol}{ticketSubtotal.toFixed(2)}</span>
              </div>
              {addOnsTotal > 0 && (
                <div className="breakdown-row">
                  <span>Add-Ons ({selectedAddOns.length})</span>
                  <span>{currencySymbol}{addOnsTotal.toFixed(2)}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="breakdown-row discount">
                  <span>Discount</span>
                  <span>−{currencySymbol}{discount.toFixed(2)}</span>
                </div>
              )}
              <div className="breakdown-row">
                <span>Service fee</span>
                <span>{currencySymbol}0.00</span>
              </div>
              <div className="breakdown-row total">
                <strong>Total</strong>
                <strong>{currencySymbol}{finalTotal.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div className="sidebar-card security-info">
            <h4 className="hp-security-title">
              <ShieldCheck size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>Protected checkout</span>
            </h4>
            <p className="text-muted mb-0">
              Your passes are issued immediately upon confirmation and stay
              accessible anytime in your Profile.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Checkout;