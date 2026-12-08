package com.horizonpass.booking;

import com.horizonpass.event.EventRepository;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class BookingServiceSeatAvailabilityTest {

    @Test
    void reportsReservedSeatsWithoutReturningBookingOwnerDetails() {
        BookingRepository bookingRepository = mock(BookingRepository.class);
        BookedSeatRepository bookedSeatRepository = mock(BookedSeatRepository.class);
        EventRepository eventRepository = mock(EventRepository.class);
        BookingService service = new BookingService(
                bookingRepository,
                bookedSeatRepository,
                eventRepository
        );

        when(bookedSeatRepository.findByEventIdAndShowDateAndShowTime(7L, "2026-12-10", "19:00"))
                .thenReturn(List.of(new BookedSeat(7L, "2026-12-10", "19:00", "B2", 12L)));
        when(bookingRepository.findReservedSeatLists(
                7L,
                "2026-12-10",
                "19:00",
                List.of("pending", "confirmed")
        )).thenReturn(List.of("A1, a2"));

        assertEquals(
                List.of("A1", "A2", "B2"),
                service.getTakenSeats(7L, "2026-12-10", "19:00")
        );
    }
}
