# 🏫 Smart Classroom & Lab Equipment Reservation System

> **Information Technology Department - KC College, Thane**
> A modern, full-stack web application for reserving laboratory facilities, projectors, GPU workstations, and smartboards with role-based approval hierarchy.

---

### 🌐 Live Production URL
🔗 **[https://smart-classroom-lab-equipment.onrender.com](https://smart-classroom-lab-equipment.onrender.com)**

---

## 🌟 Key Features

- **📱 Dynamic Dashboard**: Live overview of lab equipment availability, booking statistics, and recent activity.
- **💻 IT Catalog & Inventory**: Filter resources by Category (Specialized IT Labs, 4K Projectors, Workstations, VR/AR Kits, Smartboards).
- **📅 Interactive Hourly Grid Calendar**: Visual slot availability view with one-click slot reservation.
- **🛡️ Role-Based Approval Hierarchy**:
  - **👑 Head of Department (HOD)**: Full approval rights over all requests + Facility creation.
  - **👩‍🏫 Faculty / Professor**: Approves Student requests + Facility creation.
  - **🛠️ Lab Assistant**: Approves Student & Faculty requests + Facility creation.
  - **🎓 Student Lead**: Submits reservation requests.
- **⚡ Conflict Prevention**: Automatic detection of overlapping time slots during request submission and approval.
- **🔒 Account Switching**: One-click quick login to test all role permissions.

---

## 🛠️ Technology Stack

- **Backend**: Java 21, Spring Boot 3, Spring Data JPA, H2 In-Memory Database
- **Frontend**: HTML5, Vanilla JavaScript, Modern Responsive CSS3 (Flexbox & CSS Grid)
- **Build Tool & Container**: Maven (`mvnw`), Docker, Render Cloud Deployment

---

## 🚀 Getting Started

### Access Online
Simply click the live URL: **[https://smart-classroom-lab-equipment.onrender.com](https://smart-classroom-lab-equipment.onrender.com)**

### Run Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/mystery6174/Smart-Classroom-Lab-Equipment-Reservation-System.git
   cd Smart-Classroom-Lab-Equipment-Reservation-System
   ```

2. **Run the application using Maven wrapper:**
   - **Windows (PowerShell/CMD):**
     ```powershell
     .\mvnw.cmd spring-boot:run
     ```
   - **Linux / macOS:**
     ```bash
     ./mvnw spring-boot:run
     ```

3. **Open in Browser:**
   - Web App: `http://localhost:8095`
   - H2 Database Console: `http://localhost:8095/h2-console` *(JDBC URL: `jdbc:h2:mem:smartclassroomdb`, User: `sa`)*

---

## 🔐 Default Demo Accounts

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Head of Department (HOD)** | `hod.it@kccoe.edu.in` | `password123` | Full Approval & Facility Creation |
| **IT Faculty / Professor** | `faculty.it@kccoe.edu.in` | `password123` | Student Approvals & Facility Creation |
| **IT Lab Assistant** | `labassistant.it@kccoe.edu.in` | `password123` | Student & Faculty Approvals + Facility Creation |
| **IT Student Lead** | `student.it@kccoe.edu.in` | `password123` | Submit Reservations |

---

## 📁 Repository Structure

```
.
├── src/main/java/com/smartclassroom/reservation/
│   ├── SmartClassroomApplication.java     # Main Spring Boot Entry & Seeder
│   ├── controller/Controllers.java        # REST API Controllers
│   ├── dto/Dtos.java                      # DTO Records
│   ├── exception/Exceptions.java          # Global Exception Handlers
│   ├── model/                             # Entity Models (User, Resource, Booking)
│   ├── repository/                        # JPA Repositories
│   └── service/Services.java              # Business Logic Services
├── src/main/resources/
│   ├── application.properties             # App Config
│   └── static/                            # Frontend Assets (HTML, CSS, JS)
├── Dockerfile                             # Cloud Deployment Container Spec
├── render.yaml                            # Render.com Blueprint Spec
├── pom.xml                                # Maven Dependencies
└── README.md                              # Documentation
```
