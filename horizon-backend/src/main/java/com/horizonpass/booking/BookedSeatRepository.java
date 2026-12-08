package com.horizonpass.booking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookedSeatRepository extends JpaRepository<BookedSeat, Long> {

    List<BookedSeat> findByEventIdAndShowDateAndShowTime(Long eventId, String showDate, String showTime);

    void deleteByBookingId(Long bookingId);
}
