package com.horizonpass.booking;

import com.horizonpass.user.User;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final BookingRepository bookingRepo;

    public BookingController(BookingService bookingService, BookingRepository bookingRepo) {
        this.bookingService = bookingService;
        this.bookingRepo = bookingRepo;
    }

    @GetMapping
    public List<Booking> all(Authentication auth) {
        User user = (User) auth.getPrincipal();
        if ("admin".equalsIgnoreCase(user.getRole())) {
            return bookingRepo.findAll();
        }
        return bookingRepo.findByUser_IdOrderByBookingDateDesc(user.getId());
    }

    @GetMapping("/user/{userId}")
    public List<Booking> byUser(@PathVariable Long userId, Authentication auth) {
        User user = (User) auth.getPrincipal();
        if (!"admin".equalsIgnoreCase(user.getRole()) && !user.getId().equals(userId)) {
            return bookingRepo.findByUser_IdOrderByBookingDateDesc(user.getId());
        }
        return bookingRepo.findByUser_IdOrderByBookingDateDesc(userId);
    }

    /** Seats already taken for a show – public so UI can grey them out */
    @GetMapping("/seats")
    public Map<String, Object> takenSeats(
            @RequestParam Long eventId,
            @RequestParam String date,
            @RequestParam String time
    ) {
        List<String> taken = bookingService.getTakenSeats(eventId, date, time);
        return Map.of("eventId", eventId, "date", date, "time", time, "takenSeats", taken);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Booking create(@RequestBody BookingService.CreateBookingRequest body, Authentication auth) {
        User user = (User) auth.getPrincipal();
        return bookingService.create(user, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, Authentication auth) {
        User user = (User) auth.getPrincipal();
        boolean isAdmin = "admin".equalsIgnoreCase(user.getRole());
        bookingService.cancel(id, user, isAdmin);
    }
}
