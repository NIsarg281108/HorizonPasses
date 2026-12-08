package com.horizonpass.booking;

import jakarta.persistence.*;

@Entity
@Table(
    name = "booked_seats",
    uniqueConstraints = @UniqueConstraint(
        name = "uq_seat",
        columnNames = {"event_id", "show_date", "show_time", "seat_code"}
    )
)
public class BookedSeat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_id", nullable = false)
    private Long eventId;

    @Column(name = "show_date", nullable = false, length = 20)
    private String showDate;

    @Column(name = "show_time", nullable = false, length = 20)
    private String showTime;

    @Column(name = "seat_code", nullable = false, length = 20)
    private String seatCode;

    @Column(name = "booking_id", nullable = false)
    private Long bookingId;

    public BookedSeat() {}

    public BookedSeat(Long eventId, String showDate, String showTime, String seatCode, Long bookingId) {
        this.eventId = eventId;
        this.showDate = showDate;
        this.showTime = showTime;
        this.seatCode = seatCode;
        this.bookingId = bookingId;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getEventId() { return eventId; }
    public void setEventId(Long eventId) { this.eventId = eventId; }

    public String getShowDate() { return showDate; }
    public void setShowDate(String showDate) { this.showDate = showDate; }

    public String getShowTime() { return showTime; }
    public void setShowTime(String showTime) { this.showTime = showTime; }

    public String getSeatCode() { return seatCode; }
    public void setSeatCode(String seatCode) { this.seatCode = seatCode; }

    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
}
