package com.horizonpass.booking;

import com.horizonpass.event.Event;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class BookingPriceCalculatorTest {

    @Test
    void pricesMovieSeatsBySectionAndAppliesGroupDiscount() {
        Event movie = event("Movies", "Interstellar", "100", null);

        BigDecimal total = BookingPriceCalculator.calculate(
                movie, 4, List.of("A1", "B1", "C1", "D1"), "Classic"
        );

        assertEquals(new BigDecimal("479.75"), total);
    }

    @Test
    void pricesRoomTiersUsingTheSelectedRoomMultiplier() {
        Event resort = event("Resorts & Hotels", "Mountain View Lodge", "100", "Standard,Deluxe");

        BigDecimal total = BookingPriceCalculator.calculate(resort, 2, List.of(), "Deluxe");

        assertEquals(new BigDecimal("300.00"), total);
    }

    @Test
    void pricesStandingConcertTiers() {
        Event concert = event("Shows", "Rock Concert", "100", null);

        BigDecimal total = BookingPriceCalculator.calculate(concert, 2, List.of(), "VIP Deck");

        assertEquals(new BigDecimal("400.00"), total);
    }

    @Test
    void includesPricedAddOnsAndCouponInCheckoutTotal() {
        Event resort = event("Resorts & Hotels", "Mountain View Lodge", "100", "Standard");

        BookingPriceCalculator.CheckoutPrice price = BookingPriceCalculator.calculateCheckout(
                resort,
                4,
                List.of(),
                "Standard",
                List.of(new BookingService.AddOnSelection("res-1", 2)),
                "HORIZON10"
        );

        assertEquals(new BigDecimal("380.00"), price.ticketSubtotal());
        assertEquals(new BigDecimal("1300.00"), price.addOnsSubtotal());
        assertEquals(new BigDecimal("168.00"), price.discount());
        assertEquals(new BigDecimal("1512.00"), price.total());
        assertEquals(new BigDecimal("650"), price.addOns().getFirst().unitPrice());
    }

    @Test
    void calculatesServerPricedAddOnOnlyTotalAndRejectsInvalidQuantity() {
        Event resort = event("Resorts & Hotels", "Mountain View Lodge", "100", "Standard");

        BigDecimal total = BookingPriceCalculator.calculateAddOnsTotal(
                resort,
                List.of(new BookingService.AddOnSelection("res-1", 2))
        );

        assertEquals(new BigDecimal("1300.00"), total);
        assertThrows(
                ResponseStatusException.class,
                () -> BookingPriceCalculator.calculateAddOnsTotal(
                        resort,
                        List.of(new BookingService.AddOnSelection("res-1", 21))
                )
        );
    }

    @Test
    void pricesMovieSnacksAtTheDisplayedMenuPrice() {
        Event movie = event("Movies", "Interstellar", "100", null);

        BigDecimal total = BookingPriceCalculator.calculateAddOnsTotal(
                movie,
                List.of(new BookingService.AddOnSelection("mov-1", 1))
        );

        assertEquals(new BigDecimal("180.00"), total);
    }

    @Test
    void rejectsUnknownCouponsAndAddOnsFromAnotherCategory() {
        Event movie = event("Movies", "Interstellar", "100", null);

        assertThrows(
                ResponseStatusException.class,
                () -> BookingPriceCalculator.calculateCheckout(
                        event("Resorts & Hotels", "Mountain View Lodge", "100", "Standard"),
                        1,
                        List.of(),
                        "Standard",
                        List.of(),
                        "NOT-A-COUPON"
                )
        );
        assertThrows(
                ResponseStatusException.class,
                () -> BookingPriceCalculator.calculateCheckout(
                        movie,
                        1,
                        List.of("A1"),
                        "Classic",
                        List.of(new BookingService.AddOnSelection("res-1", 1)),
                        null
                )
        );
    }

    @Test
    void requiresValidSeatsForSeatedEvents() {
        Event movie = event("Movies", "Interstellar", "100", null);

        assertThrows(
                ResponseStatusException.class,
                () -> BookingPriceCalculator.calculate(movie, 1, List.of(), "Classic")
        );
        assertThrows(
                ResponseStatusException.class,
                () -> BookingPriceCalculator.calculate(movie, 1, List.of("A0"), "Classic")
        );
    }

    private static Event event(String category, String title, String price, String roomTypes) {
        Event event = new Event();
        event.setCategory(category);
        event.setTitle(title);
        event.setPrice(new BigDecimal(price));
        event.setRoomTypes(roomTypes);
        return event;
    }
}
