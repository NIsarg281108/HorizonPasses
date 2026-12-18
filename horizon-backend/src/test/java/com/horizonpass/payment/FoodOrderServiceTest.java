package com.horizonpass.payment;

import com.horizonpass.booking.BookingService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SuppressWarnings("null")
class FoodOrderServiceTest {

    @Test
    void persistsServerPricedItemsAndMarksOrderPaidAfterConfirmation() {
        FoodOrderRepository foodOrderRepository = mock(FoodOrderRepository.class);
        PaymentRepository paymentRepository = mock(PaymentRepository.class);
        FoodOrderService service = new FoodOrderService(foodOrderRepository, paymentRepository);

        Payment payment = new Payment();
        payment.setBookingId(7L);
        payment.setUserId(12L);
        payment.setAmount(new BigDecimal("1018.00"));
        when(paymentRepository.save(payment)).thenAnswer(invocation -> {
            payment.setId(31L);
            return payment;
        });

        BookingService.PricedAddOn item = new BookingService.PricedAddOn(
                "mov-1",
                "Caramel Popcorn (Large Tub)",
                "Snacks",
                2,
                new BigDecimal("509")
        );
        service.createPendingOrder(payment, List.of(item));

        var savedOrderCaptor = org.mockito.ArgumentCaptor.forClass(FoodOrder.class);
        verify(foodOrderRepository).save(savedOrderCaptor.capture());
        FoodOrder savedOrder = savedOrderCaptor.getValue();
        assertEquals(7L, savedOrder.getBookingId());
        assertEquals(31L, savedOrder.getPaymentId());
        assertEquals(new BigDecimal("1018.00"), savedOrder.getTotal());
        assertEquals("pending", savedOrder.getStatus());
        assertEquals("mov-1", savedOrder.getItems().getFirst().getItemId());
        assertEquals(new BigDecimal("509"), savedOrder.getItems().getFirst().getUnitPrice());

        when(foodOrderRepository.findByPaymentId(31L)).thenReturn(Optional.of(savedOrder));
        service.markPaid(31L);

        assertEquals("paid", savedOrder.getStatus());
        verify(foodOrderRepository).findByPaymentId(31L);
    }

    @Test
    void onlyListsPaidOrdersForTheAuthenticatedUser() {
        FoodOrderRepository foodOrderRepository = mock(FoodOrderRepository.class);
        FoodOrderService service = new FoodOrderService(
                foodOrderRepository,
                mock(PaymentRepository.class)
        );

        service.findMine(12L);

        verify(foodOrderRepository).findByUserIdAndStatusOrderByCreatedAtDesc(12L, "paid");
    }
}
