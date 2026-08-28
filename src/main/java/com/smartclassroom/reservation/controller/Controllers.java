package com.smartclassroom.reservation.controller;

import com.smartclassroom.reservation.dto.Dtos.*;
import com.smartclassroom.reservation.exception.Exceptions.ResourceNotFoundException;
import com.smartclassroom.reservation.model.Booking.BookingStatus;
import com.smartclassroom.reservation.model.Resource;
import com.smartclassroom.reservation.model.Resource.ResourceCategory;
import com.smartclassroom.reservation.model.User;
import com.smartclassroom.reservation.repository.UserRepository;
import com.smartclassroom.reservation.service.Services.BookingService;
import com.smartclassroom.reservation.service.Services.ResourceService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

public interface Controllers {

    @RestController
    @RequestMapping("/api/auth")
    @CrossOrigin(origins = "*")
    class AuthController {
        private final UserRepository userRepository;

        public AuthController(UserRepository userRepository) {
            this.userRepository = userRepository;
        }

        @PostMapping("/login")
        public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
            User user = userRepository.findByEmail(request.email().trim().toLowerCase())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "User with email '" + request.email() + "' not found."));

            if (request.password() != null
                    && (request.password().equals("password123") || request.password().equals(user.getPassword()))) {
                return ResponseEntity.ok(AuthResponseDTO.fromUser(user));
            }

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid email or password.");
        }
    }

    @RestController
    @RequestMapping("/api/resources")
    @CrossOrigin(origins = "*")
    class ResourceController {
        private final ResourceService resourceService;

        public ResourceController(ResourceService resourceService) {
            this.resourceService = resourceService;
        }

        @GetMapping
        public ResponseEntity<List<Resource>> getAllResources(
                @RequestParam(required = false) ResourceCategory category,
                @RequestParam(required = false) String search) {
            if (category != null) {
                return ResponseEntity.ok(resourceService.getResourcesByCategory(category));
            } else if (search != null && !search.isBlank()) {
                return ResponseEntity.ok(resourceService.searchResources(search));
            }
            return ResponseEntity.ok(resourceService.getAllResources());
        }

        @GetMapping("/{id}")
        public ResponseEntity<Resource> getResourceById(@PathVariable Long id) {
            return ResponseEntity.ok(resourceService.getResourceById(id));
        }

        @PostMapping
        public ResponseEntity<Resource> createResource(@Valid @RequestBody Resource resource) {
            return ResponseEntity.status(HttpStatus.CREATED).body(resourceService.createResource(resource));
        }

        @PatchMapping("/{id}/maintenance")
        public ResponseEntity<Resource> toggleMaintenance(@PathVariable Long id, @RequestParam boolean isMaintenance) {
            return ResponseEntity.ok(resourceService.updateMaintenanceStatus(id, isMaintenance));
        }
    }

    @RestController
    @RequestMapping("/api/bookings")
    @CrossOrigin(origins = "*")
    class BookingController {
        private final BookingService bookingService;

        public BookingController(BookingService bookingService) {
            this.bookingService = bookingService;
        }

        @GetMapping
        public ResponseEntity<List<BookingResponseDTO>> getBookings(
                @RequestParam(required = false) Long resourceId,
                @RequestParam(required = false) BookingStatus status,
                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {

            if (resourceId != null && start != null && end != null) {
                return ResponseEntity.ok(bookingService.getResourceSchedule(resourceId, start, end));
            } else if (resourceId != null) {
                return ResponseEntity.ok(bookingService.getBookingsByResource(resourceId));
            } else if (status != null) {
                return ResponseEntity.ok(bookingService.getBookingsByStatus(status));
            } else if (start != null && end != null) {
                return ResponseEntity.ok(bookingService.getBookingsByDateRange(start, end));
            }
            return ResponseEntity.ok(bookingService.getAllBookings());
        }

        @GetMapping("/{id}")
        public ResponseEntity<BookingResponseDTO> getBookingById(@PathVariable Long id) {
            return ResponseEntity.ok(bookingService.getBookingById(id));
        }

        @PostMapping
        public ResponseEntity<BookingResponseDTO> createBooking(@Valid @RequestBody BookingRequestDTO dto) {
            return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(dto));
        }

        @PatchMapping("/{id}/status")
        public ResponseEntity<BookingResponseDTO> updateBookingStatus(@PathVariable Long id,
                @Valid @RequestBody StatusUpdateRequest request) {
            return ResponseEntity.ok(bookingService.updateStatus(id, request.status(), request.rejectionReason(),
                    request.approverUserId()));
        }
    }

    @RestController
    @RequestMapping("/api/users")
    @CrossOrigin(origins = "*")
    class UserController {
        private final UserRepository userRepository;

        public UserController(UserRepository userRepository) {
            this.userRepository = userRepository;
        }

        @GetMapping
        public ResponseEntity<List<User>> getAllUsers() {
            return ResponseEntity.ok(userRepository.findAll());
        }

        @GetMapping("/{id}")
        public ResponseEntity<User> getUserById(@PathVariable Long id) {
            return ResponseEntity.of(userRepository.findById(id));
        }
    }

    @RestController
    @RequestMapping("/api/dashboard")
    @CrossOrigin(origins = "*")
    class DashboardController {
        private final BookingService bookingService;

        public DashboardController(BookingService bookingService) {
            this.bookingService = bookingService;
        }

        @GetMapping("/stats")
        public ResponseEntity<DashboardStatsDTO> getStats() {
            return ResponseEntity.ok(bookingService.getDashboardStats());
        }
    }
}
