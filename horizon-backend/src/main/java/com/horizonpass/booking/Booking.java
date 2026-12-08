package com.horizonpass.booking;

import com.horizonpass.event.Event;
import com.horizonpass.user.User;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "bookings")
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Column(name = "show_date", length = 20)
    private String date;

    @Column(name = "show_time", length = 20)
    private String time;

    @Column(length = 40)
    private String tier;

    /** Comma-separated seat codes, e.g. "A1,A2,A3" */
    @Column(length = 400)
    private String seats;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalPrice;

    @Column(length = 40)
    private String couponCode;

    @Column(nullable = false, length = 20)
    private String status = "confirmed";

    @Column(length = 60)
    private String barcode;

    @Column(name = "booking_date", nullable = false)
    private LocalDateTime bookingDate = LocalDateTime.now();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
            name = "booking_add_ons",
            joinColumns = @JoinColumn(name = "booking_id"),
            uniqueConstraints = @UniqueConstraint(columnNames = {"booking_id", "item_id"})
    )
    private List<BookingAddOn> addOns = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Event getEvent() { return event; }
    public void setEvent(Event event) { this.event = event; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }

    public String getTier() { return tier; }
    public void setTier(String tier) { this.tier = tier; }

    public String getSeats() { return seats; }
    public void setSeats(String seats) { this.seats = seats; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }

    public BigDecimal getTotalPrice() { return totalPrice; }
    public void setTotalPrice(BigDecimal totalPrice) { this.totalPrice = totalPrice; }

    public String getCouponCode() { return couponCode; }
    public void setCouponCode(String couponCode) { this.couponCode = couponCode; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getBarcode() { return barcode; }
    public void setBarcode(String barcode) { this.barcode = barcode; }

    public LocalDateTime getBookingDate() { return bookingDate; }
    public void setBookingDate(LocalDateTime bookingDate) { this.bookingDate = bookingDate; }

    public List<BookingAddOn> getAddOns() { return addOns; }
    public void setAddOns(List<BookingAddOn> addOns) {
        this.addOns = addOns == null ? new ArrayList<>() : new ArrayList<>(addOns);
    }

    /** Convenience for JSON responses */
    public Long getUserId() {
        return user != null ? user.getId() : null;
    }

    public Long getEventId() {
        return event != null ? event.getId() : null;
    }
}
