const state = { currentUser: null, audits: [], vendors: [], eventSource: null };
const el = (id) => document.getElementById(id);
const formatCurrency = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num || 0);
const formatDate = (dateStr) => dateStr ? new Date(dateStr).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';

// Helpers
const showLoader = (show) => el('global-loader').classList.toggle('hidden', !show);
const toast = (msg, type = 'info') => {
    const t = el('toast');
    t.className = `notification ${type} show`;
    t.textContent = msg;
    setTimeout(() => t.classList.remove('show'), 3000);
};
const btnLoading = (btn, isLoading) => {
    if(!btn) return;
    const text = btn.querySelector('.btn-text');
    const loader = btn.querySelector('.btn-loader');
    btn.disabled = isLoading;
    if(text) text.classList.toggle('hidden', isLoading);
    if(loader) loader.classList.toggle('hidden', !isLoading);
};

// API
async function api(endpoint, method = 'GET', body = null) {
    const opts = { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include' };
    if (body) opts.body = JSON.stringify(body);
    try {
        const res = await fetch(endpoint, opts);
        if (res.status === 401) { logout(true); throw new Error("Session expired"); }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    } catch (err) {
        toast(err.message, 'error');
        throw err;
    }
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    checkSession();
});

async function checkSession() {
    showLoader(true);
    try {
        state.currentUser = await api('/api/me');
        initApp();
    } catch (e) { showAuth(); }
    finally { showLoader(false); }
}

function showAuth() {
    el('view-auth').classList.add('active');
    el('view-auth').style.display = 'flex';
    el('app-layout').style.display = 'none';
}

function initApp() {
    el('view-auth').classList.remove('active');
    el('view-auth').style.display = 'none';
    el('app-layout').style.display = 'flex';
    updateProfileUI();
    setupSidebar();
    switchView('dashboard');
    startSSE();
}

function updateProfileUI() {
    const u = state.currentUser;
    el('user-name').textContent = u.full_name || u.username;
    el('user-role').textContent = u.role;
    
    const avatar = el('user-avatar');
    if(avatar) avatar.textContent = (u.full_name || u.username).substring(0,2).toUpperCase();
    
    const sAvatar = el('sidebar-avatar');
    const sName = el('sidebar-name');
    const sRole = el('sidebar-role');
    if(sAvatar) sAvatar.textContent = (u.full_name || u.username).substring(0,2).toUpperCase();
    if(sName) sName.textContent = u.full_name || u.username;
    if(sRole) sRole.textContent = u.role;
}

function setupSidebar() {
    const role = state.currentUser.role.toLowerCase();
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('visible'); // Reset
        if (btn.classList.contains('all') || btn.classList.contains(`${role}-only`)) {
            btn.classList.add('visible');
        }
    });
}

// Navigation
function switchView(viewId) {
    document.querySelectorAll('.view-section').forEach(v => v.classList.add('hidden'));
    el(`view-${viewId}`).classList.remove('hidden');
    
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.nav-btn[onclick="switchView('${viewId}')"]`);
    if(activeBtn) activeBtn.classList.add('active');
    el('sidebar').classList.remove('open');

    if (viewId === 'dashboard') loadDashboard();
    if (viewId === 'create') loadVendors();
    if (viewId === 'my-vendors') loadMyVendors();
    if (viewId === 'vendors') loadVendorMgmt();
    if (viewId === 'verify') loadVerifyUsers();
}

function toggleSidebar() { el('sidebar').classList.toggle('open'); }

// Dashboard
async function loadDashboard() {
    try {
        const [audits, vendorSpend, statusBreakdown] = await Promise.all([
            api('/api/audits'),
            api('/api/analytics/spend-by-vendor').catch(() => []), 
            api('/api/analytics/status-breakdown').catch(() => [])
        ]);
        
        state.audits = audits;
        renderAuditTable(audits);
        renderStats(audits);
        renderCharts(vendorSpend, statusBreakdown);
    } catch (e) { console.error(e); }
}

function renderAuditTable(audits) {
    const tbody = el('audit-tbody');
    tbody.innerHTML = '';
    const emptyState = el('empty-state');
    const filter = el('status-filter').value;
    
    const filtered = filter === 'all' ? audits : audits.filter(a => a.status === filter);

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        if(emptyState) emptyState.classList.remove('hidden');
        return;
    }
    
    if(emptyState) emptyState.classList.add('hidden');

    filtered.forEach(a => {
        const data = a.purchase_data || {};
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${a.id}</td>
            <td><strong>${a.title}</strong></td>
            <td>${a.vendor_name || data.vendor_name || 'N/A'}</td>
            <td>${formatCurrency(a.amount || data.amount)}</td>
            <td><span class="badge badge-${a.status}">${a.status.replace('_', ' ')}</span></td>
            <td><button class="btn-secondary btn-sm" onclick="viewDetail(${a.id})">View</button></td>
        `;
        tbody.appendChild(tr);
    });
}

function renderStats(audits) {
    const total = audits.length;
    const pending = audits.filter(a => a.status === 'PENDING_REVIEW').length;
    const rejected = audits.filter(a => a.status === 'REJECTED').length;
    const verified = audits.filter(a => a.status === 'VERIFIED').length;
    
    const totalSpend = audits.reduce((sum, a) => sum + (a.amount || a.purchase_data?.amount || 0), 0);
    const avgSpend = total > 0 ? totalSpend / total : 0;
    const approvalRate = total > 0 ? ((verified / total) * 100).toFixed(0) : 0;
    
    const now = new Date();
    const monthlySpend = audits
        .filter(a => {
            const d = new Date(a.created_at);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((sum, a) => sum + (a.amount || 0), 0);

    el('stat-total').textContent = total;
    el('stat-pending').textContent = pending;
    el('stat-spend').textContent = formatCurrency(totalSpend);
    el('stat-avg').textContent = formatCurrency(avgSpend);
    
    el('stat-approval').textContent = `${approvalRate}%`;
    el('stat-rejected').textContent = rejected;
    el('stat-monthly').textContent = formatCurrency(monthlySpend);
}

// Vendors
async function loadVendors() {
    try {
        state.vendors = await api('/api/my-vendors');
        const select = el('new-vendor');
        select.innerHTML = '<option value="">Select Vendor</option>';
        state.vendors.filter(v => v.status === 'VERIFIED').forEach(v => {
            const opt = document.createElement('option');
            opt.value = v.name;
            opt.textContent = v.name;
            opt.dataset.gstin = v.gstin;
            select.appendChild(opt);
        });
    } catch(e) { console.log("Vendor list not available"); }
}

el('new-vendor').addEventListener('change', (e) => {
    const option = e.target.options[e.target.selectedIndex];
    el('new-gstin').value = option.dataset.gstin || '';
});

async function loadMyVendors() {
    try {
        const vendors = await api('/api/my-vendors');
        const tbody = el('my-vendors-tbody');
        tbody.innerHTML = '';
        if(vendors.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align:center">No vendors allocated.</td></tr>';
            return;
        }
        vendors.forEach(v => {
            tbody.innerHTML += `
                <tr>
                    <td>${v.name}</td>
                    <td>${v.gstin}</td>
                    <td><span class="badge badge-${v.status}">${v.status}</span></td>
                </tr>`;
        });
    } catch(e) {}
}

async function loadVendorMgmt() {
    const tbody = el('mgmt-vendors-tbody');
    try {
        const vendors = await api('/api/vendors');
        tbody.innerHTML = '';
        if(vendors.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center">No vendors found.</td></tr>';
            return;
        }
        vendors.forEach(v => {
            const actions = v.status === 'PENDING' ? `
                <td>
                    <button class="btn-primary btn-sm" onclick="verifyVendor(${v.id}, 'VERIFIED')">Verify</button>
                    <button class="btn-secondary btn-sm" onclick="verifyVendor(${v.id}, 'REJECTED')">Reject</button>
                </td>
            ` : `<td><span style="color:var(--success); font-size:0.85rem;">Processed</span></td>`;
            
            tbody.innerHTML += `
                <tr>
                    <td>${v.name}</td>
                    <td>${v.gstin}</td>
                    <td><span class="badge badge-${v.status}">${v.status}</span></td>
                    ${actions}
                </tr>`;
        });
    } catch(e) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center">Error loading vendors</td></tr>'; }
}

async function verifyVendor(id, status) {
    try {
        await api(`/api/vendors/${id}/status`, 'PUT', { status });
        toast(`Vendor ${status.toLowerCase()}`, 'success');
        loadVendorMgmt();
    } catch(e) {}
}

// Create Audit
async function handleCreateAudit(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btnLoading(btn, true);

    try {
        await api('/api/audits', 'POST', {
            title: el('new-title').value,
            vendor_name: el('new-vendor').value,
            vendor_gstin: el('new-gstin').value,
            amount: parseFloat(el('new-amount').value),
            invoice_number: el('new-inv-number').value,
            invoice_date: el('new-inv-date').value,
            due_date: el('new-due-date').value
        });
        
        toast('Request Created Successfully', 'success');
        e.target.reset();
        el('new-gstin').value = '';
        switchView('dashboard');
    } catch (e) {}
    finally { btnLoading(btn, false); }
}

// Verify Tool
async function loadVerifyUsers() {
    try {
        const users = await api('/api/users');
        const select = el('verify-user-select');
        select.innerHTML = '<option value="">Select User</option>';
        users.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.full_name || u.username;
            select.appendChild(opt);
        });
        el('verify-form-container').classList.add('hidden');
    } catch(e) {}
}

async function onVerifyChange(userId) {
    if (!userId) return;
    try {
        const audits = await api('/api/audits');
        const audit = audits.find(a => a.created_by == userId && a.status === 'PENDING_REVIEW');
        
        if (audit) {
            const data = audit.purchase_data || {};
            el('verify-id').value = audit.id;
            el('verify-title').textContent = audit.title;
            el('verify-vendor').value = audit.vendor_name || data.vendor_name;
            el('verify-gstin').value = audit.vendor_gstin || data.vendor_gstin;
            el('verify-amount').value = formatCurrency(audit.amount || data.amount);
            el('verify-inv').value = audit.invoice_number || data.invoice_number;
            
            el('verify-form-container').classList.remove('hidden');
            
            try {
                const alloc = await api(`/api/check-allocation?user_id=${userId}&vendor=${encodeURIComponent(audit.vendor_name)}`);
                const badge = el('alloc-badge');
                badge.className = alloc.allocated ? 'badge badge-VERIFIED' : 'badge badge-REJECTED';
                badge.textContent = alloc.allocated ? 'Authorized Allocation' : 'Allocation Warning';
            } catch(e) {
                el('alloc-badge').textContent = '';
            }
        } else {
            toast('No pending audits for this user', 'error');
            el('verify-form-container').classList.add('hidden');
        }
    } catch(e) {}
}

async function submitVerify(action) {
    const id = el('verify-id').value;
    if (!id) return;
    
    const btn = event.target;
    btnLoading(btn, true);

    let body = {};
    if (action === 'reject') {
        const reason = prompt("Rejection Reason:");
        if (!reason) { btnLoading(btn, false); return; }
        body.reason = reason;
    }

    try {
        await api(`/api/audits/${id}/${action}`, 'PUT', body);
        toast(`Audit ${action}ed`, 'success');
        el('verify-form-container').classList.add('hidden');
        loadVerifyUsers();
    } catch(e) {}
    finally { btnLoading(btn, false); }
}

// Detail View with Vendor History
async function viewDetail(id) {
    const audit = state.audits.find(a => a.id === id);
    if (!audit) return;
    
    const data = audit.purchase_data || {};
    const vendorName = audit.vendor_name || data.vendor_name || '';
    
    // Basic Info
    el('detail-title').textContent = audit.title;
    el('detail-status').className = `badge badge-${audit.status}`;
    el('detail-status').textContent = audit.status;
    
    // Fetch Vendor Stats
    let statsHtml = '';
    if (vendorName) {
        try {
            const stats = await api(`/api/vendor-stats/${encodeURIComponent(vendorName)}`);
            const rejectionClass = stats.rejections > 0 ? 'style="color:var(--danger)"' : '';
            statsHtml = `
                <div class="vendor-history-panel">
                    <h4>Vendor History: ${vendorName}</h4>
                    <div class="stats-mini-grid">
                        <div class="stat-mini"><span class="label">Transactions</span><span class="value">${stats.transactions}</span></div>
                        <div class="stat-mini"><span class="label">Total Spend</span><span class="value">${formatCurrency(stats.totalSpend)}</span></div>
                        <div class="stat-mini"><span class="label">Rejections</span><span class="value" ${rejectionClass}>${stats.rejections}</span></div>
                        <div class="stat-mini"><span class="label">First Txn</span><span class="value">${formatDate(stats.firstTransaction)}</span></div>
                    </div>
                </div>
            `;
        } catch(e) {
            console.log("Could not load vendor stats");
        }
    }
    
    el('detail-body').innerHTML = `
        ${statsHtml}
        <div class="grid-2" style="margin-top: 20px;">
            <div><strong>Vendor:</strong><br>${vendorName}</div>
            <div><strong>GSTIN:</strong><br>${audit.vendor_gstin || data.vendor_gstin || 'N/A'}</div>
            <div><strong>Amount:</strong><br>${formatCurrency(audit.amount || data.amount)}</div>
            <div><strong>Invoice #:</strong><br>${audit.invoice_number || data.invoice_number || 'N/A'}</div>
        </div>
        <div style="margin-top:1rem; padding:1rem; background:#f8fafc; border-radius:8px;">
            <strong>Admin Notes:</strong><br>${audit.admin_notes || audit.rejection_reason || 'No notes yet.'}
        </div>
    `;
    
    const actionDiv = el('detail-actions');
    actionDiv.innerHTML = '';
    if (state.currentUser.role === 'AUDITOR' && audit.status === 'PENDING_REVIEW') {
        actionDiv.innerHTML = `
            <div style="margin-top:1.5rem; display:flex; gap:1rem;">
                <button class="btn-primary" style="background:var(--success)" onclick="submitDetailAction(${audit.id}, 'approve')">Approve</button>
                <button class="btn-primary" style="background:var(--danger)" onclick="submitDetailAction(${audit.id}, 'reject')">Reject</button>
            </div>
        `;
    }
    
    switchView('detail');
}

async function submitDetailAction(id, action) {
    let body = {};
    if (action === 'reject') {
        const reason = prompt("Rejection Reason:");
        if (!reason) return;
        body.reason = reason;
    } else {
        body.admin_notes = "Approved from detail view";
    }
    
    try {
        await api(`/api/audits/${id}/${action}`, 'PUT', body);
        toast(`Audit ${action}ed`, 'success');
        switchView('dashboard');
    } catch(e) {}
}

// Auth Handlers
async function handleLogin(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btnLoading(btn, true);
    try {
        const data = await api('/api/login', 'POST', {
            username: el('login-user').value,
            password: el('login-pass').value
        });
        state.currentUser = data.user;
        initApp();
        toast(`Welcome ${data.user.username}`, 'success');
    } catch(e) {}
    finally { btnLoading(btn, false); }
}

async function handleRegister(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btnLoading(btn, true);
    try {
        await api('/api/register', 'POST', {
            username: el('reg-user').value,
            password: el('reg-pass').value,
            role: el('reg-role').value,
            full_name: el('reg-name').value
        });
        toast('Account created!', 'success');
        switchAuthTab('login');
    } catch(e) {}
    finally { btnLoading(btn, false); }
}

async function logout(silent = false) {
    try { await api('/api/logout', 'POST'); } catch(e) {}
    state.currentUser = null;
    state.audits = [];
    if(state.eventSource) state.eventSource.close();
    
    el('view-auth').classList.add('active');
    el('view-auth').style.display = 'flex';
    el('app-layout').style.display = 'none';
    el('login-form').reset();
    
    if(!silent) toast('Logged out successfully', 'info');
}

function switchAuthTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-btn')[tab === 'login' ? 0 : 1].classList.add('active');
    if(tab === 'login') {
        el('login-form').style.display = 'block';
        el('reg-form').style.display = 'none';
    } else {
        el('login-form').style.display = 'none';
        el('reg-form').style.display = 'block';
    }
}

function selectRole(role, btn) {
    el('reg-role').value = role;
    document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
}

// Modals
function showAddVendorModal() { el('add-vendor-modal').classList.remove('hidden'); }
function closeModal() {
    el('add-vendor-modal').classList.add('hidden');
    el('settings-modal').classList.add('hidden');
}
function openSettings() {
    el('settings-modal').classList.remove('hidden');
    el('settings-name').value = state.currentUser.full_name || state.currentUser.username;
}
function closeSettings() { el('settings-modal').classList.add('hidden'); }
function saveSettings() {
    const newName = el('settings-name').value;
    state.currentUser.full_name = newName;
    updateProfileUI();
    toast('Settings updated locally', 'success');
    closeSettings();
}

async function handleAddVendor(e) {
    e.preventDefault();
    try {
        await api('/api/my-vendors', 'POST', {
            name: el('modal-vendor-name').value,
            gstin: el('modal-vendor-gstin').value,
            address: el('modal-vendor-address').value
        });
        toast('Vendor request submitted', 'success');
        closeModal();
        loadMyVendors();
    } catch(err) {}
}

// SSE
function startSSE() {
    if(typeof EventSource === 'undefined') return;
    if (state.eventSource) state.eventSource.close();
    state.eventSource = new EventSource('/api/events');
    state.eventSource.onerror = () => console.log("SSE disconnected");
    state.eventSource.onmessage = (event) => {
        if (!el('view-dashboard').classList.contains('hidden')) loadDashboard();
        else toast('New update available', 'info');
    };
}

// Charts
let vendorChart = null;
let statusChart = null;

function renderCharts(vendorData, statusData) {
    const ctx1 = el('chart-vendor')?.getContext('2d');
    const ctx2 = el('chart-status')?.getContext('2d');
    if(!ctx1 || !ctx2) return;
    
    if (vendorChart) vendorChart.destroy();
    if (statusChart) statusChart.destroy();
    
    vendorChart = new Chart(ctx1, {
        type: 'bar',
        data: {
            labels: vendorData.map(d => d.vendor_name),
            datasets: [{
                label: 'Total Spend (₹)',
                data: vendorData.map(d => d.total),
                backgroundColor: 'rgba(49, 130, 206, 0.7)',
                borderColor: 'rgba(49, 130, 206, 1)',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false,
            scales: { y: { begin_at_zero: true, ticks: { callback: (value) => '₹' + value } } },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${formatCurrency(c.raw)}` } } }
        }
    });
    
    const colors = { 'PENDING_REVIEW': '#D69E2E', 'VERIFIED': '#38A169', 'REJECTED': '#E53E3E', 'PENDING': '#D69E2E' };
    statusChart = new Chart(ctx2, {
        type: 'doughnut',
        data: {
            labels: statusData.map(d => d.status),
            datasets: [{
                data: statusData.map(d => d.count),
                backgroundColor: statusData.map(d => colors[d.status] || '#CBD5E0'),
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } } 
        }
    });
}

function setupEventListeners() {
    el('login-form').addEventListener('submit', handleLogin);
    el('reg-form').addEventListener('submit', handleRegister);
    el('create-audit-form').addEventListener('submit', handleCreateAudit);
    el('verify-user-select').addEventListener('change', (e) => onVerifyChange(e.target.value));
    el('add-vendor-form').addEventListener('submit', handleAddVendor);
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) closeModal();
    });
}