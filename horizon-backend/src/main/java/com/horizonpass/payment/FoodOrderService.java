package com.horizonpass.payment;

import com.horizonpass.booking.BookingAddOn;
import com.horizonpass.booking.BookingService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class FoodOrderService {

    private final FoodOrderRepository foodOrderRepo;
    private final PaymentRepository paymentRepo;

    public FoodOrderService(FoodOrderRepository foodOrderRepo, PaymentRepository paymentRepo) {
        this.foodOrderRepo = foodOrderRepo;
        this.paymentRepo = paymentRepo;
    }

    @Transactional
    public Payment createPendingOrder(Payment payment, List<BookingService.PricedAddOn> pricedItems) {
        if (payment == null || pricedItems == null || pricedItems.isEmpty()) {
            throw new IllegalArgumentException("A pending food order requires a payment and priced items");
        }

        Payment savedPayment = paymentRepo.save(payment);
        FoodOrder foodOrder = new FoodOrder();
        foodOrder.setBookingId(savedPayment.getBookingId());
        foodOrder.setPaymentId(savedPayment.getId());
        foodOrder.setUserId(savedPayment.getUserId());
        foodOrder.setTotal(savedPayment.getAmount());
        foodOrder.setItems(pricedItems.stream()
                .map(item -> new BookingAddOn(
                        item.id(),
                        item.name(),
                        item.category(),
                        item.quantity(),
                        item.unitPrice()
                ))
                .toList());
        foodOrderRepo.save(foodOrder);
        return savedPayment;
    }

    @Transactional
    public void markPaid(Long paymentId) {
        FoodOrder foodOrder = foodOrderRepo.findByPaymentId(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "The snack order for this payment could not be found"
                ));
        foodOrder.setStatus("paid");
        foodOrderRepo.save(foodOrder);
    }

    @Transactional(readOnly = true)
    public List<FoodOrder> findMine(Long userId) {
        return foodOrderRepo.findByUserIdAndStatusOrderByCreatedAtDesc(userId, "paid");
    }
}
