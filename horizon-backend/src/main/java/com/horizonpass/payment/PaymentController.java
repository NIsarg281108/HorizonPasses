package com.horizonpass.payment;

import com.horizonpass.user.User;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
public class PaymentController {

    private final PaymentRepository paymentRepo;

    @Value("${razorpay.key.id}")
    private String keyId;

    @Value("${razorpay.key.secret}")
    private String keySecret;

    public PaymentController(PaymentRepository paymentRepo) {
        this.paymentRepo = paymentRepo;
    }

    public record CreateOrderRequest(BigDecimal amount, Long bookingId, String method) {}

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
        User user = (User) auth.getPrincipal();
        if (req.amount() == null || req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid amount");
        }

        int amountPaise = req.amount().multiply(BigDecimal.valueOf(100)).intValue();

        RazorpayClient client = new RazorpayClient(keyId, keySecret);
        JSONObject orderRequest = new JSONObject();
        orderRequest.put("amount", amountPaise);
        orderRequest.put("currency", "INR");
        orderRequest.put("receipt", "txn_" + System.currentTimeMillis());

        Order order = client.orders.create(orderRequest);
        String orderId = order.get("id");

        Payment payment = new Payment();
        payment.setUserId(user.getId());
        payment.setBookingId(req.bookingId());
        payment.setAmount(req.amount());
        payment.setCurrency("INR");
        payment.setMethod(req.method() != null ? req.method() : "razorpay");
        payment.setStatus("pending");
        payment.setRazorpayOrderId(orderId);
        payment = paymentRepo.save(payment);

        return Map.of(
                "paymentId", payment.getId(),
                "orderId", orderId,
                "amount", amountPaise,
                "currency", "INR",
                "keyId", keyId
        );
    }

    @PostMapping("/confirm")
    public Payment confirm(@RequestBody ConfirmPaymentRequest req, Authentication auth) {
        User user = (User) auth.getPrincipal();
        Payment payment = paymentRepo.findById(req.paymentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found"));

        if (!payment.getUserId().equals(user.getId()) && !"admin".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your payment");
        }

        payment.setRazorpayPaymentId(req.razorpayPaymentId());
        payment.setRazorpaySignature(req.razorpaySignature());
        payment.setStatus("paid");
        payment.setUpdatedAt(LocalDateTime.now());
        return paymentRepo.save(payment);
    }

    @GetMapping("/my")
    public java.util.List<Payment> myPayments(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return paymentRepo.findByUserIdOrderByCreatedAtDesc(user.getId());
    }
}
