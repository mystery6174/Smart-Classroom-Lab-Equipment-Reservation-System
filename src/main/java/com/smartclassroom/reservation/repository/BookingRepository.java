package com.smartclassroom.reservation.repository;

import com.smartclassroom.reservation.model.Booking;
import com.smartclassroom.reservation.model.Booking.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByResourceId(Long resourceId);
    List<Booking> findByStatus(BookingStatus status);

    @Query("SELECT b FROM Booking b WHERE b.startTime >= :start AND b.endTime <= :end")
    List<Booking> findBookingsWithinDateRange(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT b FROM Booking b WHERE b.resource.id = :resourceId AND b.startTime >= :start AND b.endTime <= :end")
    List<Booking> findBookingsByResourceAndDateRange(@Param("resourceId") Long resourceId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT b FROM Booking b WHERE b.resource.id = :resourceId " +
           "AND b.status IN ('APPROVED', 'PENDING') " +
           "AND (b.startTime < :endTime AND b.endTime > :startTime) " +
           "AND (:excludeBookingId IS NULL OR b.id != :excludeBookingId)")
    List<Booking> findConflictingBookings(@Param("resourceId") Long resourceId,
                                          @Param("startTime") LocalDateTime startTime,
                                          @Param("endTime") LocalDateTime endTime,
                                          @Param("excludeBookingId") Long excludeBookingId);

    long countByStatus(BookingStatus status);
}
