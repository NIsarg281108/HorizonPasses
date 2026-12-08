package com.horizonpass.booking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    // Navigate the "user" relation → its "id" field
    List<Booking> findByUser_IdOrderByBookingDateDesc(Long userId);

    List<Booking> findByEvent_Id(Long eventId);
}