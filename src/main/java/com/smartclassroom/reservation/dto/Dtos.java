package com.smartclassroom.reservation.dto;

import com.smartclassroom.reservation.model.Booking;
import com.smartclassroom.reservation.model.Booking.BookingStatus;
import com.smartclassroom.reservation.model.Resource.ResourceCategory;
import com.smartclassroom.reservation.model.User;
import com.smartclassroom.reservation.model.User.UserRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public interface Dtos {

    record LoginRequest(
        @NotBlank(message = "Email is required") String email,
        @NotBlank(message = "Password is required") String password
    ) {}

    record AuthResponseDTO(
        Long id, String fullName, String email, UserRole role, String department, String avatarUrl
    ) {
        public static AuthResponseDTO fromUser(User user) {
            return new AuthResponseDTO(user.getId(), user.getFullName(), user.getEmail(), user.getRole(), user.getDepartment(), user.getAvatarUrl());
        }
    }

    record BookingRequestDTO(
        @NotNull(message = "Resource ID is required") Long resourceId,
        @NotNull(message = "User ID is required") Long userId,
        @NotNull(message = "Start time is required") LocalDateTime startTime,
        @NotNull(message = "End time is required") LocalDateTime endTime,
        @NotBlank(message = "Purpose is required") String purpose,
        Integer attendeesCount
    ) {}

    record BookingResponseDTO(
        Long id, Long resourceId, String resourceName, ResourceCategory category, String location,
        Long userId, String userName, UserRole userRole, String userDepartment,
        LocalDateTime startTime, LocalDateTime endTime, String purpose, Integer attendeesCount,
        BookingStatus status, String rejectionReason, LocalDateTime createdAt
    ) {
        public static BookingResponseDTO fromEntity(Booking b) {
            return new BookingResponseDTO(
                b.getId(),
                b.getResource() != null ? b.getResource().getId() : null,
                b.getResource() != null ? b.getResource().getName() : null,
                b.getResource() != null ? b.getResource().getCategory() : null,
                b.getResource() != null ? b.getResource().getLocation() : null,
                b.getUser() != null ? b.getUser().getId() : null,
                b.getUser() != null ? b.getUser().getFullName() : null,
                b.getUser() != null ? b.getUser().getRole() : null,
                b.getUser() != null ? b.getUser().getDepartment() : null,
                b.getStartTime(), b.getEndTime(), b.getPurpose(), b.getAttendeesCount(),
                b.getStatus(), b.getRejectionReason(), b.getCreatedAt()
            );
        }
    }

    record StatusUpdateRequest(
        @NotNull(message = "Status is required") BookingStatus status,
        String rejectionReason,
        Long approverUserId
    ) {}

    record DashboardStatsDTO(
        long totalResources, long availableResources, long pendingBookings, long approvedBookings, long totalBookings
    ) {}
}
