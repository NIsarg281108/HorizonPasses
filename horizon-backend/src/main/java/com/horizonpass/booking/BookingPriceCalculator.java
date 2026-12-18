package com.horizonpass.booking;

import com.horizonpass.event.Event;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;

final class BookingPriceCalculator {

    private static final Pattern STANDING_SHOW_PATTERN =
            Pattern.compile("\\b(concert|tour|tribute|live in concert|festival|stadium|arena)\\b", Pattern.CASE_INSENSITIVE);

    private static final Map<String, AddOnDefinition> ADD_ON_CATALOG = Map.ofEntries(
            Map.entry("mov-1", new AddOnDefinition("Caramel Popcorn (Large Tub)", "Snacks", "Movies", "180")),
            Map.entry("mov-2", new AddOnDefinition("Nachos & Salsa with Warm Cheese", "Snacks", "Movies", "220")),
            Map.entry("mov-3", new AddOnDefinition("Iced Cold Coffee", "Beverages", "Movies", "150")),
            Map.entry("mov-4", new AddOnDefinition("Chilled Soft Drinks (Large)", "Beverages", "Movies", "100")),
            Map.entry("mov-5", new AddOnDefinition("Cinema Combo Meal (Popcorn + Drink + Nachos)", "Combos", "Movies", "350")),
            Map.entry("mov-6", new AddOnDefinition("Artisan Dark Chocolate Bites", "Sweets", "Movies", "120")),
            Map.entry("ply-1", new AddOnDefinition("Artisanal Cheese & Cracker Board", "Small Plates", "Plays", "300")),
            Map.entry("ply-2", new AddOnDefinition("Sparkling Elderflower Spritz", "Beverages", "Plays", "180")),
            Map.entry("ply-3", new AddOnDefinition("Belgian Dark Chocolate Tart", "Desserts", "Plays", "180")),
            Map.entry("ply-4", new AddOnDefinition("Cold Coffee or Double Espresso", "Coffee & Tea", "Plays", "150")),
            Map.entry("ply-5", new AddOnDefinition("Truffle Mushroom Brioche Sliders", "Small Plates", "Plays", "280")),
            Map.entry("ply-6", new AddOnDefinition("Soft Drinks & Sparkling Water", "Beverages", "Plays", "90")),
            Map.entry("con-1", new AddOnDefinition("Chilled Energy Drinks (2-Pack)", "Beverages", "Concerts", "220")),
            Map.entry("con-2", new AddOnDefinition("Loaded Street Food Platter", "Hot Bites", "Concerts", "320")),
            Map.entry("con-3", new AddOnDefinition("Water Bottle Pack (4 × 500ml)", "Hydration", "Concerts", "100")),
            Map.entry("con-4", new AddOnDefinition("VIP Lounge Drink Token", "VIP Pass", "Concerts", "250")),
            Map.entry("con-5", new AddOnDefinition("Crispy Peri-Peri Festival Fries", "Snacks", "Concerts", "160")),
            Map.entry("con-6", new AddOnDefinition("Citrus Cooler & Electrolytes", "Beverages", "Concerts", "140")),
            Map.entry("shw-1", new AddOnDefinition("Caramel Popcorn Tub", "Snacks", "Shows", "160")),
            Map.entry("shw-2", new AddOnDefinition("Nachos & Salsa Platter", "Snacks", "Shows", "200")),
            Map.entry("shw-3", new AddOnDefinition("Iced Cold Coffee", "Beverages", "Shows", "140")),
            Map.entry("shw-4", new AddOnDefinition("Chilled Soft Drinks", "Beverages", "Shows", "90")),
            Map.entry("shw-5", new AddOnDefinition("Showtime Combo Meal (Fries + Drink + Bites)", "Combos", "Shows", "320")),
            Map.entry("shw-6", new AddOnDefinition("Citrus Berry Mocktail Pitcher", "Beverages", "Shows", "350")),
            Map.entry("act-1", new AddOnDefinition("Artisan Sourdough Sandwich Box", "Light Meals", "Activities", "220")),
            Map.entry("act-2", new AddOnDefinition("Roasted Nut & Trail Mix Pack", "Snacks", "Activities", "90")),
            Map.entry("act-3", new AddOnDefinition("Fresh-Pressed Orange & Ginger Juice", "Beverages", "Activities", "140")),
            Map.entry("act-4", new AddOnDefinition("Iced Cold Coffee", "Beverages", "Activities", "140")),
            Map.entry("act-5", new AddOnDefinition("Water Bottle Pack (2 × 500ml)", "Hydration", "Activities", "60")),
            Map.entry("res-1", new AddOnDefinition("Sunrise Breakfast Buffet", "Dining", "Resorts & Hotels", "650")),
            Map.entry("res-2", new AddOnDefinition("Poolside Mocktails (Flight of 2)", "Beverages", "Resorts & Hotels", "450")),
            Map.entry("res-3", new AddOnDefinition("Private Candlelight Dinner for Two", "Dining", "Resorts & Hotels", "2500")),
            Map.entry("res-4", new AddOnDefinition("Thermal Spa & Sauna Access", "Wellness", "Resorts & Hotels", "545")),
            Map.entry("res-5", new AddOnDefinition("Chauffeur Airport Transfer", "Transport", "Resorts & Hotels", "535")),
            Map.entry("res-6", new AddOnDefinition("Late Checkout (2:00 PM) & Turndown", "Concierge", "Resorts & Hotels", "530"))
    );

    private BookingPriceCalculator() {}

    record AddOnDefinition(String name, String category, String menu, String price) {}
    record PricedAddOn(String itemId, String name, String category, int quantity, BigDecimal unitPrice) {}
    record CheckoutPrice(
            BigDecimal ticketSubtotal,
            BigDecimal addOnsSubtotal,
            BigDecimal discount,
            BigDecimal total,
            List<PricedAddOn> addOns
    ) {}

    static BigDecimal calculate(Event event, int quantity, List<String> seats, String tier) {
        BigDecimal basePrice = event.getPrice();
        BigDecimal subtotal;

        if (seats != null && !seats.isEmpty()) {
            if (seats.size() != quantity) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat count must match quantity");
            }
            subtotal = seats.stream()
                    .map(seat -> basePrice.multiply(seatMultiplier(event, seat)))
                    .reduce(BigDecimal.ZERO, (left, right) -> left.add(right));
        } else {
            if (requiresSeats(event)) {
                throw invalidSeat();
            }
            subtotal = basePrice
                    .multiply(BigDecimal.valueOf(quantity))
                    .multiply(tierMultiplier(event, tier));
        }

        BigDecimal groupFactor = quantity >= 7
                ? new BigDecimal("0.85")
                : quantity >= 5
                        ? new BigDecimal("0.90")
                        : quantity >= 4
                                ? new BigDecimal("0.95")
                                : BigDecimal.ONE;
        return subtotal.multiply(groupFactor).setScale(2, RoundingMode.HALF_UP);
    }

    static CheckoutPrice calculateCheckout(
            Event event,
            int quantity,
            List<String> seats,
            String tier,
            List<BookingService.AddOnSelection> requestedAddOns,
            String couponCode
    ) {
        BigDecimal ticketSubtotal = calculate(event, quantity, seats, tier);
        List<PricedAddOn> addOns = priceAddOns(event, requestedAddOns);
        BigDecimal addOnsSubtotal = addOns.stream()
                .map(addOn -> addOn.unitPrice().multiply(BigDecimal.valueOf(addOn.quantity())))
                .reduce(BigDecimal.ZERO, (left, right) -> left.add(right))
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal subtotal = ticketSubtotal.add(addOnsSubtotal);
        BigDecimal discount = calculateDiscount(couponCode, quantity, subtotal);
        BigDecimal total = subtotal.subtract(discount).setScale(2, RoundingMode.HALF_UP);

        return new CheckoutPrice(ticketSubtotal, addOnsSubtotal, discount, total, addOns);
    }

    static BigDecimal calculateAddOnsTotal(
            Event event,
            List<BookingService.AddOnSelection> requestedAddOns
    ) {
        return priceAddOns(event, requestedAddOns).stream()
                .map(addOn -> addOn.unitPrice().multiply(BigDecimal.valueOf(addOn.quantity())))
                .reduce(BigDecimal.ZERO, (left, right) -> left.add(right))
                .setScale(2, RoundingMode.HALF_UP);
    }

    static List<PricedAddOn> priceAddOns(
            Event event,
            List<BookingService.AddOnSelection> selections
    ) {
        if (selections == null || selections.isEmpty()) return List.of();
        if (selections.size() > ADD_ON_CATALOG.size()) {
            throw invalidAddOn();
        }

        String allowedMenu = menuFor(event);
        Set<String> seen = new HashSet<>();
        List<PricedAddOn> pricedAddOns = new ArrayList<>();
        for (BookingService.AddOnSelection selection : selections) {
            if (selection == null || selection.id() == null || selection.quantity() == null
                    || selection.quantity() < 1 || selection.quantity() > 20
                    || !seen.add(selection.id())) {
                throw invalidAddOn();
            }
            AddOnDefinition definition = ADD_ON_CATALOG.get(selection.id());
            if (definition == null || !definition.menu().equals(allowedMenu)) {
                throw invalidAddOn();
            }
            pricedAddOns.add(new PricedAddOn(
                    selection.id(),
                    definition.name(),
                    definition.category(),
                    selection.quantity(),
                    new BigDecimal(definition.price())
            ));
        }
        return List.copyOf(pricedAddOns);
    }

    private static BigDecimal calculateDiscount(String couponCode, int quantity, BigDecimal subtotal) {
        if (couponCode == null || couponCode.isBlank()) return BigDecimal.ZERO.setScale(2);

        String normalized = couponCode.trim().toUpperCase(Locale.ROOT);
        BigDecimal discount;
        switch (normalized) {
            case "HORIZON10" -> discount = percentDiscount(subtotal, 10);
            case "SAVE5" -> discount = new BigDecimal("5.00");
            case "GROUP20" -> {
                if (quantity < 4) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "GROUP20 requires at least 4 tickets"
                    );
                }
                discount = percentDiscount(subtotal, 20);
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid coupon code");
        }
        return discount.min(subtotal).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal percentDiscount(BigDecimal subtotal, int percent) {
        return subtotal.multiply(BigDecimal.valueOf(percent))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    private static String menuFor(Event event) {
        String category = event.getCategory() == null ? "" : event.getCategory();
        if ("Shows".equalsIgnoreCase(category)) {
            return isStandingShow(event) ? "Concerts" : "Shows";
        }
        return switch (category.toLowerCase(Locale.ROOT)) {
            case "plays" -> "Plays";
            case "concerts" -> "Concerts";
            case "activities" -> "Activities";
            case "resorts & hotels" -> "Resorts & Hotels";
            default -> "Movies";
        };
    }

    private static BigDecimal seatMultiplier(Event event, String seat) {
        if (seat == null || !seat.matches("[A-Z]\\d{1,2}")) {
            throw invalidSeat();
        }
        char row = seat.charAt(0);
        int number = Integer.parseInt(seat.substring(1));
        if (number < 1) throw invalidSeat();
        String category = event.getCategory();

        if ("Movies".equalsIgnoreCase(category)) {
            return switch (row) {
                case 'A' -> number <= 6 ? BigDecimal.ONE : invalidSeatMultiplier();
                case 'B', 'C' -> number <= 8 ? new BigDecimal("1.25") : invalidSeatMultiplier();
                case 'D' -> number <= 6 ? new BigDecimal("1.55") : invalidSeatMultiplier();
                default -> throw invalidSeat();
            };
        }
        if ("Plays".equalsIgnoreCase(category)) {
            return switch (row) {
                case 'A' -> number <= 6 ? BigDecimal.ONE : invalidSeatMultiplier();
                case 'B' -> number <= 8 ? new BigDecimal("1.25") : invalidSeatMultiplier();
                case 'C' -> number <= 10 ? new BigDecimal("1.25") : invalidSeatMultiplier();
                case 'D' -> number <= 8 ? new BigDecimal("1.55") : invalidSeatMultiplier();
                default -> throw invalidSeat();
            };
        }
        if ("Shows".equalsIgnoreCase(category) && !isStandingShow(event)) {
            return switch (row) {
                case 'A' -> number <= 6 ? new BigDecimal("1.35") : invalidSeatMultiplier();
                case 'B', 'C' -> number <= 6 ? BigDecimal.ONE : invalidSeatMultiplier();
                default -> throw invalidSeat();
            };
        }
        throw invalidSeat();
    }

    private static BigDecimal tierMultiplier(Event event, String tier) {
        if ("Shows".equalsIgnoreCase(event.getCategory()) && isStandingShow(event)) {
            if (tier == null || tier.isBlank()
                    || "General Admission Standing".equals(tier)) return BigDecimal.ONE;
            if ("Fan Pit".equals(tier)) return new BigDecimal("1.45");
            if ("VIP Deck".equals(tier)) return new BigDecimal("2");
            throw invalidTier();
        }

        if (event.getRoomTypes() != null && !event.getRoomTypes().isBlank()) {
            boolean availableTier = List.of(event.getRoomTypes().split(",")).stream()
                    .filter(Objects::nonNull)
                    .map(value -> value.trim())
                    .anyMatch(available -> available.equals(tier));
            if (!availableTier) throw invalidTier();
            if ("Suite".equals(tier) || "Royal Suite".equals(tier) || "Villa".equals(tier)) {
                return new BigDecimal("2");
            }
            if ("Deluxe".equals(tier) || "Deluxe Room".equals(tier) || "Ocean View".equals(tier)) {
                return new BigDecimal("1.5");
            }
            return BigDecimal.ONE;
        }

        if (tier != null && !tier.isBlank()
                && !List.of("Standard", "Premium", "VIP").contains(tier)) {
            throw invalidTier();
        }
        if ("Premium".equals(tier) || "Fan Pit".equals(tier)) return new BigDecimal("1.45");
        if ("VIP".equals(tier) || "VIP Deck".equals(tier)) return new BigDecimal("2");
        return BigDecimal.ONE;
    }

    private static boolean requiresSeats(Event event) {
        String category = event.getCategory();
        return "Movies".equalsIgnoreCase(category)
                || "Plays".equalsIgnoreCase(category)
                || ("Shows".equalsIgnoreCase(category) && !isStandingShow(event));
    }

    private static boolean isStandingShow(Event event) {
        String details = String.join(
                " ",
                event.getTitle() == null ? "" : event.getTitle(),
                event.getDescription() == null ? "" : event.getDescription(),
                event.getVenue() == null ? "" : event.getVenue()
        );
        return STANDING_SHOW_PATTERN.matcher(details).find();
    }

    private static BigDecimal invalidSeatMultiplier() {
        throw invalidSeat();
    }

    private static ResponseStatusException invalidSeat() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid seat code for this event");
    }

    private static ResponseStatusException invalidTier() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid ticket tier for this event");
    }

    private static ResponseStatusException invalidAddOn() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid add-on selection");
    }
}
