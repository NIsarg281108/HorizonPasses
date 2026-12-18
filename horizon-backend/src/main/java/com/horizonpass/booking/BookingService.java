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
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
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
            String couponCode,
            List<AddOnSelection> addOns
    ) {}

    public record AddOnSelection(String id, Integer quantity) {}
    public record PricedAddOn(
            String id,
            String name,
            String category,
            Integer quantity,
            BigDecimal unitPrice
    ) {}
    public record AddOnPricing(List<PricedAddOn> items, BigDecimal total) {}

    @Transactional
    public Booking create(User user, CreateBookingRequest req) {
        if (req == null || req.eventId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event is required");
        }

        Event event = eventRepo.findByIdForUpdate(req.eventId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        List<String> seatList = normalizeSeats(req.seats());
        if (seatList.size() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Too many seats requested");
        }

        int qty;
        if (req.quantity() == null) {
            qty = seatList.isEmpty() ? 0 : seatList.size();
        } else {
            qty = req.quantity();
            if (!seatList.isEmpty() && seatList.size() != qty) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat count must match quantity");
            }
        }
        if (qty < 1 || qty > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be between 1 and 100");
        }
        if (req.seats() != null && req.seats().size() != seatList.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duplicate or malformed seat codes are not allowed");
        }

        if (event.getAvailableTickets() == null || event.getAvailableTickets() < qty) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not enough tickets available");
        }
        if (event.getPrice() == null
                || event.getPrice().compareTo(BigDecimal.ZERO) <= 0
                || event.getPrice().scale() > 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event price is invalid");
        }

        String showDate = req.date() != null ? req.date() : String.valueOf(event.getDate());
        String showTime = req.time() != null ? req.time() : (event.getTime() != null ? event.getTime() : "00:00");

        if (!seatList.isEmpty()) {
            Set<String> reservedSeats = findTakenSeatCodes(event.getId(), showDate, showTime);
            List<String> taken = seatList.stream().filter(reservedSeats::contains).toList();
            if (!taken.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Seat(s) are no longer available: " + String.join(", ", taken)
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
        BookingPriceCalculator.CheckoutPrice checkoutPrice = BookingPriceCalculator.calculateCheckout(
                event, qty, seatList, req.tier(), req.addOns(), req.couponCode()
        );
        booking.setTotalPrice(checkoutPrice.total());
        booking.setCouponCode(
                req.couponCode() == null || req.couponCode().isBlank()
                        ? null
                        : req.couponCode().trim().toUpperCase(Locale.ROOT)
        );
        booking.setAddOns(checkoutPrice.addOns().stream()
                .map(addOn -> new BookingAddOn(
                        addOn.itemId(),
                        addOn.name(),
                        addOn.category(),
                        addOn.quantity(),
                        addOn.unitPrice()
                ))
                .toList());
        booking.setStatus("pending");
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

    public BigDecimal calculateAddOnsTotal(Event event, List<AddOnSelection> addOns) {
        return priceAddOns(event, addOns).total();
    }

    public AddOnPricing priceAddOns(Event event, List<AddOnSelection> addOns) {
        List<PricedAddOn> pricedAddOns = BookingPriceCalculator.priceAddOns(event, addOns).stream()
                .map(addOn -> new PricedAddOn(
                        addOn.itemId(),
                        addOn.name(),
                        addOn.category(),
                        addOn.quantity(),
                        addOn.unitPrice()
                ))
                .toList();
        BigDecimal total = pricedAddOns.stream()
                .map(addOn -> addOn.unitPrice().multiply(BigDecimal.valueOf(addOn.quantity())))
                .reduce(BigDecimal.ZERO, (left, right) -> left.add(right))
                .setScale(2, java.math.RoundingMode.HALF_UP);
        return new AddOnPricing(pricedAddOns, total);
    }

    @Transactional
    public void cancel(Long bookingId, User requester, boolean isAdmin) {
        if (bookingId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking id is required");
        }
        long id = bookingId;
        Booking booking = bookingRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        if (!isAdmin && !booking.getUser().getId().equals(requester.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your booking");
        }
        if ("cancelled".equals(booking.getStatus())) return;

        seatRepo.deleteByBookingId(id);

        Event event = eventRepo.findByIdForUpdate(booking.getEvent().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        Integer quantity = booking.getQuantity();
        if (quantity == null || quantity < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking quantity is invalid");
        }
        int restored = (event.getAvailableTickets() == null ? 0 : event.getAvailableTickets()) + quantity;
        if (event.getTotalTickets() != null) {
            restored = Math.min(restored, event.getTotalTickets());
        }
        event.setAvailableTickets(restored);
        eventRepo.save(event);

        booking.setStatus("cancelled");
        bookingRepo.save(booking);
    }

    public List<String> getTakenSeats(Long eventId, String date, String time) {
        return findTakenSeatCodes(eventId, date, time).stream().sorted().toList();
    }

    private Set<String> findTakenSeatCodes(Long eventId, String date, String time) {
        Set<String> taken = new HashSet<>();
        seatRepo.findByEventIdAndShowDateAndShowTime(eventId, date, time)
                .stream()
                .map(seat -> seat == null ? null : seat.getSeatCode())
                .filter(seat -> seat != null && !seat.isBlank())
                .map(seat -> Objects.requireNonNull(seat).trim().toUpperCase(Locale.ROOT))
                .forEach(taken::add);

        bookingRepo.findReservedSeatLists(
                        eventId,
                        date,
                        time,
                        List.of("pending", "confirmed")
                )
                .stream()
                .filter(seats -> seats != null && !seats.isBlank())
                .flatMap(seats -> Arrays.stream(seats.split(",")))
                .filter(Objects::nonNull)
                .map(seat -> seat.trim())
                .filter(seat -> !seat.isEmpty())
                .map(seat -> seat.toUpperCase(Locale.ROOT))
                .forEach(taken::add);
        return taken;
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
