/**
 * Smart Classroom & Lab Equipment Reservation System - IT Dept, KC College Thane
 * Single Page Application Logic with Role Hierarchy Authentication & Facility Creation
 */

class SmartReservationApp {
  constructor() {
    this.apiBase = '/api';
    
    // Logged In User State
    this.currentUser = null;

    this.resources = [];
    this.bookings = [];
    this.stats = {};
    this.activeCategory = 'ALL';
    this.searchQuery = '';
    
    // Calendar State
    this.selectedCalendarDate = new Date();
    this.selectedCalendarResourceId = null;
    
    // Approval Portal State
    this.approvalFilter = 'PENDING';
    this.pendingRejectBookingId = null;

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.checkSessionOrShowLogin();

    // Check URL hash navigation
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    this.switchView(hash);
  }

  setupEventListeners() {
    // Nav Items
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.getAttribute('data-view');
        this.switchView(view);
      });
    });

    // Modal Triggers
    document.getElementById('btn-open-reserve-modal').addEventListener('click', () => {
      this.openReservationModal();
    });

    document.getElementById('btn-open-add-facility-modal').addEventListener('click', () => {
      this.openAddFacilityModal();
    });

    document.getElementById('btn-logout-trigger').addEventListener('click', () => {
      this.logout();
    });

    // Login Form Submission
    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const pass = document.getElementById('login-password').value;
      this.handleLoginSubmit(email, pass);
    });

    // Category Tabs
    document.querySelectorAll('#category-tabs-container .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#category-tabs-container .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeCategory = btn.getAttribute('data-category');
        this.renderResources();
      });
    });

    // Inventory Search Input
    const searchInput = document.getElementById('inventory-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase();
        this.renderResources();
      });
    }

    // Calendar Date Controls
    document.getElementById('cal-btn-prev').addEventListener('click', () => {
      this.selectedCalendarDate.setDate(this.selectedCalendarDate.getDate() - 1);
      this.updateCalendarView();
    });

    document.getElementById('cal-btn-next').addEventListener('click', () => {
      this.selectedCalendarDate.setDate(this.selectedCalendarDate.getDate() + 1);
      this.updateCalendarView();
    });

    const datePicker = document.getElementById('cal-date-picker');
    datePicker.addEventListener('change', (e) => {
      if (e.target.value) {
        this.selectedCalendarDate = new Date(e.target.value + 'T00:00:00');
        this.updateCalendarView();
      }
    });

    document.getElementById('cal-resource-filter').addEventListener('change', (e) => {
      this.selectedCalendarResourceId = parseInt(e.target.value, 10);
      this.renderCalendarGrid();
    });

    // Form Submissions
    document.getElementById('reservation-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleReservationSubmit();
    });

    document.getElementById('add-facility-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAddFacilitySubmit();
    });

    // Confirm Rejection Button
    document.getElementById('btn-confirm-reject').addEventListener('click', () => {
      this.handleConfirmReject();
    });
  }

  checkSessionOrShowLogin() {
    const saved = localStorage.getItem('kccoe_it_logged_user');
    if (saved) {
      try {
        this.currentUser = JSON.parse(saved);
        this.updateUserUIHeader();
        document.getElementById('login-modal').classList.remove('active');
        this.loadAllData();
        return;
      } catch (e) {
        localStorage.removeItem('kccoe_it_logged_user');
      }
    }

    // Default: Show Login Modal
    document.getElementById('login-modal').classList.add('active');
  }

  quickLogin(email) {
    document.getElementById('login-email').value = email;
    document.getElementById('login-password').value = 'password123';
    this.handleLoginSubmit(email, 'password123');
  }

  async handleLoginSubmit(email, password) {
    try {
      const response = await fetch(`${this.apiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        this.showToast("Invalid credentials. Please check your email/password.", "error");
        return;
      }

      this.currentUser = await response.json();
      localStorage.setItem('kccoe_it_logged_user', JSON.stringify(this.currentUser));
      document.getElementById('login-modal').classList.remove('active');
      this.updateUserUIHeader();
      this.showToast(`Logged in successfully as ${this.currentUser.fullName} (${this.currentUser.role})`, "success");
      this.loadAllData();

    } catch (err) {
      console.error(err);
      this.showToast("Login failed. Check server connection.", "error");
    }
  }

  logout() {
    this.currentUser = null;
    localStorage.removeItem('kccoe_it_logged_user');
    document.getElementById('login-modal').classList.add('active');
    this.showToast("You have been logged out.", "info");
  }

  updateUserUIHeader() {
    if (!this.currentUser) return;

    const initials = this.currentUser.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    document.getElementById('current-user-avatar').textContent = initials;
    document.getElementById('current-user-name').textContent = this.currentUser.fullName;

    const roleMap = {
      'HOD': '👑 HOD (IT Dept)',
      'PROFESSOR': '👩‍🏫 IT Faculty / Professor',
      'LAB_ASSISTANT': '🛠️ IT Lab Assistant',
      'STUDENT_LEAD': '🎓 IT Student Lead',
      'ADMIN': '🛡️ System Admin'
    };

    document.getElementById('current-user-role').textContent = roleMap[this.currentUser.role] || this.currentUser.role;

    // Toggle Add Facility Button Visibility
    const addBtn = document.getElementById('btn-open-add-facility-modal');
    if (addBtn) {
      if (this.currentUser.role === 'STUDENT_LEAD') {
        addBtn.style.opacity = '0.5';
        addBtn.title = "IT Faculty or HOD login required to add facilities.";
      } else {
        addBtn.style.opacity = '1';
        addBtn.title = "Add a new IT campus laboratory or equipment";
      }
    }
  }

  switchView(viewName) {
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
      if (item.getAttribute('data-view') === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
    const targetSection = document.getElementById(`view-${viewName}`);
    if (targetSection) {
      targetSection.classList.add('active');
    }

    const titleMap = {
      'dashboard': { title: 'KC College Thane - IT Department Overview', sub: 'Real-time equipment & lab reservation portal for IT Department' },
      'inventory': { title: 'KC College IT Department Equipment Catalog', sub: 'Explore AI Labs, Cloud Workstations, Smartboard Classrooms & IoT Sandbox' },
      'calendar': { title: 'Interactive Calendar & IT Time Slots', sub: 'Check hourly availability grids and lock in time slots for IT facilities' },
      'approvals': { title: 'IT Hierarchical Approval Portal', sub: 'Review, approve, or reject incoming faculty & student booking requests' },
      'my-bookings': { title: 'My Reservations', sub: 'Track your submitted IT department facility requests' }
    };

    if (titleMap[viewName]) {
      document.getElementById('view-header-title').textContent = titleMap[viewName].title;
      document.getElementById('view-header-subtitle').textContent = titleMap[viewName].sub;
    }

    window.location.hash = viewName;

    if (viewName === 'calendar') {
      this.updateCalendarView();
    }
  }

  async loadAllData() {
    try {
      await Promise.all([
        this.fetchStats(),
        this.fetchResources(),
        this.fetchBookings()
      ]);

      this.populateResourceDropdowns();
      this.renderDashboardRecent();
      this.renderResources();
      this.renderApprovals();
      this.renderMyBookings();
      this.updateCalendarView();

    } catch (err) {
      console.error("Error loading application data:", err);
      this.showToast("Could not connect to Spring Boot backend API", "error");
    }
  }

  async fetchStats() {
    const res = await fetch(`${this.apiBase}/dashboard/stats`);
    if (res.ok) {
      this.stats = await res.json();
      document.getElementById('stat-total-resources').textContent = this.stats.totalResources;
      document.getElementById('stat-available-resources').textContent = this.stats.availableResources;
      document.getElementById('stat-pending-bookings').textContent = this.stats.pendingBookings;
      document.getElementById('stat-approved-bookings').textContent = this.stats.approvedBookings;
      document.getElementById('pending-badge-count').textContent = this.stats.pendingBookings;
    }
  }

  async fetchResources() {
    const res = await fetch(`${this.apiBase}/resources`);
    if (res.ok) {
      this.resources = await res.json();
    }
  }

  async fetchBookings() {
    const res = await fetch(`${this.apiBase}/bookings`);
    if (res.ok) {
      this.bookings = await res.json();
    }
  }

  populateResourceDropdowns() {
    const formSelect = document.getElementById('form-resource-id');
    const calSelect = document.getElementById('cal-resource-filter');
    
    formSelect.innerHTML = '';
    calSelect.innerHTML = '';

    this.resources.forEach(res => {
      const opt1 = document.createElement('option');
      opt1.value = res.id;
      opt1.textContent = `${res.name} (${res.location})`;
      formSelect.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = res.id;
      opt2.textContent = res.name;
      calSelect.appendChild(opt2);
    });

    if (this.resources.length > 0 && !this.selectedCalendarResourceId) {
      this.selectedCalendarResourceId = this.resources[0].id;
    }
  }

  renderDashboardRecent() {
    const tbody = document.getElementById('dashboard-recent-table-body');
    tbody.innerHTML = '';

    const recent = this.bookings.slice(0, 5);
    if (recent.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color: var(--color-text-secondary); padding: 24px;">No recent IT bookings found.</td></tr>`;
      return;
    }

    recent.forEach(b => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${this.escapeHtml(b.resourceName)}</strong></td>
        <td>${this.escapeHtml(b.userName)} <span style="font-size:0.75rem; color:var(--color-text-muted);">(${b.userRole})</span></td>
        <td>${this.formatDateTimeRange(b.startTime, b.endTime)}</td>
        <td>${this.escapeHtml(b.purpose)}</td>
        <td>${this.renderStatusBadge(b.status)}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  renderResources() {
    const grid = document.getElementById('resources-grid-container');
    grid.innerHTML = '';

    let filtered = this.resources;

    if (this.activeCategory !== 'ALL') {
      filtered = filtered.filter(r => r.category === this.activeCategory);
    }

    if (this.searchQuery) {
      filtered = filtered.filter(r => 
        r.name.toLowerCase().includes(this.searchQuery) ||
        r.location.toLowerCase().includes(this.searchQuery) ||
        (r.specifications && r.specifications.toLowerCase().includes(this.searchQuery))
      );
    }

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 48px; background: #FFF; border-radius: var(--radius-lg); border: 1px solid var(--color-border); color: var(--color-text-secondary);">No IT facilities match the selected category and search query.</div>`;
      return;
    }

    filtered.forEach(r => {
      const card = document.createElement('div');
      card.className = 'resource-card';

      const isMaint = r.isMaintenance;
      const statusBadge = isMaint 
        ? `<span class="status-badge status-maintenance">🛠️ Maintenance</span>` 
        : `<span class="status-badge status-available">● Available</span>`;

      card.innerHTML = `
        <div class="resource-card-top">
          <div class="card-header-row">
            <span class="category-tag">${this.formatCategoryName(r.category)}</span>
            ${statusBadge}
          </div>
          <h3 class="resource-title">${this.escapeHtml(r.name)}</h3>
          <p class="resource-desc">${this.escapeHtml(r.description || '')}</p>

          <div class="specs-box">
            <div class="specs-title">IT Laboratory & Hardware Specs</div>
            <div class="specs-text">${this.escapeHtml(r.specifications || 'Standard Smart Classroom Hardware')}</div>
          </div>

          <div class="resource-meta">
            <div class="meta-item">📍 ${this.escapeHtml(r.location)}</div>
            <div class="meta-item">👥 Cap: ${r.capacity} Persons</div>
          </div>
        </div>

        <div class="card-actions">
          <button class="btn-primary" ${isMaint ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''} onclick="app.quickBookResource(${r.id})">
            Reserve IT Facility
          </button>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  updateCalendarView() {
    const formattedDate = this.selectedCalendarDate.toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
    });
    document.getElementById('cal-current-date-text').textContent = formattedDate;

    const isoDate = this.selectedCalendarDate.toISOString().split('T')[0];
    document.getElementById('cal-date-picker').value = isoDate;

    if (this.selectedCalendarResourceId) {
      document.getElementById('cal-resource-filter').value = this.selectedCalendarResourceId;
    }

    this.renderCalendarGrid();
  }

  renderCalendarGrid() {
    const tbody = document.getElementById('calendar-grid-body');
    tbody.innerHTML = '';

    const resourceId = parseInt(document.getElementById('cal-resource-filter').value, 10);
    if (!resourceId) return;

    const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    const selectedDateStr = this.selectedCalendarDate.toISOString().split('T')[0];

    const dayBookings = this.bookings.filter(b => {
      if (b.resourceId !== resourceId) return false;
      if (b.status === 'REJECTED' || b.status === 'CANCELLED') return false;
      const bDate = b.startTime.split('T')[0];
      return bDate === selectedDateStr;
    });

    hours.forEach(hour => {
      const tr = document.createElement('tr');
      const timeLabel = `${hour.toString().padStart(2, '0')}:00 - ${(hour + 1).toString().padStart(2, '0')}:00`;

      const hourStart = new Date(this.selectedCalendarDate);
      hourStart.setHours(hour, 0, 0, 0);

      const hourEnd = new Date(this.selectedCalendarDate);
      hourEnd.setHours(hour + 1, 0, 0, 0);

      const matchedBooking = dayBookings.find(b => {
        const bStart = new Date(b.startTime);
        const bEnd = new Date(b.endTime);
        return (bStart < hourEnd && bEnd > hourStart);
      });

      let cellHtml = '';
      if (matchedBooking) {
        const isApproved = matchedBooking.status === 'APPROVED';
        const cssClass = isApproved ? 'booked' : 'pending';
        const statusLabel = isApproved ? 'APPROVED RESERVATION' : 'PENDING APPROVAL';

        cellHtml = `
          <div class="slot-block ${cssClass}">
            <div>
              <div class="slot-title">${this.escapeHtml(matchedBooking.purpose)}</div>
              <div class="slot-subtitle">Reserved by: ${this.escapeHtml(matchedBooking.userName)} (${matchedBooking.userRole})</div>
            </div>
            <div style="font-weight: 700; font-size:0.7rem; margin-top:4px;">${statusLabel}</div>
          </div>
        `;
      } else {
        cellHtml = `
          <div class="slot-block available" onclick="app.bookSpecificSlot(${resourceId}, ${hour})">
            <div>
              <div class="slot-title">Available for IT Reservation</div>
              <div class="slot-subtitle">Click to reserve this 1-hour time slot</div>
            </div>
            <div style="font-weight: 600; font-size:0.75rem;">+ Reserve Slot</div>
          </div>
        `;
      }

      tr.innerHTML = `
        <td style="font-weight: 600; text-align: center;">${timeLabel}</td>
        <td>${cellHtml}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  renderApprovals() {
    const tbody = document.getElementById('approvals-table-body');
    tbody.innerHTML = '';

    let list = this.bookings;
    if (this.approvalFilter === 'PENDING') {
      list = list.filter(b => b.status === 'PENDING');
    }

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--color-text-secondary); padding: 24px;">No ${this.approvalFilter === 'PENDING' ? 'pending' : ''} IT booking requests awaiting approval.</td></tr>`;
      return;
    }

    const curRole = this.currentUser ? this.currentUser.role : null;

    list.forEach(b => {
      const tr = document.createElement('tr');
      const applicantRole = b.userRole;

      let canApprove = false;
      let permissionNote = '';

      if (curRole === 'HOD' || curRole === 'ADMIN') {
        canApprove = true;
      } else if (curRole === 'LAB_ASSISTANT') {
        canApprove = (applicantRole === 'STUDENT_LEAD' || applicantRole === 'PROFESSOR');
        if (!canApprove) permissionNote = 'HOD Approval Required';
      } else if (curRole === 'PROFESSOR') {
        canApprove = (applicantRole === 'STUDENT_LEAD');
        if (!canApprove) permissionNote = 'Requires HOD / Lab Asst Approval';
      } else {
        canApprove = false;
        permissionNote = 'Students Cannot Approve';
      }

      let actions = '';

      if (b.status === 'PENDING') {
        if (canApprove) {
          actions = `
            <div class="action-btn-group">
              <button class="btn-approve" onclick="app.approveBooking(${b.id})">Approve</button>
              <button class="btn-reject" onclick="app.openRejectionModal(${b.id})">Reject</button>
            </div>
          `;
        } else {
          actions = `<span style="font-size:0.75rem; font-weight:600; color:#D97706; background:#FEF3C7; padding:4px 8px; border-radius:4px;">🔒 ${permissionNote}</span>`;
        }
      } else {
        actions = `<span style="font-size:0.8rem; color:var(--color-text-muted);">Processed (${b.status})</span>`;
      }

      tr.innerHTML = `
        <td>#REQ-${b.id}</td>
        <td><strong>${this.escapeHtml(b.resourceName)}</strong></td>
        <td>
          <div class="user-cell">
            <div>
              <div><strong>${this.escapeHtml(b.userName)}</strong></div>
              <div style="font-size:0.75rem; color:var(--color-text-secondary);">${b.userRole} • ${this.escapeHtml(b.userDepartment || 'IT Dept')}</div>
            </div>
          </div>
        </td>
        <td>${this.formatDateTimeRange(b.startTime, b.endTime)}</td>
        <td>${this.escapeHtml(b.purpose)}</td>
        <td>${this.renderStatusBadge(b.status)}</td>
        <td>${actions}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  filterApprovals(filterType) {
    this.approvalFilter = filterType;
    document.getElementById('btn-filter-pending').classList.toggle('active', filterType === 'PENDING');
    document.getElementById('btn-filter-all').classList.toggle('active', filterType === 'ALL');
    this.renderApprovals();
  }

  renderMyBookings() {
    const tbody = document.getElementById('my-bookings-table-body');
    tbody.innerHTML = '';

    if (!this.currentUser) return;
    const userBookings = this.bookings.filter(b => b.userId === this.currentUser.id);

    if (userBookings.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color: var(--color-text-secondary); padding: 24px;">No reservations submitted yet for ${this.escapeHtml(this.currentUser.fullName)}.</td></tr>`;
      return;
    }

    userBookings.forEach(b => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>#REQ-${b.id}</td>
        <td><strong>${this.escapeHtml(b.resourceName)}</strong></td>
        <td>${this.formatDateTimeRange(b.startTime, b.endTime)}</td>
        <td>${b.attendeesCount || 1} Persons</td>
        <td>${this.escapeHtml(b.purpose)}</td>
        <td>${this.renderStatusBadge(b.status)}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  openAddFacilityModal() {
    if (!this.currentUser) {
      this.showToast("Please log in first.", "warning");
      document.getElementById('login-modal').classList.add('active');
      return;
    }

    if (this.currentUser.role === 'STUDENT_LEAD') {
      this.showToast("Permission Denied: Students cannot add facilities. Log in as HOD, Professor, or Lab Assistant.", "warning");
      return;
    }

    document.getElementById('add-facility-modal').classList.add('active');
  }

  closeAddFacilityModal() {
    document.getElementById('add-facility-modal').classList.remove('active');
  }

  async handleAddFacilitySubmit() {
    if (!this.currentUser || this.currentUser.role === 'STUDENT_LEAD') {
      this.showToast("Permission Denied: Only HOD, Faculty, or Lab Asst can add IT facilities.", "error");
      return;
    }

    const name = document.getElementById('facility-name').value.trim();
    const category = document.getElementById('facility-category').value;
    const capacity = parseInt(document.getElementById('facility-capacity').value, 10) || 30;
    const location = document.getElementById('facility-location').value.trim();
    const specifications = document.getElementById('facility-specifications').value.trim();
    const description = document.getElementById('facility-description').value.trim();

    const payload = {
      name: name,
      category: category,
      capacity: capacity,
      location: location,
      specifications: specifications,
      description: description,
      isMaintenance: false,
      iconName: "bot"
    };

    try {
      const response = await fetch(`${this.apiBase}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        this.showToast("Failed to create new IT facility.", "error");
        return;
      }

      const created = await response.json();
      this.closeAddFacilityModal();
      this.showToast(`New IT Facility '${created.name}' added to catalog by ${this.currentUser.fullName}!`, "success");

      document.getElementById('add-facility-form').reset();
      await this.loadAllData();

    } catch (err) {
      console.error(err);
      this.showToast("Error adding IT facility to catalog.", "error");
    }
  }

  openReservationModal(resourceId = null, defaultStart = null, defaultEnd = null) {
    if (!this.currentUser) {
      this.showToast("Please log in first to submit reservations.", "warning");
      document.getElementById('login-modal').classList.add('active');
      return;
    }

    const modal = document.getElementById('reservation-modal');
    document.getElementById('modal-conflict-alert').classList.remove('active');

    if (resourceId) {
      document.getElementById('form-resource-id').value = resourceId;
    }

    const now = new Date();
    const start = defaultStart || new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0);
    const end = defaultEnd || new Date(start.getTime() + 60 * 60 * 1000);

    document.getElementById('form-start-time').value = this.toLocalISOString(start);
    document.getElementById('form-end-time').value = this.toLocalISOString(end);

    modal.classList.add('active');
  }

  closeReservationModal() {
    document.getElementById('reservation-modal').classList.remove('active');
  }

  quickBookResource(resourceId) {
    this.openReservationModal(resourceId);
  }

  bookSpecificSlot(resourceId, hour) {
    const start = new Date(this.selectedCalendarDate);
    start.setHours(hour, 0, 0, 0);

    const end = new Date(this.selectedCalendarDate);
    end.setHours(hour + 1, 0, 0, 0);

    this.openReservationModal(resourceId, start, end);
  }

  async handleReservationSubmit() {
    if (!this.currentUser) {
      this.showToast("Please log in to submit a request", "error");
      return;
    }

    const resourceId = parseInt(document.getElementById('form-resource-id').value, 10);
    const startTimeVal = document.getElementById('form-start-time').value;
    const endTimeVal = document.getElementById('form-end-time').value;
    const purpose = document.getElementById('form-purpose').value.trim();
    const attendeesCount = parseInt(document.getElementById('form-attendees').value, 10) || 1;

    const alertBox = document.getElementById('modal-conflict-alert');
    alertBox.classList.remove('active');

    const requestData = {
      resourceId: resourceId,
      userId: this.currentUser.id,
      startTime: startTimeVal,
      endTime: endTimeVal,
      purpose: purpose,
      attendeesCount: attendeesCount
    };

    try {
      const response = await fetch(`${this.apiBase}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      });

      if (!response.ok) {
        const errData = await response.json();
        const msg = errData.message || "Reservation conflict or validation failure";
        
        document.getElementById('modal-conflict-message').textContent = msg;
        alertBox.classList.add('active');
        this.showToast(msg, 'error');
        return;
      }

      const createdBooking = await response.json();
      this.closeReservationModal();
      this.showToast(`IT Reservation request #${createdBooking.id} submitted successfully!`, 'success');

      await this.loadAllData();

    } catch (err) {
      console.error("Error creating reservation:", err);
      this.showToast("Failed to submit reservation request.", "error");
    }
  }

  async approveBooking(bookingId) {
    if (!this.currentUser) return;

    try {
      const response = await fetch(`${this.apiBase}/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'APPROVED',
          approverUserId: this.currentUser.id
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        this.showToast(errData.message || "Approval denied due to permission hierarchy or time conflict.", "error");
        return;
      }

      this.showToast(`Booking request #${bookingId} approved by ${this.currentUser.fullName}!`, 'success');
      await this.loadAllData();
    } catch (err) {
      console.error(err);
      this.showToast("Error approving request", "error");
    }
  }

  openRejectionModal(bookingId) {
    this.pendingRejectBookingId = bookingId;
    document.getElementById('rejection-reason-input').value = '';
    document.getElementById('rejection-modal').classList.add('active');
  }

  closeRejectionModal() {
    document.getElementById('rejection-modal').classList.remove('active');
    this.pendingRejectBookingId = null;
  }

  async handleConfirmReject() {
    if (!this.pendingRejectBookingId || !this.currentUser) return;

    const reason = document.getElementById('rejection-reason-input').value.trim();

    try {
      const response = await fetch(`${this.apiBase}/bookings/${this.pendingRejectBookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'REJECTED',
          rejectionReason: reason,
          approverUserId: this.currentUser.id
        })
      });

      if (response.ok) {
        this.showToast(`Booking request #${this.pendingRejectBookingId} rejected.`, 'info');
        this.closeRejectionModal();
        await this.loadAllData();
      } else {
        const errData = await response.json();
        this.showToast(errData.message || "Failed to reject request", "error");
      }
    } catch (err) {
      console.error(err);
      this.showToast("Error processing rejection", "error");
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span>${type === 'success' ? '✅' : (type === 'error' ? '⚠️' : 'ℹ️')}</span>
      <div>${this.escapeHtml(message)}</div>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  }

  formatDateTimeRange(startStr, endStr) {
    if (!startStr || !endStr) return '';
    const d1 = new Date(startStr);
    const d2 = new Date(endStr);

    const dateFormatted = d1.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const t1 = d1.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    const t2 = d2.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    return `${dateFormatted}, ${t1} – ${t2}`;
  }

  formatCategoryName(cat) {
    const map = {
      'SPECIALIZED_LAB': 'Specialized IT Lab',
      'PROJECTOR': 'IT Auditorium & Projector',
      'WORKSTATION': 'GPU Workstation Node',
      'VR_AR_KIT': 'VR/AR Kit',
      'SMARTBOARD': 'IT Smartboard'
    };
    return map[cat] || cat;
  }

  renderStatusBadge(status) {
    if (status === 'APPROVED') return `<span class="status-badge status-available">APPROVED</span>`;
    if (status === 'PENDING') return `<span class="status-badge status-maintenance">PENDING</span>`;
    if (status === 'REJECTED') return `<span class="status-badge status-booked">REJECTED</span>`;
    return `<span class="status-badge">${status}</span>`;
  }

  toLocalISOString(date) {
    const pad = (num) => num.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[m]);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new SmartReservationApp();
});
