package com.horizonpass.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    // Navigate the "user" relation → its "id" field
    List<Booking> findByUser_IdOrderByBookingDateDesc(Long userId);

    List<Booking> findByEvent_Id(Long eventId);

    @Query("""
        SELECT b.seats FROM Booking b
        WHERE b.event.id = :eventId
          AND b.date = :showDate
          AND b.time = :showTime
          AND LOWER(b.status) IN :statuses
        """)
    List<String> findReservedSeatLists(
            @Param("eventId") Long eventId,
            @Param("showDate") String showDate,
            @Param("showTime") String showTime,
            @Param("statuses") List<String> statuses
    );
}