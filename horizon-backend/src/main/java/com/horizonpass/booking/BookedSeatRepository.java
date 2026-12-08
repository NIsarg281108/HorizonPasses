package com.horizonpass.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BookedSeatRepository extends JpaRepository<BookedSeat, Long> {

    List<BookedSeat> findByEventIdAndShowDateAndShowTime(Long eventId, String showDate, String showTime);

    @Query("""
        SELECT bs.seatCode FROM BookedSeat bs
        WHERE bs.eventId = :eventId
          AND bs.showDate = :showDate
          AND bs.showTime = :showTime
          AND bs.seatCode IN :seats
        """)
    List<String> findAlreadyBookedSeats(
            @Param("eventId") Long eventId,
            @Param("showDate") String showDate,
            @Param("showTime") String showTime,
            @Param("seats") List<String> seats
    );

    void deleteByBookingId(Long bookingId);
}
