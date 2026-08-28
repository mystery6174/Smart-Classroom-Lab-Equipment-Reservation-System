package com.smartclassroom.reservation;

import com.smartclassroom.reservation.model.*;
import com.smartclassroom.reservation.model.Booking.BookingStatus;
import com.smartclassroom.reservation.model.Resource.ResourceCategory;
import com.smartclassroom.reservation.model.User.UserRole;
import com.smartclassroom.reservation.repository.BookingRepository;
import com.smartclassroom.reservation.repository.ResourceRepository;
import com.smartclassroom.reservation.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.LocalDateTime;

@SpringBootApplication
public class SmartClassroomApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartClassroomApplication.class, args);
    }

    @Configuration
    static class CorsAndWebConfig implements WebMvcConfigurer {
        @Override
        public void addCorsMappings(CorsRegistry registry) {
            registry.addMapping("/api/**")
                    .allowedOrigins("*")
                    .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                    .allowedHeaders("*");
        }

        @Override
        public void addResourceHandlers(ResourceHandlerRegistry registry) {
            registry.addResourceHandler("/**")
                    .addResourceLocations("classpath:/static/");
        }
    }

    @Bean
    CommandLineRunner initData(UserRepository userRepository, ResourceRepository resourceRepository, BookingRepository bookingRepository) {
        return args -> {
            if (userRepository.count() > 0) return;

            // Generic IT Department Accounts
            User hod = userRepository.save(new User("Head of Department", "hod.it@kccoe.edu.in", "password123", UserRole.HOD, "Information Technology", "HD"));
            User prof = userRepository.save(new User("IT Faculty / Professor", "faculty.it@kccoe.edu.in", "password123", UserRole.PROFESSOR, "Information Technology", "FC"));
            User student = userRepository.save(new User("IT Student Lead", "student.it@kccoe.edu.in", "password123", UserRole.STUDENT_LEAD, "Information Technology", "ST"));
            User labAsst = userRepository.save(new User("IT Lab Assistant", "labassistant.it@kccoe.edu.in", "password123", UserRole.LAB_ASSISTANT, "Information Technology Labs", "LA"));

            // IT Department Laboratories & Resources
            Resource r1 = resourceRepository.save(new Resource("AI & Cloud Computing Lab", ResourceCategory.SPECIALIZED_LAB, "State-of-the-art AI/ML & Cloud computing lab in IT Department equipped with RTX GPU nodes.", "45 Workstations, Dual RTX GPU Server, 1Gbps Fiber LAN, 85\" Smart Display", "Main Building - 3rd Floor, Room 304 (IT Dept)", 50, "bot"));
            Resource r2 = resourceRepository.save(new Resource("IT Department Seminar Auditorium", ResourceCategory.PROJECTOR, "Air-conditioned IT seminar hall used for tech lectures, IEEE workshops, and placement drives.", "Sony 4K UHD 6000 Lumens Laser Projector, JBL Surround Audio", "Ground Floor - IT Block Auditorium", 180, "projector"));
            Resource r3 = resourceRepository.save(new Resource("Data Science & Deep Learning Node #04", ResourceCategory.WORKSTATION, "Dedicated heavy-duty desktop workstation for deep learning & web model training.", "AMD EPYC 32-Core, 128GB DDR5 ECC RAM, NVIDIA RTX 4090 24GB VRAM", "IT Computing Center - CCF Rack 02", 4, "cpu"));
            Resource r4 = resourceRepository.save(new Resource("Web Development & IoT Sandbox Lab", ResourceCategory.SPECIALIZED_LAB, "Electronic hardware & web server prototyping lab for IT IoT projects and cloud server setups.", "30 Workbenches, Raspberry Pi 5 Developer Kits, Cloud Server Racks", "Block A - 3rd Floor, Room 308 (IT Wing)", 35, "shield"));
            Resource r5 = resourceRepository.save(new Resource("Meta Quest AR/VR Development Kit", ResourceCategory.VR_AR_KIT, "Advanced spatial computing hardware set for AR/VR Unity web development.", "2x Meta Quest 3 512GB, 1x HTC Vive Focus 3", "IT Innovation Lab - Room 305", 6, "vr"));
            Resource r6 = resourceRepository.save(new Resource("Interactive Touch Smartboard 85\" - Classroom 302", ResourceCategory.SMARTBOARD, "Digital hybrid classroom setup for IT lectures with 85-inch multi-touch whiteboard.", "85\" 4K Touchpanel, 20-Point Multi-Touch, Integrated PTZ Camera", "Academic Block - 3rd Floor, Room 302 (IT Dept)", 60, "board"));

            LocalDateTime now = LocalDateTime.now();
            bookingRepository.save(new Booking(r1, student, now.plusDays(1).withHour(10).withMinute(0), now.plusDays(1).withHour(12).withMinute(0), "B.E. IT Capstone Project Cloud Model Training", 12, BookingStatus.PENDING));
            bookingRepository.save(new Booking(r2, prof, now.plusDays(2).withHour(14).withMinute(0), now.plusDays(2).withHour(16).withMinute(0), "IT Dept Technical Workshop & Guest Seminar", 120, BookingStatus.APPROVED));
            bookingRepository.save(new Booking(r4, student, now.plusDays(3).withHour(11).withMinute(0), now.plusDays(3).withHour(13).withMinute(0), "IT Web Development Club Project Sandbox", 25, BookingStatus.PENDING));

            System.out.println(">>> DataInitializer: KC College, Thane IT Department generic role data successfully seeded!");
        };
    }
}
