package com.horizonpass.booking;

import com.horizonpass.event.Event;
import com.horizonpass.event.EventRepository;
import com.horizonpass.user.User;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private final BookingRepository bookingRepo;
    private final BookedSeatRepository seatRepo;
    private final EventRepository eventRepo;

    public BookingService(
            BookingRepository bookingRepo,
            BookedSeatRepository seatRepo,
            EventRepository eventRepo
    ) {
        this.bookingRepo = bookingRepo;
        this.seatRepo = seatRepo;
        this.eventRepo = eventRepo;
    }

    public record CreateBookingRequest(
            Long eventId,
            String date,
            String time,
            String tier,
            List<String> seats,
            Integer quantity,
            BigDecimal totalPrice,
            String couponCode
    ) {}

    @Transactional
    public Booking create(User user, CreateBookingRequest req) {
        Event event = eventRepo.findById(req.eventId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        int qty = req.quantity() != null ? req.quantity()
                : (req.seats() != null ? req.seats().size() : 0);
        if (qty <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be at least 1");
        }
        if (event.getAvailableTickets() == null || event.getAvailableTickets() < qty) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not enough tickets available");
        }

        String showDate = req.date() != null ? req.date() : String.valueOf(event.getDate());
        String showTime = req.time() != null ? req.time() : (event.getTime() != null ? event.getTime() : "00:00");

        List<String> seatList = normalizeSeats(req.seats());

        // Check seat conflicts against DB
        if (!seatList.isEmpty()) {
            List<String> taken = seatRepo.findAlreadyBookedSeats(
                    event.getId(), showDate, showTime, seatList
            );
            if (!taken.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Seat(s) already booked: " + String.join(", ", taken)
                );
            }
        }

        Booking booking = new Booking();
        booking.setUser(user);
        booking.setEvent(event);
        booking.setDate(showDate);
        booking.setTime(showTime);
        booking.setTier(req.tier());
        booking.setSeats(String.join(",", seatList));
        booking.setQuantity(qty);
        booking.setTotalPrice(req.totalPrice() != null ? req.totalPrice()
                : event.getPrice().multiply(BigDecimal.valueOf(qty)));
        booking.setCouponCode(req.couponCode());
        booking.setStatus("confirmed");
        booking.setBarcode(UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());

        Booking saved = bookingRepo.save(booking);

        // Persist individual seats (unique constraint will also catch races)
        for (String seat : seatList) {
            seatRepo.save(new BookedSeat(event.getId(), showDate, showTime, seat, saved.getId()));
        }

        event.setAvailableTickets(event.getAvailableTickets() - qty);
        eventRepo.save(event);

        return saved;
    }

    @Transactional
    public void cancel(Long bookingId, User requester, boolean isAdmin) {
        Booking booking = bookingRepo.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        if (!isAdmin && !booking.getUser().getId().equals(requester.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your booking");
        }
        if ("cancelled".equals(booking.getStatus())) return;

        seatRepo.deleteByBookingId(bookingId);

        eventRepo.findById(booking.getEvent().getId()).ifPresent(event -> {
            event.setAvailableTickets(event.getAvailableTickets() + booking.getQuantity());
            eventRepo.save(event);
        });

        booking.setStatus("cancelled");
        bookingRepo.save(booking);
    }

    public List<String> getTakenSeats(Long eventId, String date, String time) {
        return seatRepo.findByEventIdAndShowDateAndShowTime(eventId, date, time)
                .stream()
                .map(BookedSeat::getSeatCode)
                .toList();
    }

    private static List<String> normalizeSeats(List<String> seats) {
        if (seats == null) return List.of();
        return seats.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(s -> s.trim().toUpperCase())
                .distinct()
                .collect(Collectors.toList());
    }
}
