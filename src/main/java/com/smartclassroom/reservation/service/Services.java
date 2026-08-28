package com.smartclassroom.reservation.service;

import com.smartclassroom.reservation.dto.Dtos.*;
import com.smartclassroom.reservation.exception.Exceptions.*;
import com.smartclassroom.reservation.model.*;
import com.smartclassroom.reservation.model.Booking.BookingStatus;
import com.smartclassroom.reservation.model.Resource.ResourceCategory;
import com.smartclassroom.reservation.model.User.UserRole;
import com.smartclassroom.reservation.repository.BookingRepository;
import com.smartclassroom.reservation.repository.ResourceRepository;
import com.smartclassroom.reservation.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

public interface Services {

    @Service
    class ResourceService {
        private final ResourceRepository resourceRepository;

        public ResourceService(ResourceRepository resourceRepository) {
            this.resourceRepository = resourceRepository;
        }

        public List<Resource> getAllResources() { return resourceRepository.findAll(); }

        public Resource getResourceById(Long id) {
            return resourceRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Resource with ID " + id + " not found"));
        }

        public List<Resource> getResourcesByCategory(ResourceCategory category) {
            return resourceRepository.findByCategory(category);
        }

        public List<Resource> searchResources(String query) {
            return resourceRepository.findByNameContainingIgnoreCaseOrLocationContainingIgnoreCase(query, query);
        }

        @Transactional
        public Resource createResource(Resource resource) {
            return resourceRepository.save(resource);
        }

        @Transactional
        public Resource updateMaintenanceStatus(Long id, boolean isMaintenance) {
            Resource resource = getResourceById(id);
            resource.setIsMaintenance(isMaintenance);
            return resourceRepository.save(resource);
        }
    }

    @Service
    class BookingService {
        private final BookingRepository bookingRepository;
        private final ResourceRepository resourceRepository;
        private final UserRepository userRepository;

        public BookingService(BookingRepository bookingRepository, ResourceRepository resourceRepository, UserRepository userRepository) {
            this.bookingRepository = bookingRepository;
            this.resourceRepository = resourceRepository;
            this.userRepository = userRepository;
        }

        public List<BookingResponseDTO> getAllBookings() {
            return bookingRepository.findAll().stream().map(BookingResponseDTO::fromEntity).collect(Collectors.toList());
        }

        public BookingResponseDTO getBookingById(Long id) {
            Booking booking = bookingRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Booking with ID " + id + " not found"));
            return BookingResponseDTO.fromEntity(booking);
        }

        public List<BookingResponseDTO> getBookingsByResource(Long resourceId) {
            return bookingRepository.findByResourceId(resourceId).stream().map(BookingResponseDTO::fromEntity).collect(Collectors.toList());
        }

        public List<BookingResponseDTO> getBookingsByStatus(BookingStatus status) {
            return bookingRepository.findByStatus(status).stream().map(BookingResponseDTO::fromEntity).collect(Collectors.toList());
        }

        public List<BookingResponseDTO> getBookingsByDateRange(LocalDateTime start, LocalDateTime end) {
            return bookingRepository.findBookingsWithinDateRange(start, end).stream().map(BookingResponseDTO::fromEntity).collect(Collectors.toList());
        }

        public List<BookingResponseDTO> getResourceSchedule(Long resourceId, LocalDateTime start, LocalDateTime end) {
            return bookingRepository.findBookingsByResourceAndDateRange(resourceId, start, end).stream().map(BookingResponseDTO::fromEntity).collect(Collectors.toList());
        }

        @Transactional
        public BookingResponseDTO createBooking(BookingRequestDTO dto) {
            if (dto.startTime().isAfter(dto.endTime()) || dto.startTime().isEqual(dto.endTime())) {
                throw new IllegalArgumentException("Reservation start time must be before end time.");
            }

            if (dto.startTime().isBefore(LocalDateTime.now().minusMinutes(5))) {
                throw new IllegalArgumentException("Cannot create reservations for past time slots.");
            }

            Resource resource = resourceRepository.findById(dto.resourceId())
                    .orElseThrow(() -> new ResourceNotFoundException("Resource with ID " + dto.resourceId() + " not found"));

            if (Boolean.TRUE.equals(resource.getIsMaintenance())) {
                throw new BookingConflictException("Resource '" + resource.getName() + "' is under maintenance.");
            }

            User user = userRepository.findById(dto.userId())
                    .orElseThrow(() -> new ResourceNotFoundException("User with ID " + dto.userId() + " not found"));

            List<Booking> conflicts = bookingRepository.findConflictingBookings(
                    dto.resourceId(), dto.startTime(), dto.endTime(), null
            );

            if (!conflicts.isEmpty()) {
                Booking conflicting = conflicts.get(0);
                DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm");
                throw new BookingConflictException(String.format(
                        "Conflict detected! Resource '%s' is reserved from %s to %s by %s.",
                        resource.getName(), conflicting.getStartTime().format(formatter), conflicting.getEndTime().format(formatter), conflicting.getUser().getFullName()
                ));
            }

            Booking booking = new Booking();
            booking.setResource(resource);
            booking.setUser(user);
            booking.setStartTime(dto.startTime());
            booking.setEndTime(dto.endTime());
            booking.setPurpose(dto.purpose());
            booking.setAttendeesCount(dto.attendeesCount());
            booking.setStatus(BookingStatus.PENDING);

            return BookingResponseDTO.fromEntity(bookingRepository.save(booking));
        }

        @Transactional
        public BookingResponseDTO updateStatus(Long id, BookingStatus newStatus, String rejectionReason, Long approverUserId) {
            Booking booking = bookingRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Booking with ID " + id + " not found"));

            if (approverUserId != null) {
                User approver = userRepository.findById(approverUserId)
                        .orElseThrow(() -> new ResourceNotFoundException("Approver user with ID " + approverUserId + " not found"));
                verifyApprovalHierarchyPermission(approver, booking.getUser());
            }

            if (newStatus == BookingStatus.APPROVED) {
                List<Booking> conflicts = bookingRepository.findConflictingBookings(
                        booking.getResource().getId(), booking.getStartTime(), booking.getEndTime(), booking.getId()
                );

                if (conflicts.stream().anyMatch(b -> b.getStatus() == BookingStatus.APPROVED)) {
                    throw new BookingConflictException("Cannot approve request. Overlapping request already approved.");
                }
            }

            booking.setStatus(newStatus);
            if (newStatus == BookingStatus.REJECTED && rejectionReason != null && !rejectionReason.isBlank()) {
                booking.setRejectionReason(rejectionReason);
            }

            return BookingResponseDTO.fromEntity(bookingRepository.save(booking));
        }

        private void verifyApprovalHierarchyPermission(User approver, User applicant) {
            UserRole approverRole = approver.getRole();
            UserRole applicantRole = applicant.getRole();

            if (approverRole == UserRole.STUDENT_LEAD) {
                throw new IllegalArgumentException("Permission Denied: Students cannot approve reservation requests.");
            }

            if (approverRole == UserRole.PROFESSOR && applicantRole != UserRole.STUDENT_LEAD) {
                throw new IllegalArgumentException("Permission Denied: Professors can approve Student requests. HOD or Lab Assistant approval required for Faculty requests.");
            }

            if (approverRole == UserRole.LAB_ASSISTANT && (applicantRole == UserRole.HOD || applicantRole == UserRole.ADMIN)) {
                throw new IllegalArgumentException("Permission Denied: Only HOD can approve HOD requests.");
            }
        }

        public DashboardStatsDTO getDashboardStats() {
            long totalResources = resourceRepository.count();
            long availableResources = resourceRepository.findByIsMaintenanceFalse().size();
            long pending = bookingRepository.countByStatus(BookingStatus.PENDING);
            long approved = bookingRepository.countByStatus(BookingStatus.APPROVED);
            long totalBookings = bookingRepository.count();

            return new DashboardStatsDTO(totalResources, availableResources, pending, approved, totalBookings);
        }
    }
}
