/* MediVault Stitch UI Javascript Application */

// Global State
const State = {
  user: {
    username: 'Guest',
    role: 'staff' // Default fallback
  },
  currentPage: 'dashboard',
  data: {
    medicines: [],
    suppliers: [],
    purchases: [],
    alerts: []
  },
  filters: {
    medicines: { search: '', category: '', status: '', page: 1, sortBy: '', sortOrder: 'asc' },
    suppliers: { search: '', page: 1 },
    purchases: { search: '', status: '', page: 1 },
    alerts: { tab: 'all', page: 1 },
    reports: { dateRange: '30', supplier: '', category: '' }
  },
  reviewedAlerts: JSON.parse(localStorage.getItem('mv_reviewed_alerts') || '[]'),
  notifications: [],
  charts: {},
  systemInfo: {
    os: 'Windows Server',
    database: 'MongoDB 6.0.4',
    server: 'Flask/Python 3.10',
    uptime: '14 days, 6 hours'
  }
};

const ITEMS_PER_PAGE = 10;

// Initialize Application
document.addEventListener('DOMContentLoaded', async () => {
  // Read user state from DOM
  const appStateEl = document.getElementById('appState');
  if (appStateEl) {
    State.user.role = appStateEl.getAttribute('data-role') || 'staff';
    State.user.username = appStateEl.getAttribute('data-username') || 'Guest';
  }

  // Load custom profile information if stored in localStorage
  const savedProfile = localStorage.getItem(`mv_profile_${State.user.username}`);
  if (savedProfile) {
    State.profile = JSON.parse(savedProfile);
  } else {
    State.profile = {
      fullName: State.user.username === 'admin' ? 'Dr. Sarah Jenkins' : 'Staff Assistant',
      email: State.user.username === 'admin' ? 's.jenkins@medivault.com' : 'staff@medivault.com',
      bio: State.user.username === 'admin' ? 'Primary contact for controlled substance inventory compliance auditing.' : 'General hospital inventory staff.',
      avatarUrl: ''
    };
  }

  setupEventListeners();
  setupRoleUI();
  await refreshAllData();
  
  // Set default page
  setPage(State.currentPage);
});

// Setup UI elements based on Role
function setupRoleUI() {
  const isStaff = State.user.role === 'staff';
  
  // Update Profile elements in Sidebar
  document.getElementById('sidebarUserName').textContent = State.profile.fullName;
  document.getElementById('sidebarUserRole').textContent = State.user.role.toUpperCase();
  document.getElementById('sidebarUserAvatar').textContent = State.profile.fullName.split(' ').map(n => n[0]).join('');

  // Staff read-only restrictions
  if (isStaff) {
    // Hide write actions
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
    // Disable form fields/buttons
    document.querySelectorAll('.admin-only-btn').forEach(btn => {
      btn.disabled = true;
      btn.style.opacity = '0.5';
      btn.style.cursor = 'not-allowed';
    });
  }
}

// Fetch helper with standard headers
async function fetchApi(url, options = {}) {
  const defaultHeaders = { 'Content-Type': 'application/json' };
  options.headers = { ...defaultHeaders, ...options.headers };
  
  try {
    const res = await fetch(url, options);
    if (!res.ok) {
      if (res.status === 401) {
        alert('Session expired. Please log in.');
        window.location.reload();
      }
      if (res.status === 403) {
        const errData = await res.json();
        throw new Error(errData.error || 'Access Denied');
      }
      throw new Error(`API Error: ${res.statusText}`);
    }
    return await res.json();
  } catch (err) {
    console.error(err);
    // Suppress alert popups for normal GETs to prevent UI locks, but log it
    if (options.method && options.method !== 'GET') {
      alert(`Error: ${err.message}`);
    }
    return null;
  }
}

// Refreshes the local dataset cache from Flask APIs
async function refreshAllData() {
  showGlobalSpinner(true);
  try {
    const [medicines, suppliers, purchases, dashboard] = await Promise.all([
      fetchApi('/api/medicines'),
      fetchApi('/api/suppliers'),
      fetchApi('/api/purchases'),
      fetchApi('/api/dashboard')
    ]);

    State.data.medicines = medicines || [];
    State.data.suppliers = suppliers || [];
    State.data.purchases = purchases || [];
    
    // In app.py /api/dashboard returns alerts directly as list
    if (dashboard && dashboard.alerts) {
      State.data.alerts = dashboard.alerts;
    } else {
      const alerts = await fetchApi('/api/alerts');
      State.data.alerts = alerts || [];
    }

    generateNotifications();
  } catch (err) {
    console.error('Failed to reload data', err);
  } finally {
    showGlobalSpinner(false);
  }
}

// Generate active notifications for bell dropdown based on database state
function generateNotifications() {
  const list = [];
  
  // Expiry notifications (Expired & Expiring within 30 days)
  State.data.alerts.forEach(alert => {
    let type = 'info';
    if (alert.severity === 'critical') type = 'critical';
    else if (alert.severity === 'warning') type = 'warning';
    
    let timeStr = 'Just now';
    if (alert.type === 'expired') {
      list.push({
        id: alert.id + '_notif_exp',
        type: 'critical',
        title: 'Critical Alert: Expired Stock',
        desc: `${alert.medicine} is EXPIRED. Remove immediately.`,
        time: 'Just now'
      });
    } else if (alert.type === 'expiry_soon') {
      list.push({
        id: alert.id + '_notif_soon',
        type: 'warning',
        title: 'Expiry Warning',
        desc: `${alert.medicine} - ${alert.message}.`,
        time: '2 hours ago'
      });
    } else if (alert.type === 'low_stock') {
      list.push({
        id: alert.id + '_notif_low',
        type: 'warning',
        title: 'Low Stock Warning',
        desc: `${alert.medicine} - ${alert.message}.`,
        time: '1 hour ago'
      });
    }
  });

  // Recent delivery notification (mocked from purchases)
  if (State.data.purchases.length > 0) {
    const recent = State.data.purchases[State.data.purchases.length - 1];
    list.push({
      id: recent.id + '_notif_purch',
      type: 'info',
      title: 'Procurement Logged',
      desc: `Purchase order logged for ${recent.medicine_name} from ${recent.supplier}.`,
      time: '4 hours ago'
    });
  }

  State.notifications = list;
  renderNotificationsDropdown();
}

function showGlobalSpinner(show) {
  const spinner = document.getElementById('globalSpinner');
  if (spinner) {
    spinner.style.display = show ? 'flex' : 'none';
  }
}

// Navigation
function setPage(pageId) {
  State.currentPage = pageId;
  
  // Update section active classes
  document.querySelectorAll('.section-container').forEach(el => el.classList.remove('active'));
  const activeSection = document.getElementById(`section-${pageId}`);
  if (activeSection) activeSection.classList.add('active');

  // Update menu active states
  document.querySelectorAll('.menu-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === pageId);
  });

  // Close mobile sidebar if open
  closeMobileSidebar();

  // Close notifications dropdown
  document.getElementById('notifDropdown').classList.remove('show');

  // Trigger page render
  switch (pageId) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'medicines':
      renderMedicines();
      break;
    case 'suppliers':
      renderSuppliers();
      break;
    case 'purchases':
      renderPurchases();
      break;
    case 'alerts':
      renderAlerts();
      break;
    case 'reports':
      renderReports();
      break;
    case 'settings':
      renderSettings();
      break;
  }
}

function closeMobileSidebar() {
  document.getElementById('sidebarShell').classList.remove('mobile-show');
  document.getElementById('sidebarBackdrop').classList.remove('show');
}

function toggleMobileSidebar() {
  document.getElementById('sidebarShell').classList.add('mobile-show');
  document.getElementById('sidebarBackdrop').classList.add('show');
}

// Setup Event Listeners
function setupEventListeners() {
  // Sidebar clicks
  document.querySelectorAll('.menu-item').forEach(btn => {
    btn.addEventListener('click', () => {
      setPage(btn.dataset.page);
    });
  });

  // Sidebar header add entry shortcut
  const addBtn = document.getElementById('sidebarAddEntryBtn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      if (State.user.role === 'staff') {
        alert('Access denied: Staff is read-only.');
        return;
      }
      openModal('medicineAddModal');
    });
  }

  // Hamburger toggle
  const toggleBtn = document.getElementById('menuToggleBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleMobileSidebar);
  }

  // Backdrop click to close sidebar
  const backdrop = document.getElementById('sidebarBackdrop');
  if (backdrop) {
    backdrop.addEventListener('click', closeMobileSidebar);
  }

  // Bell icon click to show notifications
  const bellBtn = document.getElementById('bellIconBtn');
  const dropdown = document.getElementById('notifDropdown');
  if (bellBtn && dropdown) {
    bellBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('show');
    });
    
    // Close dropdown on click outside
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target) && e.target !== bellBtn && !bellBtn.contains(e.target)) {
        dropdown.classList.remove('show');
      }
    });
  }

  // Global search bar handler
  const globSearch = document.getElementById('globalSearchBar');
  if (globSearch) {
    globSearch.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      handleGlobalSearch(q);
    });
  }

  // Medicines UI inputs
  const medSearch = document.getElementById('medSearchInput');
  if (medSearch) {
    medSearch.addEventListener('input', (e) => {
      State.filters.medicines.search = e.target.value;
      State.filters.medicines.page = 1;
      renderMedicinesTable();
    });
  }
  
  const medCatFilter = document.getElementById('medCategoryFilter');
  if (medCatFilter) {
    medCatFilter.addEventListener('change', (e) => {
      State.filters.medicines.category = e.target.value;
      State.filters.medicines.page = 1;
      renderMedicinesTable();
    });
  }

  const medStatFilter = document.getElementById('medStatusFilter');
  if (medStatFilter) {
    medStatFilter.addEventListener('change', (e) => {
      State.filters.medicines.status = e.target.value;
      State.filters.medicines.page = 1;
      renderMedicinesTable();
    });
  }

  const medSortFilter = document.getElementById('medSortFilter');
  if (medSortFilter) {
    medSortFilter.addEventListener('change', (e) => {
      const value = e.target.value;
      const f = State.filters.medicines;
      if (value === 'name_asc') {
        f.sortBy = 'name';
        f.sortOrder = 'asc';
      } else if (value === 'qty_asc') {
        f.sortBy = 'quantity';
        f.sortOrder = 'asc';
      } else if (value === 'qty_desc') {
        f.sortBy = 'quantity';
        f.sortOrder = 'desc';
      } else if (value === 'expiry_asc') {
        f.sortBy = 'expiry_date';
        f.sortOrder = 'asc';
      } else {
        f.sortBy = '';
        f.sortOrder = 'asc';
      }
      f.page = 1;
      renderMedicinesTable();
    });
  }

  // Clear inline validation errors as the user edits Add/Edit Medicine fields
  ['', 'edit_'].forEach(prefix => {
    VALIDATED_MEDICINE_FIELDS.forEach(field => {
      const id = `${prefix}${field}`;
      const el = document.getElementById(id);
      if (el) {
        const eventType = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(eventType, () => clearMedicineFieldError(id));
      }
    });
  });

  // Suppliers UI inputs
  const supSearch = document.getElementById('supSearchInput');
  if (supSearch) {
    supSearch.addEventListener('input', (e) => {
      State.filters.suppliers.search = e.target.value;
      State.filters.suppliers.page = 1;
      renderSuppliersTable();
    });
  }

  // Purchases UI inputs
  const purSearch = document.getElementById('purSearchInput');
  if (purSearch) {
    purSearch.addEventListener('input', (e) => {
      State.filters.purchases.search = e.target.value;
      State.filters.purchases.page = 1;
      renderPurchasesTable();
    });
  }
  
  const purStatFilter = document.getElementById('purStatusFilter');
  if (purStatFilter) {
    purStatFilter.addEventListener('change', (e) => {
      State.filters.purchases.status = e.target.value;
      State.filters.purchases.page = 1;
      renderPurchasesTable();
    });
  }

  // Alerts Tabs
  document.querySelectorAll('.alert-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.alert-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      State.filters.alerts.tab = tab.dataset.tab;
      State.filters.alerts.page = 1;
      renderAlertsList();
    });
  });

  // Report Date, Supplier, Category filters
  const repDate = document.getElementById('repDateFilter');
  if (repDate) {
    repDate.addEventListener('change', (e) => {
      State.filters.reports.dateRange = e.target.value;
      renderReports();
    });
  }
  const repSup = document.getElementById('repSupplierFilter');
  if (repSup) {
    repSup.addEventListener('change', (e) => {
      State.filters.reports.supplier = e.target.value;
      renderReports();
    });
  }
  const repCat = document.getElementById('repCategoryFilter');
  if (repCat) {
    repCat.addEventListener('change', (e) => {
      State.filters.reports.category = e.target.value;
      renderReports();
    });
  }

  // Auto total price calculation in Purchases
  const purQty = document.getElementById('pQuantity');
  const purCost = document.getElementById('pCost');
  const purTotal = document.getElementById('pTotalCostVal');
  if (purQty && purCost) {
    const calc = () => {
      const q = parseFloat(purQty.value) || 0;
      const c = parseFloat(purCost.value) || 0;
      purTotal.textContent = `$${(q * c).toFixed(2)}`;
    };
    purQty.addEventListener('input', calc);
    purCost.addEventListener('input', calc);
  }

  // Settings Tabs
  document.querySelectorAll('.settings-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.settings-nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`settings-panel-${btn.dataset.panel}`).classList.add('active');
    });
  });
}

// Global Search Routing
function handleGlobalSearch(query) {
  if (!query) return;
  // If search query is entered, we route the user to Medicines or Suppliers based on current view,
  // or default to Medicines, and input it in their respective search input.
  if (State.currentPage !== 'medicines' && State.currentPage !== 'suppliers') {
    setPage('medicines');
  }
  
  if (State.currentPage === 'medicines') {
    const medSearchInput = document.getElementById('medSearchInput');
    if (medSearchInput) {
      medSearchInput.value = query;
      State.filters.medicines.search = query;
      State.filters.medicines.page = 1;
      renderMedicinesTable();
    }
  } else if (State.currentPage === 'suppliers') {
    const supSearchInput = document.getElementById('supSearchInput');
    if (supSearchInput) {
      supSearchInput.value = query;
      State.filters.suppliers.search = query;
      State.filters.suppliers.page = 1;
      renderSuppliersTable();
    }
  }
}

// Modals Handling
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('show');
    // Pre-fill default dates for date pickers
    const dateInput = modal.querySelector('input[type="date"]');
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('show');
  }
}

// Destroy existing Chart to prevent overlapping on canvas
function destroyChart(name) {
  if (State.charts[name]) {
    State.charts[name].destroy();
    delete State.charts[name];
  }
}

// Notification Dropdown rendering
function renderNotificationsDropdown() {
  const listEl = document.getElementById('notifDropdownList');
  const badgeEl = document.getElementById('notifBellBadge');
  
  if (!listEl) return;
  
  const unreadCount = State.notifications.length;
  if (badgeEl) {
    if (unreadCount > 0) {
      badgeEl.textContent = unreadCount;
      badgeEl.style.display = 'flex';
    } else {
      badgeEl.style.display = 'none';
    }
  }
  
  if (unreadCount === 0) {
    listEl.innerHTML = `
      <div class="empty-state" style="padding: 24px;">
        <i data-lucide="bell-off" style="color: var(--text-light); width: 32px; height: 32px;"></i>
        <div class="state-title" style="margin-top: 8px; font-size: 0.9rem;">All caught up!</div>
        <div class="state-desc" style="font-size: 0.75rem;">No new notifications.</div>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  listEl.innerHTML = State.notifications.map(notif => `
    <div class="notif-item unread" onclick="handleNotificationClick('${notif.id}')">
      <div class="notif-icon ${notif.type}">
        <i data-lucide="${notif.type === 'critical' ? 'alert-triangle' : notif.type === 'warning' ? 'clock' : 'truck'}" style="width:16px;height:16px;"></i>
      </div>
      <div class="notif-body">
        <div class="notif-title">${notif.title}</div>
        <div class="notif-desc">${notif.desc}</div>
        <div class="notif-time">${notif.time}</div>
      </div>
    </div>
  `).join('');
  
  lucide.createIcons();
}

function handleNotificationClick(notifId) {
  // Clear that specific notification
  State.notifications = State.notifications.filter(n => n.id !== notifId);
  renderNotificationsDropdown();
  
  // Route appropriately
  if (notifId.includes('_notif_exp') || notifId.includes('_notif_soon') || notifId.includes('_notif_low')) {
    setPage('alerts');
  } else if (notifId.includes('_notif_purch')) {
    setPage('purchases');
  }
}

function markAllNotificationsRead() {
  State.notifications = [];
  renderNotificationsDropdown();
}


/* ==========================================
   SCREEN 1: DASHBOARD
============================================= */
function renderDashboard() {
  // Update header subtext
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  document.getElementById('headerLastUpdated').textContent = `Last updated: Today at ${timeStr}`;

  const meds = State.data.medicines;
  const sups = State.data.suppliers;
  const pur = State.data.purchases;
  const alerts = State.data.alerts;

  // Calculators
  const totalMeds = meds.length;
  const lowStockCount = alerts.filter(a => a.type === 'low_stock').length;
  const expiredCount = alerts.filter(a => a.type === 'expired').length;
  const expiringSoonCount = alerts.filter(a => a.type === 'expiry_soon').length;
  const totalSuppliers = sups.length;
  
  const totalVal = meds.reduce((acc, m) => acc + (parseInt(m.quantity || 0) * parseFloat(m.cost_per_unit || 0)), 0);

  // Set values in elements
  document.getElementById('dashTotalMeds').textContent = totalMeds.toLocaleString();
  document.getElementById('dashLowStock').textContent = lowStockCount;
  document.getElementById('dashExpired').textContent = expiredCount;
  document.getElementById('dashExpiringSoon').textContent = expiringSoonCount;
  document.getElementById('dashTotalVal').textContent = `$${(totalVal / 1e6).toFixed(2)}M`;
  document.getElementById('dashTotalSuppliers').textContent = totalSuppliers;

  // Right Alerts list count badge
  const unreadAlerts = alerts.filter(a => !State.reviewedAlerts.includes(a.id));
  const alertsBadge = document.getElementById('dashAlertsBadge');
  if (alertsBadge) {
    if (unreadAlerts.length > 0) {
      alertsBadge.textContent = `${unreadAlerts.length} New`;
      alertsBadge.style.display = 'block';
    } else {
      alertsBadge.style.display = 'none';
    }
  }

  // Draw Charts
  drawDashboardCharts();

  // Load Recent Purchases (up to 3)
  const recentPurchList = document.getElementById('dashRecentPurchasesList');
  if (recentPurchList) {
    const recentPurchases = [...pur].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
    if (recentPurchases.length === 0) {
      recentPurchList.innerHTML = `<tr><td colspan="6" class="empty-state">No purchases recorded yet.</td></tr>`;
    } else {
      recentPurchList.innerHTML = recentPurchases.map(p => {
        const formattedTotal = parseFloat(p.total_cost || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return `
          <tr>
            <td class="item-bold-name">${p.medicine_name}</td>
            <td>${p.supplier}</td>
            <td>${parseInt(p.quantity || 0).toLocaleString()}</td>
            <td>${p.date}</td>
            <td class="item-bold-name">$${formattedTotal}</td>
            <td>
              <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="viewPurchaseDetails('${p.id}')">View</button>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  // Load Critical Alerts right panel (up to 4 unreviewed alerts)
  const criticalPanel = document.getElementById('dashCriticalAlertsList');
  if (criticalPanel) {
    const activeAlerts = alerts.filter(a => !State.reviewedAlerts.includes(a.id)).slice(0, 4);
    if (activeAlerts.length === 0) {
      criticalPanel.innerHTML = `
        <div class="empty-state" style="padding: 30px;">
          <i data-lucide="check-circle" style="color: var(--success); width: 36px; height: 36px;"></i>
          <div class="state-title" style="margin-top: 10px;">Zero Critical Alerts!</div>
          <div class="state-desc">All medicines are healthy and fully stocked.</div>
        </div>
      `;
    } else {
      criticalPanel.innerHTML = activeAlerts.map(a => {
        let typeClass = '';
        let badgeText = '';
        
        if (a.type === 'expired') {
          typeClass = 'expired';
          badgeText = 'Expired';
        } else if (a.type === 'low_stock') {
          typeClass = 'low_stock';
          badgeText = a.message.includes('0') ? 'Out of Stock' : 'Low Stock';
        } else {
          typeClass = 'expiry_soon';
          badgeText = 'Expiring Soon';
        }

        return `
          <div class="alert-card-item ${typeClass}">
            <div class="alert-card-header">
              <div class="alert-card-title">
                <i data-lucide="${a.type === 'expired' ? 'alert-triangle' : 'clock'}" style="width:16px;height:16px;"></i>
                <span>${a.medicine}</span>
              </div>
              <span class="badge ${typeClass === 'expired' ? 'danger' : 'warning'}">${badgeText}</span>
            </div>
            <div class="alert-card-desc">${a.message}. Immediate inspection is advised.</div>
            <a href="#" class="alert-card-link" onclick="e => e.preventDefault(); viewMedicineDetailsById('${a.id}')">View details &rarr;</a>
          </div>
        `;
      }).join('');
    }
  }

  lucide.createIcons();
}

function drawDashboardCharts() {
  const meds = State.data.medicines;
  const alerts = State.data.alerts;

  // 1. Stock Distribution (In Stock, Low Stock, Out of Stock, Expired)
  let expiredCount = 0;
  let outOfStockCount = 0;
  let lowStockCount = 0;
  let healthyStockCount = 0;

  meds.forEach(m => {
    const qty = parseInt(m.quantity || 0);
    const min = parseInt(m.min_stock || 100);
    const expiry = m.expiry_date || m.expiry;
    
    // Check if expired
    const isExpired = expiry && new Date(expiry) < new Date();
    
    if (isExpired) {
      expiredCount++;
    } else if (qty === 0) {
      outOfStockCount++;
    } else if (qty < min) {
      lowStockCount++;
    } else {
      healthyStockCount++;
    }
  });

  destroyChart('dashStockDist');
  const stockCtx = document.getElementById('chartStockDistribution');
  if (stockCtx) {
    State.charts['dashStockDist'] = new Chart(stockCtx, {
      type: 'doughnut',
      data: {
        labels: ['In Stock', 'Low Stock', 'Out of Stock', 'Expired'],
        datasets: [{
          data: [healthyStockCount, lowStockCount, outOfStockCount, expiredCount],
          backgroundColor: ['#10b981', '#f59e0b', '#64748b', '#ef4444'],
          borderWidth: 2,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, font: { family: 'Inter', size: 11 } }
          }
        },
        cutout: '65%'
      }
    });
  }

  // 2. Expiry Status (Healthy, Expiring Soon, Expired)
  let expiringSoonCount = 0;
  let healthyExpiryCount = 0;
  
  const today = new Date();
  meds.forEach(m => {
    const expiry = m.expiry_date || m.expiry;
    if (!expiry) {
      healthyExpiryCount++;
      return;
    }
    const expDate = new Date(expiry);
    const daysLeft = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));
    
    if (daysLeft < 0) {
      // Already counted in expiredCount above
    } else if (daysLeft <= 30) {
      expiringSoonCount++;
    } else {
      healthyExpiryCount++;
    }
  });

  destroyChart('dashExpiryStatus');
  const expiryCtx = document.getElementById('chartExpiryStatus');
  if (expiryCtx) {
    State.charts['dashExpiryStatus'] = new Chart(expiryCtx, {
      type: 'bar',
      data: {
        labels: ['Healthy', 'Expiring Soon', 'Expired'],
        datasets: [{
          label: 'Medicines',
          data: [healthyExpiryCount, expiringSoonCount, expiredCount],
          backgroundColor: ['#10b981', '#0a52c6', '#ef4444'],
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { grid: { display: false }, ticks: { font: { family: 'Inter' } } },
          x: { grid: { display: false }, ticks: { font: { family: 'Inter' } } }
        }
      }
    });
  }
}


/* ==========================================
   SCREEN 2: MEDICINES
============================================= */
function renderMedicines() {
  const meds = State.data.medicines;
  const alerts = State.data.alerts;

  // Render Mini KPIs
  const totalMeds = meds.length;
  const expiredCount = alerts.filter(a => a.type === 'expired').length;
  const lowStockCount = alerts.filter(a => a.type === 'low_stock').length;
  const inStockCount = meds.filter(m => parseInt(m.quantity || 0) >= parseInt(m.min_stock || 100)).length;

  document.getElementById('medStatTotal').textContent = totalMeds.toLocaleString();
  document.getElementById('medStatInStock').textContent = inStockCount.toLocaleString();
  document.getElementById('medStatLowStock').textContent = lowStockCount;
  document.getElementById('medStatExpired').textContent = expiredCount;

  // Populate Add/Edit Supplier Selects and Category Filter
  populateSupplierDropdowns();
  populateCategoryFilter();

  // Load table content
  renderMedicinesTable();
}

function populateCategoryFilter() {
  const select = document.getElementById('medCategoryFilter');
  if (!select) return;

  const defaultCategories = ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Ointment'];
  const seen = new Set();
  const categories = [];

  defaultCategories.forEach(cat => {
    const key = cat.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      categories.push(cat);
    }
  });

  const extraCategories = [];
  State.data.medicines.forEach(m => {
    const cat = (m.category || '').trim();
    const key = cat.toLowerCase();
    if (cat && !seen.has(key)) {
      seen.add(key);
      extraCategories.push(cat);
    }
  });
  extraCategories.sort((a, b) => a.localeCompare(b));
  categories.push(...extraCategories);

  const currentValue = State.filters.medicines.category;
  select.innerHTML = '';

  const allOption = document.createElement('option');
  allOption.value = '';
  allOption.textContent = 'All Categories';
  select.appendChild(allOption);

  categories.forEach(cat => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    select.appendChild(option);
  });

  const matchesCurrent = currentValue && categories.some(c => c.toLowerCase() === currentValue.toLowerCase());
  if (matchesCurrent) {
    const matched = categories.find(c => c.toLowerCase() === currentValue.toLowerCase());
    select.value = matched;
    State.filters.medicines.category = matched;
  } else {
    select.value = '';
    State.filters.medicines.category = '';
  }
}

function populateSupplierDropdowns() {
  const dropdowns = ['mSupplier', 'edit_mSupplier', 'pSupplier'];
  const opts = State.data.suppliers.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
  
  dropdowns.forEach(id => {
    const select = document.getElementById(id);
    if (select) {
      const placeholder = select.querySelector('option[value=""]') ? '<option value="">Select Supplier</option>' : '';
      select.innerHTML = placeholder + opts;
    }
  });
}

function renderMedicinesTable() {
  const tbody = document.getElementById('medicinesTableBody');
  if (!tbody) return;

  const f = State.filters.medicines;
  let list = [...State.data.medicines];

  // Apply Search (Matches Name or Generic Name or ID)
  if (f.search) {
    const q = f.search.toLowerCase().trim();
    list = list.filter(m => 
      (m.name || '').toLowerCase().includes(q) || 
      (m.generic_name || '').toLowerCase().includes(q) ||
      (m.id || '').toLowerCase().includes(q)
    );
  }

  // Apply Category Filter
  if (f.category) {
    list = list.filter(m => (m.category || '').toLowerCase() === f.category.toLowerCase());
  }

  // Apply Status Filter
  if (f.status) {
    const today = new Date();
    list = list.filter(m => {
      const qty = parseInt(m.quantity || 0);
      const min = parseInt(m.min_stock || 100);
      const expiry = m.expiry_date || m.expiry;
      const isExpired = expiry && new Date(expiry) < today;

      if (f.status === 'expired') return isExpired;
      if (f.status === 'low_stock') return !isExpired && qty < min;
      if (f.status === 'in_stock') return !isExpired && qty >= min;
      return true;
    });
  }

  // Sorting
  if (f.sortBy) {
    list.sort((a, b) => {
      if (f.sortBy === 'expiry_date') {
        const parseExpiry = (raw) => {
          if (!raw) return null;
          const ts = Date.parse(raw);
          return Number.isNaN(ts) ? null : ts;
        };
        const dateA = parseExpiry(a.expiry_date || a.expiry);
        const dateB = parseExpiry(b.expiry_date || b.expiry);
        if (dateA === null && dateB === null) return 0;
        if (dateA === null) return 1;
        if (dateB === null) return -1;
        return f.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
      }

      let valA = a[f.sortBy] ?? '';
      let valB = b[f.sortBy] ?? '';
      
      if (f.sortBy === 'quantity' || f.sortBy === 'min_stock' || f.sortBy === 'cost_per_unit') {
        valA = parseFloat(valA) || 0;
        valB = parseFloat(valB) || 0;
      } else {
        valA = valA.toString().toLowerCase();
        valB = valB.toString().toLowerCase();
      }

      if (valA < valB) return f.sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return f.sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Pagination
  const totalCount = list.length;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE) || 1;
  if (f.page > totalPages) f.page = totalPages;

  const startIndex = (f.page - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalCount);
  const pageList = list.slice(startIndex, endIndex);

  // Render Table
  if (pageList.length === 0) {
    const searchQuery = f.search.trim();
    const emptyDesc = searchQuery
      ? `No results matched "${escapeHtml(searchQuery)}". Try a different search or adjust your filters.`
      : 'Try clearing filters or search query to find your items.';
    const clearSearchBtn = searchQuery
      ? `<button type="button" class="btn btn-secondary" onclick="clearMedicineSearch()">Clear Search</button>`
      : '';

    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-state">
            <i data-lucide="search-x" style="width:40px;height:40px;color:var(--text-light);"></i>
            <div class="state-title">No medicines found</div>
            <div class="state-desc">${emptyDesc}</div>
            ${clearSearchBtn}
          </div>
        </td>
      </tr>
    `;
    updatePaginationControls('medPagination', f.page, totalPages, totalCount, startIndex, endIndex);
    lucide.createIcons();
    return;
  }

  const today = new Date();
  tbody.innerHTML = pageList.map(m => {
    const qty = parseInt(m.quantity || 0);
    const min = parseInt(m.min_stock || 100);
    const expiry = m.expiry_date || m.expiry || '-';
    
    const isExpired = expiry !== '-' && new Date(expiry) < today;
    const isLowStock = !isExpired && qty < min;
    
    let rowClass = '';
    let statusBadge = '';
    
    if (isExpired) {
      rowClass = 'row-danger-bg';
      statusBadge = `<span class="badge danger"><span class="badge-dot danger"></span>Expired</span>`;
    } else if (isLowStock) {
      rowClass = 'row-warning-bg';
      statusBadge = `<span class="badge warning"><span class="badge-dot warning"></span>Low Stock</span>`;
    } else {
      statusBadge = `<span class="badge success"><span class="badge-dot success"></span>In Stock</span>`;
    }

    const actionMenu = State.user.role === 'admin' ? `
      <div class="table-actions">
        <button class="action-icon-btn" title="View details" onclick="viewMedicineDetails('${m.id}')">
          <i data-lucide="eye" style="width:16px;height:16px;"></i>
        </button>
        <button class="action-icon-btn" title="Edit medicine" onclick="openEditMedicineModal('${m.id}')">
          <i data-lucide="edit-2" style="width:16px;height:16px;"></i>
        </button>
        <button class="action-icon-btn delete" title="Delete medicine" onclick="confirmDeleteMedicine('${m.id}')">
          <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
        </button>
      </div>
    ` : `
      <div class="table-actions">
        <button class="action-icon-btn" title="View details" onclick="viewMedicineDetails('${m.id}')">
          <i data-lucide="eye" style="width:16px;height:16px;"></i>
        </button>
      </div>
    `;

    return `
      <tr class="${rowClass}">
        <td class="item-bold-name">
          <div>${m.name}</div>
          <div class="item-subtext">${m.generic_name || 'Generic Name'}</div>
        </td>
        <td>${m.category || 'General'}</td>
        <td class="${isLowStock || isExpired ? 'item-bold-name' : ''}" style="${isLowStock || isExpired ? 'color:var(--danger-text)' : ''}">${qty.toLocaleString()}</td>
        <td>${min.toLocaleString()}</td>
        <td>${m.supplier || '-'}</td>
        <td>${expiry}</td>
        <td>${statusBadge}</td>
        <td>${actionMenu}</td>
      </tr>
    `;
  }).join('');

  updatePaginationControls('medPagination', f.page, totalPages, totalCount, startIndex, endIndex, (newPage) => {
    State.filters.medicines.page = newPage;
    renderMedicinesTable();
  });

  lucide.createIcons();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function clearMedicineSearch() {
  State.filters.medicines.search = '';
  State.filters.medicines.page = 1;
  const medSearch = document.getElementById('medSearchInput');
  if (medSearch) {
    medSearch.value = '';
    medSearch.focus();
  }
  renderMedicinesTable();
}

function sortMedicines(field) {
  const f = State.filters.medicines;
  if (f.sortBy === field) {
    f.sortOrder = f.sortOrder === 'asc' ? 'desc' : 'asc';
  } else {
    f.sortBy = field;
    f.sortOrder = 'asc';
  }

  const sortSelect = document.getElementById('medSortFilter');
  if (sortSelect) {
    const key = `${f.sortBy}_${f.sortOrder}`;
    const map = {
      name_asc: 'name_asc',
      quantity_asc: 'qty_asc',
      quantity_desc: 'qty_desc',
      expiry_date_asc: 'expiry_asc'
    };
    sortSelect.value = map[key] || '';
  }

  f.page = 1;
  renderMedicinesTable();
}

function updatePaginationControls(elementId, currentPage, totalPages, totalCount, startIndex, endIndex, onPageChange) {
  const container = document.getElementById(elementId);
  if (!container) return;

  if (totalCount === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="pagination-info">
      Showing <b>${startIndex + 1}</b> to <b>${endIndex}</b> of <b>${totalCount}</b> entries
    </div>
    <div class="pagination-buttons">
      <button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} id="${elementId}_prev">
        <i data-lucide="chevron-left" style="width:16px;height:16px;"></i>
      </button>
      ${generatePageNumbersHTML(currentPage, totalPages)}
      <button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} id="${elementId}_next">
        <i data-lucide="chevron-right" style="width:16px;height:16px;"></i>
      </button>
    </div>
  `;

  // Bind clicks
  const prevBtn = document.getElementById(`${elementId}_prev`);
  if (prevBtn && currentPage > 1) {
    prevBtn.onclick = () => onPageChange(currentPage - 1);
  }
  const nextBtn = document.getElementById(`${elementId}_next`);
  if (nextBtn && currentPage < totalPages) {
    nextBtn.onclick = () => onPageChange(currentPage + 1);
  }

  container.querySelectorAll('.page-number-btn').forEach(btn => {
    btn.onclick = () => onPageChange(parseInt(btn.dataset.page));
  });

  lucide.createIcons();
}

function generatePageNumbersHTML(current, total) {
  let html = '';
  // Show at most 5 buttons
  let start = Math.max(1, current - 2);
  let end = Math.min(total, start + 4);
  
  if (end - start < 4) {
    start = Math.max(1, end - 4);
  }

  for (let i = start; i <= end; i++) {
    html += `
      <button class="page-btn page-number-btn ${i === current ? 'active' : ''}" data-page="${i}">
        ${i}
      </button>
    `;
  }
  return html;
}

// View Details Modal
function viewMedicineDetails(id) {
  const m = State.data.medicines.find(x => x.id === id);
  if (!m) return;

  const content = document.getElementById('medicineDetailContent');
  if (!content) return;

  const formattedPrice = parseFloat(m.cost_per_unit || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  
  content.innerHTML = `
    <div class="detail-grid">
      <div class="detail-item">
        <span class="detail-label">Medicine ID</span>
        <span class="detail-val">${m.id}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Name</span>
        <span class="detail-val">${m.name}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Generic Name</span>
        <span class="detail-val">${m.generic_name || '-'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Category</span>
        <span class="detail-val">${m.category || 'General'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Dosage</span>
        <span class="detail-val">${m.dosage || '-'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Manufacturer</span>
        <span class="detail-val">${m.manufacturer || '-'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Batch Number</span>
        <span class="detail-val">${m.batch_number || '-'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Storage Location</span>
        <span class="detail-val">${m.location || '-'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Stock Quantity</span>
        <span class="detail-val">${parseInt(m.quantity || 0).toLocaleString()}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Minimum Stock</span>
        <span class="detail-val">${parseInt(m.min_stock || 100).toLocaleString()}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Cost Per Unit</span>
        <span class="detail-val">$${formattedPrice}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Expiry Date</span>
        <span class="detail-val">${m.expiry_date || m.expiry || '-'}</span>
      </div>
      <div class="detail-item span-2" style="grid-column: span 2;">
        <span class="detail-label">Supplier</span>
        <span class="detail-val">${m.supplier || '-'}</span>
      </div>
    </div>
  `;

  openModal('medicineDetailModal');
}

function viewMedicineDetailsById(alertId) {
  // Extract medicine name from alert, find it
  const alert = State.data.alerts.find(x => x.id === alertId);
  if (!alert) return;
  const med = State.data.medicines.find(m => m.name === alert.medicine || m.id === alertId);
  if (med) {
    viewMedicineDetails(med.id);
  } else {
    alert(`Medicine metadata: ${alert.medicine}\n${alert.message}`);
  }
}

const VALIDATED_MEDICINE_FIELDS = ['mName', 'mCategory', 'mQuantity', 'mCost', 'mExpiry'];

function clearMedicineFieldError(fieldId) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`err_${fieldId}`);
  if (input) input.classList.remove('is-invalid');
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.classList.remove('visible');
  }
}

function setMedicineFieldError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`err_${fieldId}`);
  if (input) input.classList.add('is-invalid');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.add('visible');
  }
}

function clearMedicineFormErrors(prefix = '') {
  VALIDATED_MEDICINE_FIELDS.forEach(field => clearMedicineFieldError(`${prefix}${field}`));
}

function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validateMedicineForm(prefix = '') {
  clearMedicineFormErrors(prefix);

  const nameId = `${prefix}mName`;
  const categoryId = `${prefix}mCategory`;
  const quantityId = `${prefix}mQuantity`;
  const costId = `${prefix}mCost`;
  const expiryId = `${prefix}mExpiry`;

  const nameVal = document.getElementById(nameId).value.trim();
  const categoryVal = document.getElementById(categoryId).value.trim();
  const quantityRaw = document.getElementById(quantityId).value.trim();
  const costRaw = document.getElementById(costId).value.trim();
  const expiryVal = document.getElementById(expiryId).value.trim();

  const errors = [];

  if (!nameVal) {
    errors.push([nameId, 'Medicine name is required.']);
  }

  if (!categoryVal) {
    errors.push([categoryId, 'Please select a category.']);
  }

  const quantityNum = Number(quantityRaw);
  if (quantityRaw === '' || !Number.isFinite(quantityNum) || quantityNum < 0) {
    errors.push([quantityId, 'Quantity must be a non-negative number.']);
  }

  const costNum = Number(costRaw);
  if (costRaw === '' || !Number.isFinite(costNum) || costNum <= 0) {
    errors.push([costId, 'Price must be a valid positive number.']);
  }

  if (!expiryVal || !isValidCalendarDate(expiryVal)) {
    errors.push([expiryId, 'Please enter a valid expiry date.']);
  }

  errors.forEach(([fieldId, msg]) => setMedicineFieldError(fieldId, msg));

  if (errors.length > 0) {
    const firstInput = document.getElementById(errors[0][0]);
    if (firstInput) firstInput.focus();
    return false;
  }

  return true;
}

// Add Medicine Action
async function handleAddMedicine(e) {
  if (e) e.preventDefault();
  
  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }

  if (!validateMedicineForm('')) return;

  const data = {
    name: document.getElementById('mName').value.trim(),
    generic_name: document.getElementById('mGenericName').value.trim(),
    category: document.getElementById('mCategory').value.trim(),
    dosage: document.getElementById('mDosage').value.trim(),
    manufacturer: document.getElementById('mManufacturer').value.trim(),
    batch_number: document.getElementById('mBatchNumber').value.trim(),
    quantity: Number(document.getElementById('mQuantity').value),
    min_stock: document.getElementById('mMinStock').value.trim() === '' ? 50 : Number(document.getElementById('mMinStock').value),
    expiry_date: document.getElementById('mExpiry').value.trim(),
    cost_per_unit: Number(document.getElementById('mCost').value),
    supplier: document.getElementById('mSupplier').value,
    location: document.getElementById('mLocation').value.trim()
  };

  showGlobalSpinner(true);
  const result = await fetchApi('/api/medicines', {
    method: 'POST',
    body: JSON.stringify(data)
  });

  if (result && result.success) {
    closeModal('medicineAddModal');
    // Clear Form
    document.getElementById('medicineAddForm').reset();
    clearMedicineFormErrors('');
    await refreshAllData();
    setPage('medicines');
  } else {
    showGlobalSpinner(false);
  }
}

// Edit Medicine Actions
let activeEditMedicineId = null;

function openEditMedicineModal(id) {
  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }

  const m = State.data.medicines.find(x => x.id === id);
  if (!m) return;

  activeEditMedicineId = id;
  clearMedicineFormErrors('edit_');
  
  // Set fields
  document.getElementById('edit_mName').value = m.name || '';
  document.getElementById('edit_mGenericName').value = m.generic_name || '';
  const editCategorySelect = document.getElementById('edit_mCategory');
  if (m.category && ![...editCategorySelect.options].some(o => o.value === m.category)) {
    const opt = document.createElement('option');
    opt.value = m.category;
    opt.textContent = m.category;
    editCategorySelect.appendChild(opt);
  }
  editCategorySelect.value = m.category || '';
  document.getElementById('edit_mDosage').value = m.dosage || '';
  document.getElementById('edit_mManufacturer').value = m.manufacturer || '';
  document.getElementById('edit_mBatchNumber').value = m.batch_number || '';
  document.getElementById('edit_mQuantity').value = m.quantity ?? 0;
  document.getElementById('edit_mMinStock').value = m.min_stock ?? 100;
  document.getElementById('edit_mExpiry').value = m.expiry_date || m.expiry || '';
  document.getElementById('edit_mCost').value = m.cost_per_unit ?? '';
  document.getElementById('edit_mSupplier').value = m.supplier || '';
  document.getElementById('edit_mLocation').value = m.location || '';

  openModal('medicineEditModal');
}

async function handleEditMedicine(e) {
  if (e) e.preventDefault();

  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }

  if (!activeEditMedicineId) return;
  if (!validateMedicineForm('edit_')) return;

  const data = {
    name: document.getElementById('edit_mName').value.trim(),
    generic_name: document.getElementById('edit_mGenericName').value.trim(),
    category: document.getElementById('edit_mCategory').value.trim(),
    dosage: document.getElementById('edit_mDosage').value.trim(),
    manufacturer: document.getElementById('edit_mManufacturer').value.trim(),
    batch_number: document.getElementById('edit_mBatchNumber').value.trim(),
    quantity: Number(document.getElementById('edit_mQuantity').value),
    min_stock: document.getElementById('edit_mMinStock').value.trim() === '' ? 100 : Number(document.getElementById('edit_mMinStock').value),
    expiry_date: document.getElementById('edit_mExpiry').value.trim(),
    expiry: document.getElementById('edit_mExpiry').value.trim(), // compatibility
    cost_per_unit: Number(document.getElementById('edit_mCost').value),
    supplier: document.getElementById('edit_mSupplier').value,
    location: document.getElementById('edit_mLocation').value.trim()
  };

  showGlobalSpinner(true);
  const result = await fetchApi(`/api/medicines/${activeEditMedicineId}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });

  if (result && result.success) {
    closeModal('medicineEditModal');
    activeEditMedicineId = null;
    clearMedicineFormErrors('edit_');
    await refreshAllData();
    renderMedicines();
  } else {
    showGlobalSpinner(false);
  }
}

// Delete Medicine Actions
let activeDeleteMedicineId = null;

function confirmDeleteMedicine(id) {
  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }
  
  activeDeleteMedicineId = id;
  openModal('medicineDeleteModal');
}

async function handleDeleteMedicine() {
  if (State.user.role === 'staff') return;
  if (!activeDeleteMedicineId) return;

  showGlobalSpinner(true);
  const result = await fetchApi(`/api/medicines/${activeDeleteMedicineId}`, {
    method: 'DELETE'
  });

  if (result && result.success) {
    closeModal('medicineDeleteModal');
    activeDeleteMedicineId = null;
    await refreshAllData();
    renderMedicines();
  } else {
    showGlobalSpinner(false);
  }
}


/* ==========================================
   SCREEN 3: SUPPLIERS
============================================= */
function renderSuppliers() {
  const sups = State.data.suppliers;

  // Mini KPIs for Suppliers page
  const totalSups = sups.length;
  document.getElementById('supStatTotal').textContent = totalSups;
  
  // Calculate total spend YTD
  const totalSpend = State.data.purchases.reduce((acc, p) => acc + parseFloat(p.total_cost || 0), 0);
  document.getElementById('supStatSpend').textContent = `$${(totalSpend / 1e6).toFixed(1)}M`;

  // Top Supplier (one with highest number of orders)
  const orderCounts = {};
  State.data.purchases.forEach(p => {
    if (p.supplier) {
      orderCounts[p.supplier] = (orderCounts[p.supplier] || 0) + 1;
    }
  });
  
  let topSup = '-';
  let maxOrders = 0;
  for (const sName in orderCounts) {
    if (orderCounts[sName] > maxOrders) {
      maxOrders = orderCounts[sName];
      topSup = sName;
    }
  }
  document.getElementById('supStatTop').textContent = topSup.length > 18 ? topSup.substring(0, 16) + '...' : topSup;

  renderSuppliersTable();
}

function renderSuppliersTable() {
  const tbody = document.getElementById('suppliersTableBody');
  if (!tbody) return;

  const f = State.filters.suppliers;
  let list = [...State.data.suppliers];

  // Search Filter
  if (f.search) {
    const q = f.search.toLowerCase().trim();
    list = list.filter(s => 
      (s.name || '').toLowerCase().includes(q) ||
      (s.contact || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q)
    );
  }

  // Pagination
  const totalCount = list.length;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE) || 1;
  if (f.page > totalPages) f.page = totalPages;

  const startIndex = (f.page - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalCount);
  const pageList = list.slice(startIndex, endIndex);

  if (pageList.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          <div class="empty-state">
            <i data-lucide="users-2" style="width:40px;height:40px;color:var(--text-light);"></i>
            <div class="state-title">No suppliers found</div>
            <div class="state-desc">Verify your search query or add a new supplier.</div>
          </div>
        </td>
      </tr>
    `;
    updatePaginationControls('supPagination', f.page, totalPages, totalCount, startIndex, endIndex);
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = pageList.map(s => {
    const avatarLetter = (s.name || 'S')[0].toUpperCase();
    
    // Categories tag lists: mock/extract based on suppliers name
    let mockCategories = ['OTC', 'General'];
    if (s.name.includes('Pharma') || s.name.includes('Corp')) mockCategories = ['Vaccines', 'Oncology'];
    else if (s.name.includes('Med') || s.name.includes('Life')) mockCategories = ['Devices', 'Cardio'];

    const tagsHtml = mockCategories.map(cat => `<span class="tag">${cat}</span>`).join('');

    const actionMenu = State.user.role === 'admin' ? `
      <div class="table-actions">
        <button class="action-icon-btn" title="View Supplier Details" onclick="viewSupplierDetails('${s.id}')">
          <i data-lucide="eye" style="width:16px;height:16px;"></i>
        </button>
        <button class="action-icon-btn" title="Edit supplier" onclick="openEditSupplierModal('${s.id}')">
          <i data-lucide="edit-2" style="width:16px;height:16px;"></i>
        </button>
        <button class="action-icon-btn delete" title="Delete supplier" onclick="confirmDeleteSupplier('${s.id}')">
          <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
        </button>
      </div>
    ` : `
      <div class="table-actions">
        <button class="action-icon-btn" title="View Supplier Details" onclick="viewSupplierDetails('${s.id}')">
          <i data-lucide="eye" style="width:16px;height:16px;"></i>
        </button>
      </div>
    `;

    return `
      <tr>
        <td>
          <div class="supplier-profile-cell">
            <div class="supplier-avatar">${avatarLetter}</div>
            <span class="item-bold-name">${s.name}</span>
          </div>
        </td>
        <td>${s.contact || '-'}</td>
        <td>
          <div class="contact-details-cell">
            <div class="contact-item">
              <i data-lucide="phone" style="width:12px;height:12px;"></i>
              <span>${s.phone || '+1 (555) 019-2831'}</span>
            </div>
            <div class="contact-item">
              <i data-lucide="mail" style="width:12px;height:12px;"></i>
              <span>${s.email || 'contact@supplier.com'}</span>
            </div>
          </div>
        </td>
        <td>
          <div class="tag-list">${tagsHtml}</div>
        </td>
        <td>
          <span class="badge success"><span class="badge-dot success"></span>Active</span>
        </td>
        <td>${actionMenu}</td>
      </tr>
    `;
  }).join('');

  updatePaginationControls('supPagination', f.page, totalPages, totalCount, startIndex, endIndex, (newPage) => {
    State.filters.suppliers.page = newPage;
    renderSuppliersTable();
  });

  lucide.createIcons();
}

// Supplier Detail Modal
function viewSupplierDetails(id) {
  const s = State.data.suppliers.find(x => x.id === id);
  if (!s) return;

  const content = document.getElementById('supplierDetailContent');
  if (!content) return;

  // Filter purchase logs for this supplier
  const purchases = State.data.purchases.filter(p => p.supplier === s.name);
  let purchasesTableHtml = '';

  if (purchases.length === 0) {
    purchasesTableHtml = `<p class="item-subtext" style="padding: 10px 0;">No purchase records found for this vendor.</p>`;
  } else {
    purchasesTableHtml = `
      <table class="custom-table" style="margin-top: 10px;">
        <thead>
          <tr>
            <th style="padding: 8px 12px; font-size: 0.7rem;">Date</th>
            <th style="padding: 8px 12px; font-size: 0.7rem;">Medicine</th>
            <th style="padding: 8px 12px; font-size: 0.7rem;">Qty</th>
            <th style="padding: 8px 12px; font-size: 0.7rem;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${purchases.slice(0, 5).map(p => `
            <tr>
              <td style="padding: 10px 12px; font-size: 0.82rem;">${p.date}</td>
              <td style="padding: 10px 12px; font-size: 0.82rem; font-weight:600;">${p.medicine_name}</td>
              <td style="padding: 10px 12px; font-size: 0.82rem;">${parseInt(p.quantity || 0).toLocaleString()}</td>
              <td style="padding: 10px 12px; font-size: 0.82rem; font-weight:600;">$${parseFloat(p.total_cost || 0).toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  content.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 20px;">
      <div class="detail-grid">
        <div class="detail-item">
          <span class="detail-label">Supplier ID</span>
          <span class="detail-val">${s.id}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Company Name</span>
          <span class="detail-val">${s.name}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Primary Contact</span>
          <span class="detail-val">${s.contact || '-'}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Email</span>
          <span class="detail-val">${s.email || '-'}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Phone</span>
          <span class="detail-val">${s.phone || '+1 (555) 019-2831'}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Address</span>
          <span class="detail-val">${s.address || '123 Supply Ave, Warehouse City'}</span>
        </div>
      </div>
      <div>
        <h4 style="font-size: 0.85rem; font-weight:700; text-transform:uppercase; color: var(--text-muted); margin-bottom: 8px;">Recent Transactions</h4>
        ${purchasesTableHtml}
      </div>
    </div>
  `;

  openModal('supplierDetailModal');
}

// Add Supplier Action
async function handleAddSupplier(e) {
  if (e) e.preventDefault();

  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }

  const data = {
    name: document.getElementById('sName').value.trim(),
    contact: document.getElementById('sContact').value.trim(),
    email: document.getElementById('sEmail').value.trim(),
    phone: document.getElementById('sPhone').value.trim() || '+1 (555) 019-2831',
    address: document.getElementById('sAddress').value.trim() || '123 Supply Ave, Warehouse City'
  };

  if (!data.name) return alert('Supplier Name is required.');

  showGlobalSpinner(true);
  const result = await fetchApi('/api/suppliers', {
    method: 'POST',
    body: JSON.stringify(data)
  });

  if (result && result.success) {
    closeModal('supplierAddModal');
    document.getElementById('supplierAddForm').reset();
    await refreshAllData();
    renderSuppliers();
  } else {
    showGlobalSpinner(false);
  }
}

// Edit Supplier Action
let activeEditSupplierId = null;

function openEditSupplierModal(id) {
  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }

  const s = State.data.suppliers.find(x => x.id === id);
  if (!s) return;

  activeEditSupplierId = id;
  
  document.getElementById('edit_sName').value = s.name || '';
  document.getElementById('edit_sContact').value = s.contact || '';
  document.getElementById('edit_sEmail').value = s.email || '';
  document.getElementById('edit_sPhone').value = s.phone || '';
  document.getElementById('edit_sAddress').value = s.address || '';

  openModal('supplierEditModal');
}

async function handleEditSupplier(e) {
  if (e) e.preventDefault();

  if (State.user.role === 'staff') return;
  if (!activeEditSupplierId) return;

  const data = {
    name: document.getElementById('edit_sName').value.trim(),
    contact: document.getElementById('edit_sContact').value.trim(),
    email: document.getElementById('edit_sEmail').value.trim(),
    phone: document.getElementById('edit_sPhone').value.trim(),
    address: document.getElementById('edit_sAddress').value.trim()
  };

  showGlobalSpinner(true);
  const result = await fetchApi(`/api/suppliers/${activeEditSupplierId}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });

  if (result && result.success) {
    closeModal('supplierEditModal');
    activeEditSupplierId = null;
    await refreshAllData();
    renderSuppliers();
  } else {
    showGlobalSpinner(false);
  }
}

// Delete Supplier Actions
let activeDeleteSupplierId = null;

function confirmDeleteSupplier(id) {
  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }

  activeDeleteSupplierId = id;
  openModal('supplierDeleteModal');
}

async function handleDeleteSupplier() {
  if (State.user.role === 'staff') return;
  if (!activeDeleteSupplierId) return;

  showGlobalSpinner(true);
  const result = await fetchApi(`/api/suppliers/${activeDeleteSupplierId}`, {
    method: 'DELETE'
  });

  if (result && result.success) {
    closeModal('supplierDeleteModal');
    activeDeleteSupplierId = null;
    await refreshAllData();
    renderSuppliers();
  } else {
    showGlobalSpinner(false);
  }
}


/* ==========================================
   SCREEN 4: PURCHASES
============================================= */
function renderPurchases() {
  const pur = State.data.purchases;

  // Render Mini KPIs
  const totalCount = pur.length;
  const totalVal = pur.reduce((acc, p) => acc + parseFloat(p.total_cost || 0), 0);
  
  // Spend this month
  const thisMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthSpend = pur
    .filter(p => p.date && p.date.startsWith(thisMonthStr))
    .reduce((acc, p) => acc + parseFloat(p.total_cost || 0), 0);

  document.getElementById('purStatTotal').textContent = totalCount.toLocaleString();
  document.getElementById('purStatMonth').textContent = monthSpend > 0 ? `$${(monthSpend / 1000).toFixed(1)}k` : '$0.0k';
  document.getElementById('purStatVal').textContent = `$${(totalVal / 1000).toFixed(1)}k`;

  // Populate Add Purchase Select Dropdowns
  populateMedicineDropdowns();

  renderPurchasesTable();
}

function populateMedicineDropdowns() {
  const select = document.getElementById('pMedicine');
  if (select) {
    const opts = State.data.medicines.map(m => `<option value="${m.name}" data-price="${m.cost_per_unit || 0}">${m.name}</option>`).join('');
    select.innerHTML = '<option value="">Select Medicine</option>' + opts;
    
    // Auto populate unit price when medicine is chosen
    select.onchange = (e) => {
      const selectedOpt = e.target.options[e.target.selectedIndex];
      const price = selectedOpt ? selectedOpt.getAttribute('data-price') : 0;
      document.getElementById('pCost').value = price || 0;
      
      // trigger total calc
      const q = parseFloat(document.getElementById('pQuantity').value) || 0;
      const c = parseFloat(price) || 0;
      document.getElementById('pTotalCostVal').textContent = `$${(q * c).toFixed(2)}`;
    };
  }
}

function renderPurchasesTable() {
  const tbody = document.getElementById('purchasesTableBody');
  if (!tbody) return;

  const f = State.filters.purchases;
  let list = [...State.data.purchases];

  // Search Filter
  if (f.search) {
    const q = f.search.toLowerCase().trim();
    list = list.filter(p => 
      (p.medicine_name || '').toLowerCase().includes(q) ||
      (p.supplier || '').toLowerCase().includes(q) ||
      (p.id || '').toLowerCase().includes(q)
    );
  }

  // Status Filter
  if (f.status) {
    list = list.filter(p => (p.status || 'Pending').toLowerCase() === f.status.toLowerCase());
  }

  // Sort by date desc
  list.sort((a, b) => new Date(b.date || '') - new Date(a.date || ''));

  // Pagination
  const totalCount = list.length;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE) || 1;
  if (f.page > totalPages) f.page = totalPages;

  const startIndex = (f.page - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalCount);
  const pageList = list.slice(startIndex, endIndex);

  if (pageList.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="empty-state">
            <i data-lucide="shopping-cart" style="width:40px;height:40px;color:var(--text-light);"></i>
            <div class="state-title">No purchases recorded</div>
            <div class="state-desc">Add a new purchase or update your search.</div>
          </div>
        </td>
      </tr>
    `;
    updatePaginationControls('purPagination', f.page, totalPages, totalCount, startIndex, endIndex);
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = pageList.map(p => {
    const totalCostFormatted = parseFloat(p.total_cost || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const unitPriceFormatted = parseFloat(p.cost_per_unit || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const statusVal = p.status || 'Pending';

    let statusClass = 'secondary';
    if (statusVal === 'Completed' || statusVal === 'Received') statusClass = 'success';
    else if (statusVal === 'Pending') statusClass = 'warning';
    else if (statusVal === 'Delayed') statusClass = 'danger';

    return `
      <tr>
        <td class="item-bold-name">PO-${p.id || '2941'}</td>
        <td class="item-bold-name">${p.medicine_name}</td>
        <td>${p.supplier}</td>
        <td>${parseInt(p.quantity || 0).toLocaleString()}</td>
        <td>$${unitPriceFormatted}</td>
        <td class="item-bold-name">$${totalCostFormatted}</td>
        <td>${p.date || '-'}</td>
        <td>
          <span class="badge ${statusClass}">
            <span class="badge-dot ${statusClass}"></span>
            ${statusVal}
          </span>
        </td>
      </tr>
    `;
  }).join('');

  updatePaginationControls('purPagination', f.page, totalPages, totalCount, startIndex, endIndex, (newPage) => {
    State.filters.purchases.page = newPage;
    renderPurchasesTable();
  });

  lucide.createIcons();
}

function viewPurchaseDetails(id) {
  const p = State.data.purchases.find(x => x.id === id);
  if (!p) return;
  alert(`Purchase Details: PO-${p.id}\nMedicine: ${p.medicine_name}\nSupplier: ${p.supplier}\nQty: ${p.quantity}\nTotal Cost: $${parseFloat(p.total_cost || 0).toFixed(2)}\nStatus: ${p.status || 'Pending'}`);
}

async function handleAddPurchase(e) {
  if (e) e.preventDefault();

  if (State.user.role === 'staff') {
    alert('Access denied: Staff is read-only.');
    return;
  }

  const data = {
    medicine_name: document.getElementById('pMedicine').value,
    supplier: document.getElementById('pSupplier').value,
    quantity: parseInt(document.getElementById('pQuantity').value) || 0,
    cost_per_unit: parseFloat(document.getElementById('pCost').value) || 0.0,
    date: document.getElementById('pDate').value,
    status: document.getElementById('pStatus').value || 'Pending'
  };

  if (!data.medicine_name) return alert('Please select a medicine.');
  if (!data.supplier) return alert('Please select a supplier.');
  if (data.quantity <= 0) return alert('Quantity must be greater than zero.');

  // Total cost auto calculated in backend if missing, but we send it
  data.total_cost = data.quantity * data.cost_per_unit;

  showGlobalSpinner(true);
  const result = await fetchApi('/api/purchases', {
    method: 'POST',
    body: JSON.stringify(data)
  });

  if (result && result.success) {
    closeModal('purchaseAddModal');
    document.getElementById('purchaseAddForm').reset();
    document.getElementById('pTotalCostVal').textContent = '$0.00';
    await refreshAllData();
    renderPurchases();
  } else {
    showGlobalSpinner(false);
  }
}


/* ==========================================
   SCREEN 5: ALERTS
============================================= */
function renderAlerts() {
  const alerts = State.data.alerts;

  // Cards summary count
  const critical = alerts.filter(a => a.severity === 'critical' && !State.reviewedAlerts.includes(a.id)).length;
  const expired = alerts.filter(a => a.type === 'expired' && !State.reviewedAlerts.includes(a.id)).length;
  const expiring = alerts.filter(a => a.type === 'expiry_soon' && !State.reviewedAlerts.includes(a.id)).length;
  const lowStock = alerts.filter(a => a.type === 'low_stock' && !State.reviewedAlerts.includes(a.id)).length;

  document.getElementById('alertStatCritical').textContent = critical;
  document.getElementById('alertStatExpired').textContent = expired;
  document.getElementById('alertStatExpiring').textContent = expiring;
  document.getElementById('alertStatLowStock').textContent = lowStock;

  renderAlertsList();
}

function renderAlertsList() {
  const listEl = document.getElementById('alertsLargeList');
  if (!listEl) return;

  const f = State.filters.alerts;
  let list = [...State.data.alerts];

  // Filter out reviewed ones if we want, or display them with a visual cue.
  // Standard is showing only unreviewed alerts, or keeping a "Reviewed" status.
  // Let's filter out reviewed alerts from active count, but list them at the bottom.
  // Or just show all unreviewed.
  list = list.filter(a => !State.reviewedAlerts.includes(a.id));

  // Tab Filtering
  if (f.tab === 'critical') {
    list = list.filter(a => a.severity === 'critical');
  } else if (f.tab === 'expiry') {
    list = list.filter(a => a.type === 'expired' || a.type === 'expiry_soon');
  } else if (f.tab === 'stock') {
    list = list.filter(a => a.type === 'low_stock');
  }

  const totalCount = list.length;
  
  if (totalCount === 0) {
    listEl.innerHTML = `
      <div class="empty-state" style="background: white; border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 48px;">
        <i data-lucide="check-check" style="width:48px;height:48px;color:var(--success);"></i>
        <div class="state-title" style="font-size: 1.2rem; margin-top:12px;">Zero active alerts!</div>
        <div class="state-desc">All medicines meet the reorder thresholds and are inside their expiry dates.</div>
      </div>
    `;
    document.getElementById('alertsCountInfo').textContent = 'Showing 0 of 0 alerts';
    lucide.createIcons();
    return;
  }

  document.getElementById('alertsCountInfo').textContent = `Showing 1 to ${totalCount} of ${totalCount} alerts`;

  listEl.innerHTML = list.map(a => {
    let icon = 'alert-triangle';
    let iconClass = 'warning';
    let badgeText = 'Warning';
    let badgeClass = 'warning';
    
    if (a.severity === 'critical') {
      iconClass = 'critical';
      badgeClass = 'danger';
    }

    if (a.type === 'expired') {
      icon = 'alert-octagon';
      badgeText = 'Expired';
    } else if (a.type === 'low_stock') {
      icon = 'package';
      badgeText = a.message.includes('0') ? 'Out of Stock' : 'Low Stock';
    } else if (a.type === 'expiry_soon') {
      icon = 'calendar';
      badgeText = 'Expiring Soon';
      badgeClass = 'info';
    }

    return `
      <div class="alert-block-card">
        <div class="alert-block-icon ${iconClass}">
          <i data-lucide="${icon}" style="width:24px;height:24px;"></i>
        </div>
        <div class="alert-block-content">
          <div class="alert-block-title">
            <span>${a.medicine}</span>
            <span class="badge ${badgeClass}">${badgeText}</span>
          </div>
          <div class="alert-block-subtitle">${a.message}. Action should be taken immediately.</div>
          <div class="alert-block-meta">Medicine ID: ${a.id}</div>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="btn btn-secondary" onclick="viewMedicineDetailsById('${a.id}')">View Medicine</button>
          <button class="btn btn-secondary" style="padding: 10px;" title="Mark as Reviewed" onclick="markAlertReviewed('${a.id}')">
            <i data-lucide="check" style="width:16px;height:16px;"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  lucide.createIcons();
}

function markAlertReviewed(id) {
  if (!State.reviewedAlerts.includes(id)) {
    State.reviewedAlerts.push(id);
    localStorage.setItem('mv_reviewed_alerts', JSON.stringify(State.reviewedAlerts));
  }
  refreshAllData().then(() => {
    renderAlerts();
    renderDashboard();
  });
}

function markAllAlertsReviewed() {
  State.data.alerts.forEach(a => {
    if (!State.reviewedAlerts.includes(a.id)) {
      State.reviewedAlerts.push(a.id);
    }
  });
  localStorage.setItem('mv_reviewed_alerts', JSON.stringify(State.reviewedAlerts));
  refreshAllData().then(() => {
    renderAlerts();
    renderDashboard();
  });
}


/* ==========================================
   SCREEN 6: REPORTS
============================================= */
function renderReports() {
  const meds = State.data.medicines;
  const pur = State.data.purchases;
  
  // Calculate general KPI cards
  const totalVal = meds.reduce((acc, m) => acc + (parseInt(m.quantity || 0) * parseFloat(m.cost_per_unit || 0)), 0);
  const totalQty = meds.reduce((acc, m) => acc + parseInt(m.quantity || 0), 0);
  
  // Low stock alert count
  const lowStockCount = State.data.alerts.filter(a => a.type === 'low_stock').length;

  // MTD Purchases value
  const thisMonthStr = new Date().toISOString().slice(0, 7);
  const mtdPurchases = pur
    .filter(p => p.date && p.date.startsWith(thisMonthStr))
    .reduce((acc, p) => acc + parseFloat(p.total_cost || 0), 0);

  document.getElementById('repTotalVal').textContent = `$${totalVal.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  document.getElementById('repTotalQty').textContent = totalQty.toLocaleString();
  document.getElementById('repLowStockCount').textContent = lowStockCount;
  document.getElementById('repMtdPurchases').textContent = `$${mtdPurchases.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  // Populate Filter Select elements if needed, or check state
  const supSelect = document.getElementById('repSupplierFilter');
  const catSelect = document.getElementById('repCategoryFilter');
  if (supSelect && supSelect.options.length <= 1) {
    supSelect.innerHTML = '<option value="">All Suppliers</option>' + State.data.suppliers.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
  }

  // Draw Analytics Charts
  drawReportsCharts();

  // Render Granular Details Table
  renderReportsDetailsTable();
}

function drawReportsCharts() {
  const meds = State.data.medicines;
  const filterCat = State.filters.reports.category;
  const filterSup = State.filters.reports.supplier;

  let filteredMeds = [...meds];
  if (filterCat) filteredMeds = filteredMeds.filter(m => m.category === filterCat);
  if (filterSup) filteredMeds = filteredMeds.filter(m => m.supplier === filterSup);

  // 1. Category Breakdown (Horizontal Bar Chart)
  const catCounts = {};
  filteredMeds.forEach(m => {
    const cat = m.category || 'General';
    catCounts[cat] = (catCounts[cat] || 0) + 1;
  });

  const catLabels = Object.keys(catCounts);
  const catData = Object.values(catCounts);

  destroyChart('repCatBreakdown');
  const catCtx = document.getElementById('chartCategoryBreakdown');
  if (catCtx) {
    State.charts['repCatBreakdown'] = new Chart(catCtx, {
      type: 'bar',
      data: {
        labels: catLabels,
        datasets: [{
          label: 'Medicines Count',
          data: catData,
          backgroundColor: '#0a52c6',
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { display: false } }
        }
      }
    });
  }

  // 2. Stock Status gauge (Optimal, Low Stock, Critical/Expired)
  let optimal = 0;
  let low = 0;
  let critical = 0;

  filteredMeds.forEach(m => {
    const qty = parseInt(m.quantity || 0);
    const min = parseInt(m.min_stock || 100);
    const expiry = m.expiry_date || m.expiry;
    const isExpired = expiry && new Date(expiry) < new Date();

    if (isExpired || qty === 0) critical++;
    else if (qty < min) low++;
    else optimal++;
  });

  const total = optimal + low + critical || 1;
  const optimalPercentage = Math.round((optimal / total) * 100);

  document.getElementById('repOptimalPercentageText').textContent = `${optimalPercentage}%`;

  destroyChart('repStockStatus');
  const statusCtx = document.getElementById('chartStockStatusGauge');
  if (statusCtx) {
    State.charts['repStockStatus'] = new Chart(statusCtx, {
      type: 'doughnut',
      data: {
        labels: ['Optimal', 'Low', 'Critical'],
        datasets: [{
          data: [optimal, low, critical],
          backgroundColor: ['#10b981', '#0a52c6', '#ef4444'],
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } }
        },
        cutout: '70%'
      }
    });
  }
}

function renderReportsDetailsTable() {
  const tbody = document.getElementById('reportsDetailsTableBody');
  if (!tbody) return;

  const f = State.filters.reports;
  let list = [...State.data.medicines];

  if (f.category) {
    list = list.filter(m => m.category === f.category);
  }
  if (f.supplier) {
    list = list.filter(m => m.supplier === f.supplier);
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No matching records found.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.slice(0, 10).map(m => {
    const totalVal = parseInt(m.quantity || 0) * parseFloat(m.cost_per_unit || 0);
    return `
      <tr>
        <td class="item-bold-name">${m.name}</td>
        <td>${m.category || 'General'}</td>
        <td>${parseInt(m.quantity || 0).toLocaleString()}</td>
        <td>$${parseFloat(m.cost_per_unit || 0).toFixed(2)}</td>
        <td class="item-bold-name">$${totalVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td>${m.location || '-'}</td>
      </tr>
    `;
  }).join('');
}

function exportReport() {
  // Mock report download
  alert('Exporting Report in CSV Format...\nDownload started successfully.');
}


/* ==========================================
   SCREEN 7: SETTINGS
============================================= */
function renderSettings() {
  // Update Profile Form fields
  document.getElementById('setFullName').value = State.profile.fullName;
  document.getElementById('setEmail').value = State.profile.email;
  document.getElementById('setBio').value = State.profile.bio;
  document.getElementById('setRole').value = State.user.role.toUpperCase();

  // Populate System Info panel
  document.getElementById('sysInfoOS').textContent = State.systemInfo.os;
  document.getElementById('sysInfoDB').textContent = State.systemInfo.database;
  document.getElementById('sysInfoServer').textContent = State.systemInfo.server;
  document.getElementById('sysInfoUptime').textContent = State.systemInfo.uptime;
}

function handleProfileSave(e) {
  if (e) e.preventDefault();

  State.profile.fullName = document.getElementById('setFullName').value.trim();
  State.profile.email = document.getElementById('setEmail').value.trim();
  State.profile.bio = document.getElementById('setBio').value.trim();

  // Store in localStorage
  localStorage.setItem(`mv_profile_${State.user.username}`, JSON.stringify(State.profile));

  alert('Profile updated successfully!');
  
  // Sync Profile display in Sidebar
  setupRoleUI();
}

function triggerAvatarChange() {
  alert('Mock Action: Select file dialog triggered.\nProfile picture updated.');
}

function removeAvatarPhoto() {
  alert('Profile photo removed.');
}

function handleSecuritySave(e) {
  if (e) e.preventDefault();
  alert('Security preferences updated successfully.');
}

function handlePreferencesSave(e) {
  if (e) e.preventDefault();
  alert('Notification preferences updated successfully.');
}
