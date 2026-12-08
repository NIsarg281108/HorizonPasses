package com.horizonpass.booking;

import com.horizonpass.event.Event;
import com.horizonpass.event.EventRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingRepository bookingRepo;
    private final EventRepository eventRepo;

    public BookingController(BookingRepository bookingRepo, EventRepository eventRepo) {
        this.bookingRepo = bookingRepo;
        this.eventRepo = eventRepo;
    }
    
    @GetMapping
    public List<Booking> getAllBookings() {
        return bookingRepo.findAll();
    }
    @GetMapping("/user/{userId}")
    public List<Booking> getUserBookings(@PathVariable Long userId) {
        return bookingRepo.findByUserIdOrderByBookingDateDesc(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Booking createBooking(@RequestBody Booking booking) {
        Event event = eventRepo.findById(booking.getEventId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        if (event.getAvailableTickets() < booking.getQuantity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not enough tickets available");
        }

        // 1. Reduce available tickets on the event
        event.setAvailableTickets(event.getAvailableTickets() - booking.getQuantity());
        eventRepo.save(event);

        // 2. Save the booking
        return bookingRepo.save(booking);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void cancelBooking(@PathVariable Long id) {
        Booking booking = bookingRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        if ("cancelled".equals(booking.getStatus())) return;

        // 1. Return the tickets to the event
        eventRepo.findById(booking.getEventId()).ifPresent(event -> {
            event.setAvailableTickets(event.getAvailableTickets() + booking.getQuantity());
            eventRepo.save(event);
        });

        // 2. Mark booking as cancelled
        booking.setStatus("cancelled");
        bookingRepo.save(booking);
    }
}