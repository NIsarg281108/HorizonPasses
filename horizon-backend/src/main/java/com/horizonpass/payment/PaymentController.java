package com.horizonpass.payment;

import com.horizonpass.user.User;
import com.horizonpass.booking.Booking;
import com.horizonpass.booking.BookingRepository;
import com.horizonpass.booking.BookingService;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.Objects;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.MessageDigest;

@RestController
@RequestMapping("/api/payment")
public class PaymentController {

    private final PaymentRepository paymentRepo;
    private final BookingRepository bookingRepo;
    private final BookingService bookingService;
    private final FoodOrderService foodOrderService;

    @Value("${razorpay.key.id}")
    private String keyId;

    @Value("${razorpay.key.secret}")
    private String keySecret;

    public PaymentController(
            PaymentRepository paymentRepo,
            BookingRepository bookingRepo,
            BookingService bookingService,
            FoodOrderService foodOrderService
    ) {
        this.paymentRepo = paymentRepo;
        this.bookingRepo = bookingRepo;
        this.bookingService = bookingService;
        this.foodOrderService = foodOrderService;
    }

    public record CreateOrderRequest(BigDecimal amount, Long bookingId, String method) {}
    public record CreateFoodOrderRequest(
            Long bookingId,
            List<BookingService.AddOnSelection> addOns
    ) {}

    public record ConfirmPaymentRequest(
            String razorpayOrderId,
            String razorpayPaymentId,
            String razorpaySignature,
            Long paymentId
    ) {}

    @PostMapping("/create-order")
    public Map<String, Object> createOrder(
            @RequestBody CreateOrderRequest req,
            Authentication auth
    ) throws Exception {
        if (req == null || req.bookingId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking is required");
        }
        User user = (User) auth.getPrincipal();
        Long bookingId = Objects.requireNonNull(req.bookingId());
        Booking booking = bookingRepo.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!booking.getUser().getId().equals(user.getId()) && !"admin".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your booking");
        }
        if ("cancelled".equalsIgnoreCase(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cancelled booking cannot be paid");
        }
        if (booking.getEvent() == null
                || booking.getEvent().getPrice() == null
                || booking.getEvent().getPrice().compareTo(BigDecimal.ZERO) <= 0
                || booking.getQuantity() == null
                || booking.getQuantity() < 1
                || booking.getTotalPrice() == null
                || booking.getTotalPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking amount is invalid");
        }
        if (req.amount() == null
                || req.amount().compareTo(BigDecimal.ZERO) <= 0
                || req.amount().scale() > 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid amount");
        }

        BigDecimal expectedAmount = booking.getTotalPrice().setScale(2, RoundingMode.HALF_UP);
        if (req.amount().compareTo(expectedAmount) != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount does not match booking");
        }

        return createRazorpayOrder(req.amount(), bookingId, user, req.method(), "booking", null);
    }

    @PostMapping("/food-order/create-order")
    public Map<String, Object> createFoodOrder(
            @RequestBody CreateFoodOrderRequest req,
            Authentication auth
    ) throws Exception {
        if (req == null || req.bookingId() == null || req.addOns() == null || req.addOns().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking and add-ons are required");
        }

        User user = (User) auth.getPrincipal();
        Long bookingId = Objects.requireNonNull(req.bookingId());
        Booking booking = bookingRepo.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!booking.getUser().getId().equals(user.getId()) && !"admin".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your booking");
        }
        if ("cancelled".equalsIgnoreCase(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cancelled booking cannot have add-ons");
        }
        if (booking.getEvent() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking event is unavailable");
        }

        BookingService.AddOnPricing pricing = bookingService.priceAddOns(booking.getEvent(), req.addOns());
        return createRazorpayOrder(
                pricing.total(),
                bookingId,
                user,
                "razorpay",
                "food_order",
                pricing.items()
        );
    }

    private Map<String, Object> createRazorpayOrder(
            BigDecimal amount,
            Long bookingId,
            User user,
            String requestedMethod,
            String purpose,
            List<BookingService.PricedAddOn> foodItems
    ) throws Exception {
        if (amount == null
                || amount.compareTo(BigDecimal.ZERO) <= 0
                || amount.scale() > 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid amount");
        }

        BigDecimal paiseValue = amount.movePointRight(2);
        if (paiseValue.stripTrailingZeros().scale() > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount supports at most two decimal places");
        }
        long amountPaise;
        try {
            amountPaise = paiseValue.longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid amount precision");
        }
        if (amountPaise < 100 || amountPaise > 100_000_000L) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount is outside Razorpay limits");
        }
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay test keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your Windows user environment, then restart the launcher."
            );
        }
        String method = requestedMethod == null ? "razorpay" : requestedMethod.trim();
        if (method.isEmpty() || method.length() > 30 || !method.matches("[A-Za-z0-9_-]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payment method");
        }

        RazorpayClient client = new RazorpayClient(keyId, keySecret);
        JSONObject orderRequest = new JSONObject();
        orderRequest.put("amount", amountPaise);
        orderRequest.put("currency", "INR");
        orderRequest.put("receipt", "txn_" + System.currentTimeMillis());

        Order order = client.orders.create(orderRequest);
        String orderId = order.get("id");
        if (orderId == null || !orderId.matches("[A-Za-z0-9_-]{1,100}")) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Razorpay order response");
        }

        Payment payment = new Payment();
        payment.setUserId(user.getId());
        payment.setBookingId(bookingId);
        payment.setAmount(amount);
        payment.setCurrency("INR");
        payment.setMethod(method);
        payment.setPurpose(purpose);
        payment.setStatus("pending");
        payment.setRazorpayOrderId(orderId);
        if ("food_order".equals(purpose)) {
            payment = foodOrderService.createPendingOrder(payment, foodItems);
        } else {
            payment = paymentRepo.save(payment);
        }

        return Map.of(
                "paymentId", payment.getId(),
                "orderId", orderId,
                "amount", amountPaise,
                "currency", "INR",
                "keyId", keyId
        );
    }

    @PostMapping("/confirm")
    @Transactional
    public Payment confirm(@RequestBody ConfirmPaymentRequest req, Authentication auth) {
        if (req == null
                || req.paymentId() == null
                || isBlank(req.razorpayOrderId())
                || isBlank(req.razorpayPaymentId())
                || isBlank(req.razorpaySignature())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed payment confirmation");
        }
        if (!req.razorpayOrderId().matches("[A-Za-z0-9_-]{1,100}")
                || !req.razorpayPaymentId().matches("[A-Za-z0-9_-]{1,100}")
                || !req.razorpaySignature().matches("[A-Fa-f0-9]{64}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed Razorpay fields");
        }
        if (keySecret == null || keySecret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay test keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your Windows user environment, then restart the launcher."
            );
        }

        User user = (User) auth.getPrincipal();
        Long paymentId = Objects.requireNonNull(req.paymentId());
        Payment payment = paymentRepo.findById(paymentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found"));

        if (!payment.getUserId().equals(user.getId()) && !"admin".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your payment");
        }
        if ("paid".equalsIgnoreCase(payment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Payment already confirmed");
        }
        if (!req.razorpayOrderId().equals(payment.getRazorpayOrderId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay order does not match payment");
        }
        if (payment.getBookingId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment has no associated booking");
        }
        Long bookingId = Objects.requireNonNull(payment.getBookingId());
        Booking booking = bookingRepo.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if ("cancelled".equalsIgnoreCase(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Booking was cancelled");
        }

        String payload = req.razorpayOrderId().trim() + "|" + req.razorpayPaymentId().trim();
        String expectedSignature = hmacSha256(keySecret, payload);
        if (!MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                req.razorpaySignature().trim().toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay signature");
        }

        payment.setRazorpayPaymentId(req.razorpayPaymentId());
        payment.setRazorpaySignature(req.razorpaySignature());
        payment.setStatus("paid");
        payment.setUpdatedAt(LocalDateTime.now());
        if ("food_order".equalsIgnoreCase(payment.getPurpose())) {
            foodOrderService.markPaid(payment.getId());
        } else {
            booking.setStatus("confirmed");
        }
        return paymentRepo.save(payment);
    }

    private static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private static String hmacSha256(String secret, String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                hex.append(String.format("%02x", b & 0xff));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to verify Razorpay signature", ex);
        }
    }

    @GetMapping("/my")
    public java.util.List<Payment> myPayments(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return paymentRepo.findByUserIdOrderByCreatedAtDesc(user.getId());
    }
}
