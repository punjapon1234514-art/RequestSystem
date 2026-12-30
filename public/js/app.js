// =====================================================================
// app.js — โลจิกหลักของระบบ (Auth, Admin CRUD & Reports, Teacher Forms & Schedule)
// =====================================================================

let state = loadState();
let currentUser = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
let currentRole = 'teacher';
let currentTab = 'dashboard';

// UI Filter States
let adminCourseFilter = { search: '', semester: 'all' };
let adminRoomFilter = { search: '', roomType: 'all', building: 'all' };
let adminSecFilter = { search: '', level: 'all' };
let adminReportFilter = { semester: 'all', status: 'all', search: '' };
let adminScheduleFilter = { teacherEmail: 'teacher@rmutsb.ac.th', semester: '1/2569', view: 'grid' };

let teacherFormFilter = { search: '', semester: 'all', status: 'all' };
let teacherScheduleFilter = { semester: '1/2569', view: 'grid' };

// Teacher Form Working State (Create / Edit)
let editingRequestId = null;
let formDraftRows = [];
let formPrefillNotice = '';

function loadState() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && parsed.users.length) return parsed;
    }
  } catch (e) {
    console.warn('Resetting corrupted state:', e);
  }
  return JSON.parse(JSON.stringify(defaultData));
}

function saveState() {
  localStorage.setItem(DB_KEY, JSON.stringify(state));
}

// ---------- GENERAL MODAL HELPERS ----------
function openAppModal(title, bodyHtml) {
  document.getElementById('app-modal-title').textContent = title;
  document.getElementById('app-modal-body').innerHTML = bodyHtml;
  document.getElementById('app-modal').classList.add('open');
}

function closeAppModal() {
  document.getElementById('app-modal').classList.remove('open');
}

// ---------- AUTHENTICATION ----------
function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  if (!msg) {
    el.textContent = '';
    el.classList.remove('show');
    return;
  }
  el.textContent = msg;
  el.classList.add('show');
}

function switchAuthTab(tab) {
  showAuthError('');
  const isLogin = tab === 'login';
  document.getElementById('tab-login').classList.toggle('active', isLogin);
  document.getElementById('tab-register').classList.toggle('active', !isLogin);
  document.getElementById('form-login').style.display = isLogin ? 'block' : 'none';
  document.getElementById('form-register').style.display = isLogin ? 'none' : 'block';
  document.getElementById('auth-heading').textContent = isLogin ? 'เข้าสู่ระบบ' : 'สมัครสมาชิกใหม่';
  document.getElementById('auth-subheading').textContent = isLogin
    ? 'กรอกชื่อผู้ใช้งานหรืออีเมล และรหัสผ่านเพื่อเข้าใช้งานระบบ'
    : 'กรอกข้อมูลส่วนตัวและบัญชีผู้ใช้งานให้ครบถ้วนเพื่อลงทะเบียน';
}

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const showing = input.type === 'text';
  input.type = showing ? 'password' : 'text';
  btn.textContent = showing ? '👁' : '🙈';
}

function toggleOtherField(selectId, wrapId, inputId) {
  const sel = document.getElementById(selectId);
  const wrap = document.getElementById(wrapId);
  const input = document.getElementById(inputId);
  const isOther = sel.value === '__other__';
  wrap.style.display = isOther ? 'block' : 'none';
  input.required = isOther;
  if (!isOther) input.value = '';
}

function syncRoleFromPosition() {
  toggleOtherField('reg-position', 'reg-position-other-wrap', 'reg-position-other');
  const pos = document.getElementById('reg-position').value;
  const roleSel = document.getElementById('reg-role');
  if (pos.includes('ผู้ดูแลระบบ') || pos.includes('เจ้าหน้าที่')) roleSel.value = 'admin';
  else if (pos && pos !== '__other__') roleSel.value = 'teacher';
}

function handleLogin(e) {
  e.preventDefault();
  showAuthError('');
  const identifier = document.getElementById('login-identifier').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;

  const user = state.users.find(u =>
    ((u.email && u.email.toLowerCase() === identifier) ||
     (u.username && u.username.toLowerCase() === identifier)) &&
    u.password === password
  );

  if (!user) {
    showAuthError('ชื่อผู้ใช้งาน/อีเมล หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    return;
  }

  currentUser = user;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  enterApp();
}

function handleRegister(e) {
  e.preventDefault();
  showAuthError('');

  const prefixSel = document.getElementById('reg-prefix').value;
  const title_prefix = prefixSel === '__other__' ? document.getElementById('reg-prefix-other').value.trim() : prefixSel;
  const fullname = document.getElementById('reg-fullname').value.trim();
  const posSel = document.getElementById('reg-position').value;
  const position = posSel === '__other__' ? document.getElementById('reg-position-other').value.trim() : posSel;
  const deptSel = document.getElementById('reg-department').value;
  const department = deptSel === '__other__' ? document.getElementById('reg-dept-other').value.trim() : deptSel;
  const username = document.getElementById('reg-username').value.trim().toLowerCase();
  const phone = document.getElementById('reg-phone').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const role = document.getElementById('reg-role').value;
  const password = document.getElementById('reg-password').value;
  const confirmPassword = document.getElementById('reg-confirm-password').value;

  if (!title_prefix || !fullname || !position || !department) {
    showAuthError('กรุณากรอกข้อมูลส่วนตัวให้ครบถ้วน');
    return;
  }
  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length < 9 || digitsOnly.length > 10) {
    showAuthError('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9-10 หลัก)');
    return;
  }
  if (password !== confirmPassword) {
    showAuthError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
    return;
  }
  if (state.users.some(u => u.username && u.username.toLowerCase() === username)) {
    showAuthError('ชื่อผู้ใช้งาน (Username) นี้ถูกใช้งานแล้ว กรุณาตั้งชื่ออื่น');
    return;
  }
  if (state.users.some(u => u.email.toLowerCase() === email)) {
    showAuthError('อีเมลนี้ถูกใช้งานแล้ว กรุณาใช้อีเมลอื่น');
    return;
  }

  const newUser = { id: 'u' + Date.now(), title_prefix, fullname, username, email, phone, position, department, password, role };
  state.users.push(newUser);
  saveState();

  currentUser = newUser;
  localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
  showToast('สมัครสมาชิกสำเร็จ! ยินดีต้อนรับเข้าสู่ระบบ');
  enterApp();
}

function handleLogout() {
  if (!confirm('ต้องการออกจากระบบใช่หรือไม่?')) return;
  currentUser = null;
  localStorage.removeItem(SESSION_KEY);
  document.getElementById('app-screen').style.display = 'none';
  document.getElementById('auth-screen').style.display = 'flex';
  switchAuthTab('login');
  document.getElementById('form-login').reset();
}

function updateHeaderUser() {
  document.getElementById('header-user-name').textContent = getDisplayFullname(currentUser);
  const subParts = [currentUser.position, currentUser.department].filter(Boolean);
  document.getElementById('header-user-role').textContent =
    subParts.length ? subParts.join(' · ') : (currentRole === 'teacher' ? 'อาจารย์' : 'ผู้ดูแลระบบ');
}

function enterApp() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-screen').style.display = 'block';
  currentRole = currentUser.role || 'teacher';
  currentTab = currentRole === 'teacher' ? 'dashboard' : 'admin-dashboard';
  // Reset admin schedule selector to first teacher if available
  const firstTeacher = state.users.find(u => u.role === 'teacher');
  if (firstTeacher) adminScheduleFilter.teacherEmail = firstTeacher.email;
  updateHeaderUser();
  renderSidebar();
  renderMain();
}

// ---------- NAVIGATION ----------
function switchTab(tab) {
  currentTab = tab;
  if (tab === 'teacher-form' && !editingRequestId && formDraftRows.length === 0) {
    initBlankTeacherForm();
  }
  renderSidebar();
  renderMain();
}

function renderSidebar() {
  const sidebar = document.getElementById('sidebar-menu');
  const pendingAll = state.requests.filter(r => r.status === 'pending').length;
  const myPending = getMyRequests().filter(r => r.status === 'pending').length;

  if (currentRole === 'teacher') {
    sidebar.innerHTML = `
      <div class="menu-title">เมนูอาจารย์</div>
      <button type="button" class="nav-item ${currentTab==='dashboard'?'active':''}" onclick="switchTab('dashboard')">
        <span class="nav-item-label">📊 แดชบอร์ด & แบบฟอร์ม</span>
        ${myPending ? `<span class="nav-pill">${myPending}</span>` : ''}
      </button>
      <button type="button" class="nav-item ${currentTab==='teacher-form'?'active':''}" onclick="startNewTeacherForm()">
        <span class="nav-item-label">📝 สร้างแบบฟอร์มขอสอนชดเชย</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='teacher-schedule'?'active':''}" onclick="switchTab('teacher-schedule')">
        <span class="nav-item-label">📅 ตารางสอนประจำสัปดาห์</span>
      </button>
      <div class="menu-title" style="margin-top:1.35rem">บัญชีและระบบ</div>
      <button type="button" class="nav-item ${currentTab==='profile'?'active':''}" onclick="switchTab('profile')">
        <span class="nav-item-label">👤 ข้อมูลส่วนตัว</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='supabase-config'?'active':''}" onclick="switchTab('supabase-config')">
        <span class="nav-item-label">🗄️ ตั้งค่า Supabase</span>
      </button>
    `;
  } else {
    sidebar.innerHTML = `
      <div class="menu-title">เมนูผู้ดูแลระบบ</div>
      <button type="button" class="nav-item ${currentTab==='admin-dashboard'?'active':''}" onclick="switchTab('admin-dashboard')">
        <span class="nav-item-label">📈 ภาพรวมระบบ</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='admin-courses'?'active':''}" onclick="switchTab('admin-courses')">
        <span class="nav-item-label">📚 จัดการรายวิชา</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='admin-rooms'?'active':''}" onclick="switchTab('admin-rooms')">
        <span class="nav-item-label">🏫 จัดการห้องเรียน</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='admin-sections'?'active':''}" onclick="switchTab('admin-sections')">
        <span class="nav-item-label">👥 จัดการห้องนักศึกษา (Sec.)</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='admin-schedules'?'active':''}" onclick="switchTab('admin-schedules')">
        <span class="nav-item-label">📅 จัดการตารางสอนอาจารย์</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='admin-reports'?'active':''}" onclick="switchTab('admin-reports')">
        <span class="nav-item-label">📑 รายงานแยกตามภาคการศึกษา</span>
        ${pendingAll ? `<span class="nav-pill">${pendingAll}</span>` : ''}
      </button>
      <div class="menu-title" style="margin-top:1.35rem">บัญชีและระบบ</div>
      <button type="button" class="nav-item ${currentTab==='profile'?'active':''}" onclick="switchTab('profile')">
        <span class="nav-item-label">👤 ข้อมูลส่วนตัว</span>
      </button>
      <button type="button" class="nav-item ${currentTab==='supabase-config'?'active':''}" onclick="switchTab('supabase-config')">
        <span class="nav-item-label">🗄️ ตั้งค่า Supabase</span>
      </button>
    `;
  }
}

function renderMain() {
  const main = document.getElementById('main-content');
  if (currentTab === 'dashboard') renderTeacherDashboard(main);
  else if (currentTab === 'teacher-form') renderTeacherForm(main);
  else if (currentTab === 'teacher-schedule') renderTeacherSchedule(main);
  else if (currentTab === 'admin-dashboard') renderAdminDashboard(main);
  else if (currentTab === 'admin-courses') renderAdminCourses(main);
  else if (currentTab === 'admin-rooms') renderAdminRooms(main);
  else if (currentTab === 'admin-sections') renderAdminSections(main);
  else if (currentTab === 'admin-schedules') renderAdminSchedules(main);
  else if (currentTab === 'admin-reports') renderAdminReports(main);
  else if (currentTab === 'profile') renderProfile(main);
  else if (currentTab === 'supabase-config') renderSupabaseConfig(main);
}

// ---------- SHARED: PROFILE & SUPABASE ----------
function renderProfile(el) {
  const u = currentUser;
  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>ข้อมูลส่วนตัวผู้ใช้งาน</h2>
        <span class="badge badge-approved">${u.role === 'admin' ? 'ผู้ดูแลระบบ' : 'อาจารย์'}</span>
      </div>
      <form onsubmit="updateProfile(event)">
        <div class="form-grid">
          <div class="form-group"><label>คำนำหน้า</label><input id="pf-prefix" required value="${escapeHtml(u.title_prefix)}"></div>
          <div class="form-group"><label>ชื่อ-นามสกุล</label><input id="pf-fullname" required value="${escapeHtml(u.fullname)}"></div>
          <div class="form-group"><label>ชื่อผู้ใช้งาน (Username)</label><input id="pf-username" readonly value="${escapeHtml(u.username)}"></div>
          <div class="form-group"><label>อีเมล</label><input id="pf-email" type="email" required value="${escapeHtml(u.email)}"></div>
          <div class="form-group"><label>เบอร์โทรศัพท์</label><input id="pf-phone" type="tel" required value="${escapeHtml(u.phone)}"></div>
          <div class="form-group"><label>ตำแหน่ง</label><input id="pf-position" required value="${escapeHtml(u.position)}"></div>
          <div class="form-group"><label>สาขาวิชา / หน่วยงาน</label><input id="pf-department" required value="${escapeHtml(u.department)}"></div>
        </div>
        <button type="submit" class="btn btn-gold">💾 บันทึกการแก้ไขข้อมูล</button>
      </form>
    </div>
  `;
}

function updateProfile(e) {
  e.preventDefault();
  const updated = {
    ...currentUser,
    title_prefix: document.getElementById('pf-prefix').value.trim(),
    fullname: document.getElementById('pf-fullname').value.trim(),
    email: document.getElementById('pf-email').value.trim().toLowerCase(),
    phone: document.getElementById('pf-phone').value.trim(),
    position: document.getElementById('pf-position').value.trim(),
    department: document.getElementById('pf-department').value.trim()
  };
  if (state.users.some(u => u.id !== updated.id && u.email.toLowerCase() === updated.email)) {
    alert('อีเมลนี้ถูกใช้งานโดยบัญชีอื่นแล้ว');
    return;
  }
  state.users = state.users.map(u => u.id === updated.id ? updated : u);
  currentUser = updated;
  localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
  saveState();
  updateHeaderUser();
  showToast('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
}

function renderSupabaseConfig(el) {
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><h2>ตั้งค่าการเชื่อมต่อฐานข้อมูล Supabase</h2></div>
      <p style="margin-top:0;color:var(--text-muted);font-size:0.9rem">
        นำไฟล์ <code>sql/schema.sql</code> ไปรันใน Supabase SQL Editor แล้วนำ URL และ Anon Key มากรอกในไฟล์ <code>.env</code> หรือบันทึกไว้ในหน้านี้
      </p>
      <div class="form-grid">
        <div class="form-group"><label>SUPABASE_URL</label><input value="${escapeHtml(localStorage.getItem('sb_url')||'')}" id="sb-url" placeholder="https://xxxx.supabase.co"></div>
        <div class="form-group"><label>SUPABASE_ANON_KEY</label><input value="${escapeHtml(localStorage.getItem('sb_key')||'')}" id="sb-key" placeholder="eyJhbGciOi..."></div>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-primary" onclick="saveSupabaseConfig()">💾 บันทึกและซิงค์ข้อมูล</button>
        <button type="button" class="btn btn-outline" onclick="syncMasterRoomsAndSectionsFromSupabase(false)">🔄 ดึงห้องเรียน/Sec. ล่าสุด</button>
        <button type="button" class="btn btn-outline" onclick="if(confirm('ต้องการรีเซ็ตข้อมูลตัวอย่างกลับเป็นค่าเริ่มต้นใช่หรือไม่?')){localStorage.removeItem(DB_KEY);state=JSON.parse(JSON.stringify(defaultData));saveState();showToast('รีเซ็ตข้อมูลตัวอย่างเรียบร้อยแล้ว');renderMain();}">↩ รีเซ็ตข้อมูลตัวอย่าง</button>
      </div>
    </div>
  `;
}

// =====================================================================
//                       SYSTEM 1: ADMIN VIEWS
// =====================================================================

function renderAdminDashboard(el) {
  const pending = state.requests.filter(r => r.status === 'pending');
  const approved = state.requests.filter(r => r.status === 'approved').length;
  const semesters = getAllSemesters(state);

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card navy"><div class="label">รายวิชาทั้งหมด</div><div class="value">${state.courses.length}</div><div class="sub"><a href="#" onclick="switchTab('admin-courses');return false">จัดการรายวิชา →</a></div></div>
      <div class="stat-card navy"><div class="label">ห้องเรียนทั้งหมด</div><div class="value">${state.rooms.length}</div><div class="sub"><a href="#" onclick="switchTab('admin-rooms');return false">จัดการห้องเรียน →</a></div></div>
      <div class="stat-card navy"><div class="label">ห้องนักศึกษา (Sec.)</div><div class="value">${state.sections.length}</div><div class="sub"><a href="#" onclick="switchTab('admin-sections');return false">จัดการ Sec. →</a></div></div>
      <div class="stat-card warning"><div class="label">คำขอรออนุมัติ</div><div class="value" style="color:#B45309">${pending.length}</div><div class="sub">จากทั้งหมด ${state.requests.length} คำขอ</div></div>
      <div class="stat-card success"><div class="label">อนุมัติแล้ว</div><div class="value" style="color:#15803D">${approved}</div><div class="sub"><a href="#" onclick="switchTab('admin-reports');return false">ดูรายงานทั้งหมด →</a></div></div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>สรุปผู้ขอสอนชดเชยแยกตามภาคการศึกษา</h2>
        <button type="button" class="btn btn-gold btn-sm" onclick="switchTab('admin-reports')">📑 เปิดหน้ารายงานเต็ม</button>
      </div>
      <div class="sem-cards">
        ${semesters.map(sem => {
          const list = state.requests.filter(r => r.semester === sem);
          const p = list.filter(r => r.status === 'pending').length;
          const a = list.filter(r => r.status === 'approved').length;
          const hrs = list.reduce((s, r) => s + getRequestTotalHours(r), 0);
          return `
            <div class="sem-card" onclick="adminReportFilter.semester='${escapeHtml(sem)}';switchTab('admin-reports')">
              <div class="sem-card-head">
                <span class="sem-card-title">ภาคการศึกษา ${escapeHtml(sem)}</span>
                <span class="badge badge-navy">${list.length} คำขอ</span>
              </div>
              <div class="sem-card-stats">
                <span>⏳ รอ: <b>${p}</b></span>
                <span>✅ อนุมัติ: <b>${a}</b></span>
                <span>🕒 รวม: <b>${hrs} ชม.</b></span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>รายการคำขอที่รออนุมัติ (${pending.length})</h2>
        <button type="button" class="btn btn-outline btn-sm" onclick="adminReportFilter.status='pending';switchTab('admin-reports')">ดูทั้งหมด</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>วันที่ยื่น</th><th>ภาค</th><th>ชื่ออาจารย์</th><th>เหตุผล</th><th>รายวิชา</th><th class="center">ชม.</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${pending.length === 0 ? `<tr><td colspan="7" class="empty-cell">🎉 ไม่มีคำขอที่ค้างรออนุมัติในขณะนี้</td></tr>` :
              pending.map(r => `
                <tr>
                  <td>${escapeHtml(formatShortThaiDate(r.docDate))}</td>
                  <td><span class="badge badge-navy">${escapeHtml(r.semester)}</span></td>
                  <td>${escapeHtml(r.teacherName)}</td>
                  <td>${escapeHtml(getReasonLabel(r.reasonType))}</td>
                  <td>${(r.rows || []).map(row => `${escapeHtml(row.course)} (${escapeHtml(row.sec)})`).join('<br>')}</td>
                  <td class="center">${getRequestTotalHours(r)}</td>
                  <td>
                    <div class="btn-group">
                      <button type="button" class="btn btn-success btn-sm" onclick="openReviewModal('${escapeHtml(r.id)}','approved')">อนุมัติ</button>
                      <button type="button" class="btn btn-danger btn-sm" onclick="openReviewModal('${escapeHtml(r.id)}','rejected')">ไม่อนุมัติ</button>
                      <button type="button" class="btn btn-primary btn-sm" onclick="previewPDF('${escapeHtml(r.id)}')">PDF</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ---------- ADMIN: COURSES CRUD ----------
function renderAdminCourses(el) {
  const sems = getAllSemesters(state);
  const q = adminCourseFilter.search.trim().toLowerCase();
  const filtered = state.courses.filter(c => {
    const matchSem = adminCourseFilter.semester === 'all' || c.semester === adminCourseFilter.semester;
    const matchQ = !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
    return matchSem && matchQ;
  });

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>📚 จัดการรายวิชา</h2>
        <div class="header-actions">
          <button type="button" class="btn btn-gold" onclick="openCourseModal()">+ เพิ่มรายวิชาใหม่</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="exportCoursesCSV()">Export CSV</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="fg">
          <label>ค้นหารหัสวิชา / ชื่อรายวิชา</label>
          <input type="text" value="${escapeHtml(adminCourseFilter.search)}" placeholder="พิมพ์คำค้นหา..." oninput="adminCourseFilter.search=this.value;renderMain()">
        </div>
        <div class="fg fg-sm">
          <label>ภาคการศึกษา</label>
          <select onchange="adminCourseFilter.semester=this.value;renderMain()">
            <option value="all" ${adminCourseFilter.semester==='all'?'selected':''}>ทุกภาคการศึกษา</option>
            ${sems.map(s => `<option value="${escapeHtml(s)}" ${adminCourseFilter.semester===s?'selected':''}>${escapeHtml(s)}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="adminCourseFilter={search:'',semester:'all'};renderMain()">ล้างตัวกรอง</button>
      </div>

      <div class="result-count">แสดง ${filtered.length} จากทั้งหมด ${state.courses.length} รายวิชา</div>

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัสวิชา</th><th>ชื่อรายวิชา</th><th class="center">หน่วยกิต</th><th class="center">ภาคการศึกษา</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="5" class="empty-cell">ไม่พบรายวิชาที่ค้นหา</td></tr>` :
              filtered.map(c => `
                <tr>
                  <td><b>${escapeHtml(c.code)}</b></td>
                  <td>${escapeHtml(c.name)}</td>
                  <td class="center">${escapeHtml(c.credits)}</td>
                  <td class="center"><span class="badge badge-navy">${escapeHtml(c.semester)}</span></td>
                  <td>
                    <div class="btn-group">
                      <button type="button" class="btn btn-warning btn-sm" onclick="openCourseModal('${escapeHtml(c.id)}')">✏️ แก้ไข</button>
                      <button type="button" class="btn btn-danger btn-sm" onclick="deleteCourse('${escapeHtml(c.id)}')">🗑️ ลบ</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openCourseModal(id = null) {
  const c = id ? state.courses.find(x => x.id === id) : null;
  const sems = getAllSemesters(state);
  openAppModal(c ? `แก้ไขรายวิชา (${c.code})` : 'เพิ่มรายวิชาใหม่', `
    <form onsubmit="saveCourse(event, '${id || ''}')">
      <div class="form-grid">
        <div class="form-group"><label>รหัสวิชา <span class="req-star">*</span></label><input id="mc-code" required value="${escapeHtml(c?.code || '')}" placeholder="เช่น BIS401"></div>
        <div class="form-group"><label>ภาคการศึกษา <span class="req-star">*</span></label>
          <input id="mc-sem" list="sem-datalist" required value="${escapeHtml(c?.semester || '1/2569')}" placeholder="เช่น 1/2569">
          <datalist id="sem-datalist">${sems.map(s => `<option value="${escapeHtml(s)}">`).join('')}</datalist>
        </div>
      </div>
      <div class="form-group"><label>ชื่อรายวิชา <span class="req-star">*</span></label><input id="mc-name" required value="${escapeHtml(c?.name || '')}" placeholder="ระบุชื่อรายวิชา"></div>
      <div class="form-group"><label>หน่วยกิต</label><input id="mc-credits" value="${escapeHtml(c?.credits || '3(2-2-5)')}" placeholder="เช่น 3(2-2-5)"></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="closeAppModal()">ยกเลิก</button>
        <button type="submit" class="btn btn-gold">💾 บันทึก</button>
      </div>
    </form>
  `);
}

function saveCourse(e, id) {
  e.preventDefault();
  const code = document.getElementById('mc-code').value.trim().toUpperCase();
  const name = document.getElementById('mc-name').value.trim();
  const credits = document.getElementById('mc-credits').value.trim() || '3(2-2-5)';
  const semester = document.getElementById('mc-sem').value.trim();

  const dup = state.courses.some(c => c.id !== id && c.code.toUpperCase() === code && c.semester === semester);
  if (dup) {
    alert(`รหัสวิชา ${code} มีอยู่แล้วในภาคการศึกษา ${semester}`);
    return;
  }

  if (id) {
    state.courses = state.courses.map(c => c.id === id ? { ...c, code, name, credits, semester } : c);
    showToast(`แก้ไขรายวิชา ${code} เรียบร้อยแล้ว`);
  } else {
    state.courses.push({ id: 'c' + Date.now(), code, name, credits, semester });
    showToast(`เพิ่มรายวิชา ${code} เรียบร้อยแล้ว`);
  }
  saveState();
  closeAppModal();
  renderMain();
}

function deleteCourse(id) {
  const c = state.courses.find(x => x.id === id);
  if (!c) return;
  if (!confirm(`ยืนยันการลบรายวิชา "${c.code} ${c.name}" (${c.semester})?`)) return;
  state.courses = state.courses.filter(x => x.id !== id);
  saveState();
  showToast(`ลบรายวิชา ${c.code} แล้ว`);
  renderMain();
}

function exportCoursesCSV() {
  downloadCSV(
    'rmutsb-courses.csv',
    ['รหัสวิชา', 'ชื่อรายวิชา', 'หน่วยกิต', 'ภาคการศึกษา'],
    state.courses.map(c => [c.code, c.name, c.credits, c.semester])
  );
  showToast('ส่งออกไฟล์รายวิชา CSV แล้ว');
}

// ---------- ADMIN: ROOMS CRUD ----------
function renderAdminRooms(el) {
  const buildings = Array.from(new Set(state.rooms.map(r => r.building).filter(Boolean))).sort();
  const q = adminRoomFilter.search.trim().toLowerCase();
  const filtered = state.rooms.filter(r => {
    const matchQ = !q || r.room_code.toLowerCase().includes(q) || r.building.toLowerCase().includes(q);
    const matchB = adminRoomFilter.building === 'all' || r.building === adminRoomFilter.building;
    const matchT = adminRoomFilter.roomType === 'all' || r.room_type === adminRoomFilter.roomType;
    return matchQ && matchB && matchT;
  });

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>🏫 จัดการห้องเรียน</h2>
        <div class="header-actions">
          <button type="button" class="btn btn-gold" onclick="openRoomModal()">+ เพิ่มห้องเรียนใหม่</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="exportRoomsCSV()">Export CSV</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="fg">
          <label>ค้นหารหัสห้อง / อาคาร</label>
          <input type="text" value="${escapeHtml(adminRoomFilter.search)}" placeholder="เช่น BUS-301..." oninput="adminRoomFilter.search=this.value;renderMain()">
        </div>
        <div class="fg fg-sm">
          <label>อาคาร</label>
          <select onchange="adminRoomFilter.building=this.value;renderMain()">
            <option value="all" ${adminRoomFilter.building==='all'?'selected':''}>ทุกอาคาร</option>
            ${buildings.map(b => `<option value="${escapeHtml(b)}" ${adminRoomFilter.building===b?'selected':''}>${escapeHtml(b)}</option>`).join('')}
          </select>
        </div>
        <div class="fg fg-sm">
          <label>ประเภทห้อง</label>
          <select onchange="adminRoomFilter.roomType=this.value;renderMain()">
            <option value="all" ${adminRoomFilter.roomType==='all'?'selected':''}>ทุกประเภท</option>
            ${ROOM_TYPES.map(t => `<option value="${escapeHtml(t)}" ${adminRoomFilter.roomType===t?'selected':''}>${escapeHtml(t)}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="adminRoomFilter={search:'',roomType:'all',building:'all'};renderMain()">ล้างตัวกรอง</button>
      </div>

      <div class="result-count">แสดง ${filtered.length} จากทั้งหมด ${state.rooms.length} ห้องเรียน</div>

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัสห้อง</th><th>อาคาร</th><th>ประเภทห้อง</th><th class="center">ความจุ (คน)</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="5" class="empty-cell">ไม่พบห้องเรียนที่ค้นหา</td></tr>` :
              filtered.map(r => `
                <tr>
                  <td><b>${escapeHtml(r.room_code)}</b></td>
                  <td>${escapeHtml(r.building)}</td>
                  <td><span class="badge badge-gold">${escapeHtml(r.room_type || 'ห้องบรรยาย')}</span></td>
                  <td class="center">${escapeHtml(r.capacity)}</td>
                  <td>
                    <div class="btn-group">
                      <button type="button" class="btn btn-warning btn-sm" onclick="openRoomModal('${escapeHtml(r.id)}')">✏️ แก้ไข</button>
                      <button type="button" class="btn btn-danger btn-sm" onclick="deleteRoom('${escapeHtml(r.id)}')">🗑️ ลบ</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openRoomModal(id = null) {
  const r = id ? state.rooms.find(x => x.id === id) : null;
  openAppModal(r ? `แก้ไขห้องเรียน (${r.room_code})` : 'เพิ่มห้องเรียนใหม่', `
    <form onsubmit="saveRoom(event, '${id || ''}')">
      <div class="form-grid">
        <div class="form-group"><label>รหัสห้องเรียน <span class="req-star">*</span></label><input id="mr-code" required value="${escapeHtml(r?.room_code || '')}" placeholder="เช่น BUS-401"></div>
        <div class="form-group"><label>อาคาร <span class="req-star">*</span></label><input id="mr-bld" required value="${escapeHtml(r?.building || 'อาคาร 24')}" placeholder="เช่น อาคาร 24"></div>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>ประเภทห้อง</label>
          <select id="mr-type">
            ${ROOM_TYPES.map(t => `<option value="${escapeHtml(t)}" ${(r?.room_type || 'ห้องบรรยาย')===t?'selected':''}>${escapeHtml(t)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>ความจุ (คน) <span class="req-star">*</span></label><input id="mr-cap" type="number" min="1" max="500" required value="${escapeHtml(r?.capacity || 40)}"></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="closeAppModal()">ยกเลิก</button>
        <button type="submit" class="btn btn-gold">💾 บันทึก</button>
      </div>
    </form>
  `);
}

function saveRoom(e, id) {
  e.preventDefault();
  const room_code = document.getElementById('mr-code').value.trim().toUpperCase();
  const building = document.getElementById('mr-bld').value.trim();
  const room_type = document.getElementById('mr-type').value;
  const capacity = Number(document.getElementById('mr-cap').value) || 40;

  if (state.rooms.some(r => r.id !== id && r.room_code.toUpperCase() === room_code)) {
    alert(`รหัสห้อง ${room_code} มีอยู่ในระบบแล้ว`);
    return;
  }

  if (id) {
    state.rooms = state.rooms.map(r => r.id === id ? { ...r, room_code, building, room_type, capacity } : r);
    showToast(`แก้ไขห้องเรียน ${room_code} เรียบร้อยแล้ว`);
  } else {
    state.rooms.push({ id: 'r' + Date.now(), room_code, building, room_type, capacity });
    showToast(`เพิ่มห้องเรียน ${room_code} เรียบร้อยแล้ว`);
  }
  saveState();
  closeAppModal();
  renderMain();
}

function deleteRoom(id) {
  const r = state.rooms.find(x => x.id === id);
  if (!r) return;
  if (!confirm(`ยืนยันการลบห้องเรียน "${r.room_code}" (${r.building})?`)) return;
  state.rooms = state.rooms.filter(x => x.id !== id);
  saveState();
  showToast(`ลบห้องเรียน ${r.room_code} แล้ว`);
  renderMain();
}

function exportRoomsCSV() {
  downloadCSV(
    'rmutsb-rooms.csv',
    ['รหัสห้อง', 'อาคาร', 'ประเภทห้อง', 'ความจุ (คน)'],
    state.rooms.map(r => [r.room_code, r.building, r.room_type || 'ห้องบรรยาย', r.capacity])
  );
  showToast('ส่งออกไฟล์ห้องเรียน CSV แล้ว');
}

// ---------- ADMIN: SECTIONS (ห้องนักศึกษา) CRUD ----------
function renderAdminSections(el) {
  const q = adminSecFilter.search.trim().toLowerCase();
  const filtered = state.sections.filter(s => {
    const matchQ = !q || s.sec_code.toLowerCase().includes(q) || s.major.toLowerCase().includes(q);
    const matchL = adminSecFilter.level === 'all' || s.level === adminSecFilter.level;
    return matchQ && matchL;
  });

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>👥 จัดการห้องนักศึกษา (Sec.)</h2>
        <div class="header-actions">
          <button type="button" class="btn btn-gold" onclick="openSectionModal()">+ เพิ่ม Sec. ใหม่</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="exportSectionsCSV()">Export CSV</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="fg">
          <label>ค้นหารหัส Sec. / สาขาวิชา</label>
          <input type="text" value="${escapeHtml(adminSecFilter.search)}" placeholder="เช่น BIS.67-1 หรือ การบัญชี..." oninput="adminSecFilter.search=this.value;renderMain()">
        </div>
        <div class="fg fg-sm">
          <label>ระดับการศึกษา</label>
          <select onchange="adminSecFilter.level=this.value;renderMain()">
            <option value="all" ${adminSecFilter.level==='all'?'selected':''}>ทุกระดับ</option>
            ${EDU_LEVELS.map(lv => `<option value="${escapeHtml(lv)}" ${adminSecFilter.level===lv?'selected':''}>${escapeHtml(lv)}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="adminSecFilter={search:'',level:'all'};renderMain()">ล้างตัวกรอง</button>
      </div>

      <div class="result-count">แสดง ${filtered.length} จากทั้งหมด ${state.sections.length} กลุ่มเรียน (รวมนักศึกษา ${filtered.reduce((sum, s) => sum + (Number(s.student_count) || 0), 0)} คน)</div>

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัส Sec.</th><th>ระดับการศึกษา</th><th>สาขาวิชา</th><th class="center">จำนวนนักศึกษา (คน)</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="5" class="empty-cell">ไม่พบกลุ่มเรียน (Sec.) ที่ค้นหา</td></tr>` :
              filtered.map(s => `
                <tr>
                  <td><b>${escapeHtml(s.sec_code)}</b></td>
                  <td><span class="badge badge-navy">${escapeHtml(s.level)}</span></td>
                  <td>${escapeHtml(s.major)}</td>
                  <td class="center">${escapeHtml(s.student_count || 0)}</td>
                  <td>
                    <div class="btn-group">
                      <button type="button" class="btn btn-warning btn-sm" onclick="openSectionModal('${escapeHtml(s.id)}')">✏️ แก้ไข</button>
                      <button type="button" class="btn btn-danger btn-sm" onclick="deleteSection('${escapeHtml(s.id)}')">🗑️ ลบ</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openSectionModal(id = null) {
  const s = id ? state.sections.find(x => x.id === id) : null;
  openAppModal(s ? `แก้ไขห้องนักศึกษา (${s.sec_code})` : 'เพิ่มห้องนักศึกษา (Sec.) ใหม่', `
    <form onsubmit="saveSection(event, '${id || ''}')">
      <div class="form-grid">
        <div class="form-group"><label>รหัส Sec. <span class="req-star">*</span></label><input id="ms-code" required value="${escapeHtml(s?.sec_code || '')}" placeholder="เช่น BIS.69-1"></div>
        <div class="form-group"><label>ระดับการศึกษา <span class="req-star">*</span></label>
          <select id="ms-level">
            ${EDU_LEVELS.map(lv => `<option value="${escapeHtml(lv)}" ${(s?.level || 'ปริญญาตรี ภาคปกติ')===lv?'selected':''}>${escapeHtml(lv)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>สาขาวิชา <span class="req-star">*</span></label><input id="ms-major" required value="${escapeHtml(s?.major || 'เทคโนโลยีสารสนเทศทางธุรกิจ')}" placeholder="ระบุสาขาวิชา"></div>
        <div class="form-group"><label>จำนวนนักศึกษา (คน)</label><input id="ms-count" type="number" min="1" max="300" value="${escapeHtml(s?.student_count || 30)}"></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="closeAppModal()">ยกเลิก</button>
        <button type="submit" class="btn btn-gold">💾 บันทึก</button>
      </div>
    </form>
  `);
}

function saveSection(e, id) {
  e.preventDefault();
  const sec_code = document.getElementById('ms-code').value.trim().toUpperCase();
  const level = document.getElementById('ms-level').value;
  const major = document.getElementById('ms-major').value.trim();
  const student_count = Number(document.getElementById('ms-count').value) || 30;

  if (state.sections.some(s => s.id !== id && s.sec_code.toUpperCase() === sec_code)) {
    alert(`รหัส Sec. ${sec_code} มีอยู่ในระบบแล้ว`);
    return;
  }

  if (id) {
    state.sections = state.sections.map(s => s.id === id ? { ...s, sec_code, level, major, student_count } : s);
    showToast(`แก้ไขกลุ่มเรียน ${sec_code} เรียบร้อยแล้ว`);
  } else {
    state.sections.push({ id: 's' + Date.now(), sec_code, level, major, student_count });
    showToast(`เพิ่มกลุ่มเรียน ${sec_code} เรียบร้อยแล้ว`);
  }
  saveState();
  closeAppModal();
  renderMain();
}

function deleteSection(id) {
  const s = state.sections.find(x => x.id === id);
  if (!s) return;
  if (!confirm(`ยืนยันการลบห้องนักศึกษา "${s.sec_code}" (${s.major})?`)) return;
  state.sections = state.sections.filter(x => x.id !== id);
  saveState();
  showToast(`ลบกลุ่มเรียน ${s.sec_code} แล้ว`);
  renderMain();
}

function exportSectionsCSV() {
  downloadCSV(
    'rmutsb-sections.csv',
    ['รหัส Sec.', 'ระดับการศึกษา', 'สาขาวิชา', 'จำนวนนักศึกษา (คน)'],
    state.sections.map(s => [s.sec_code, s.level, s.major, s.student_count || 0])
  );
  showToast('ส่งออกไฟล์ Sec. CSV แล้ว');
}

// ---------- ADMIN: SCHEDULES MANAGEMENT ----------
function renderAdminSchedules(el) {
  const teachers = state.users.filter(u => u.role === 'teacher');
  const sems = getAllSemesters(state);
  if (!teachers.some(t => t.email === adminScheduleFilter.teacherEmail) && teachers.length) {
    adminScheduleFilter.teacherEmail = teachers[0].email;
  }
  const activeTeacher = teachers.find(t => t.email === adminScheduleFilter.teacherEmail);
  const teacherName = activeTeacher ? getDisplayFullname(activeTeacher) : '-';

  const slots = state.schedules.filter(s =>
    s.teacherEmail === adminScheduleFilter.teacherEmail &&
    s.semester === adminScheduleFilter.semester
  );
  const totalHrs = slots.reduce((sum, s) => sum + (parseFloat(s.hours) || calcHoursFromTimes(s.startTime, s.endTime)), 0);

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>📅 จัดการตารางสอนประจำสัปดาห์ของอาจารย์</h2>
        <div class="header-actions">
          <div class="view-toggle">
            <button type="button" class="${adminScheduleFilter.view==='grid'?'active':''}" onclick="adminScheduleFilter.view='grid';renderMain()">ตารางรายสัปดาห์</button>
            <button type="button" class="${adminScheduleFilter.view==='list'?'active':''}" onclick="adminScheduleFilter.view='list';renderMain()">รายการ</button>
          </div>
          <button type="button" class="btn btn-gold btn-sm" onclick="openScheduleModal(null, '${escapeHtml(adminScheduleFilter.teacherEmail)}', '${escapeHtml(adminScheduleFilter.semester)}')">+ เพิ่มคาบสอน</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="previewWeeklySchedulePDF('${escapeHtml(teacherName)}','${escapeHtml(adminScheduleFilter.teacherEmail)}','${escapeHtml(adminScheduleFilter.semester)}')">📄 PDF / พิมพ์</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="fg">
          <label>เลือกอาจารย์</label>
          <select onchange="adminScheduleFilter.teacherEmail=this.value;renderMain()">
            ${teachers.map(t => `<option value="${escapeHtml(t.email)}" ${adminScheduleFilter.teacherEmail===t.email?'selected':''}>${escapeHtml(getDisplayFullname(t))} (${escapeHtml(t.department || '')})</option>`).join('')}
          </select>
        </div>
        <div class="fg fg-sm">
          <label>ภาคการศึกษา</label>
          <select onchange="adminScheduleFilter.semester=this.value;renderMain()">
            ${sems.map(s => `<option value="${escapeHtml(s)}" ${adminScheduleFilter.semester===s?'selected':''}>${escapeHtml(s)}</option>`).join('')}
          </select>
        </div>
        <div style="font-size:0.85rem;color:var(--navy-main);font-weight:600;padding:0.45rem 0.25rem">
          รวม ${slots.length} คาบ | ${totalHrs} ชม./สัปดาห์
        </div>
      </div>

      ${adminScheduleFilter.view === 'grid'
        ? buildTimetableGridHTML(slots, false)
        : buildScheduleListHTML(slots, false)}
    </div>
  `;
}

// ---------- ADMIN: REPORTS BY SEMESTER ----------
function getFilteredReportRequests(semesterFilter, statusFilter, searchText) {
  const q = String(searchText || '').trim().toLowerCase();
  return state.requests.filter(r => {
    const matchSem = semesterFilter === 'all' || r.semester === semesterFilter;
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchQ = !q ||
      (r.teacherName || '').toLowerCase().includes(q) ||
      (r.department || '').toLowerCase().includes(q) ||
      (r.dutySubject || '').toLowerCase().includes(q) ||
      (r.rows || []).some(row => (row.course || '').toLowerCase().includes(q) || (row.sec || '').toLowerCase().includes(q));
    return matchSem && matchStatus && matchQ;
  }).sort((a, b) => (b.docDate || '').localeCompare(a.docDate || ''));
}

function renderAdminReports(el) {
  const sems = getAllSemesters(state);
  const filtered = getFilteredReportRequests(
    adminReportFilter.semester,
    adminReportFilter.status,
    adminReportFilter.search
  );

  const pending = filtered.filter(r => r.status === 'pending').length;
  const approved = filtered.filter(r => r.status === 'approved').length;
  const rejected = filtered.filter(r => r.status === 'rejected').length;
  const totalHrs = filtered.reduce((sum, r) => sum + getRequestTotalHours(r), 0);

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>📑 รายงานผู้ขอสอนชดเชย แยกตามภาคการศึกษา</h2>
        <div class="header-actions">
          <button type="button" class="btn btn-gold" onclick="previewSemesterReportPDF(adminReportFilter.semester, adminReportFilter.status, adminReportFilter.search)">📄 ออกรายงาน PDF / พิมพ์</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="exportReportCSV()">📥 Export CSV</button>
        </div>
      </div>

      <!-- การ์ดเลือกดูสรุปแต่ละภาคการศึกษาแบบเร็ว -->
      <div class="sem-cards">
        <div class="sem-card ${adminReportFilter.semester==='all'?'active':''}" onclick="adminReportFilter.semester='all';renderMain()">
          <div class="sem-card-head">
            <span class="sem-card-title">ทุกภาคการศึกษา</span>
            <span class="badge badge-navy">${state.requests.length} คำขอ</span>
          </div>
          <div class="sem-card-stats">
            <span>⏳ รอ: <b>${state.requests.filter(r=>r.status==='pending').length}</b></span>
            <span>✅ อนุมัติ: <b>${state.requests.filter(r=>r.status==='approved').length}</b></span>
            <span>❌ ไม่อนุมัติ: <b>${state.requests.filter(r=>r.status==='rejected').length}</b></span>
          </div>
        </div>
        ${sems.map(sem => {
          const list = state.requests.filter(r => r.semester === sem);
          return `
            <div class="sem-card ${adminReportFilter.semester===sem?'active':''}" onclick="adminReportFilter.semester='${escapeHtml(sem)}';renderMain()">
              <div class="sem-card-head">
                <span class="sem-card-title">ภาค ${escapeHtml(sem)}</span>
                <span class="badge badge-navy">${list.length} คำขอ</span>
              </div>
              <div class="sem-card-stats">
                <span>⏳ รอ: <b>${list.filter(r=>r.status==='pending').length}</b></span>
                <span>✅ อนุมัติ: <b>${list.filter(r=>r.status==='approved').length}</b></span>
                <span>🕒 <b>${list.reduce((s, r) => s + getRequestTotalHours(r), 0)} ชม.</b></span>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- ตัวกรองละเอียด -->
      <div class="filter-bar">
        <div class="fg fg-sm">
          <label>ภาคการศึกษา</label>
          <select onchange="adminReportFilter.semester=this.value;renderMain()">
            <option value="all" ${adminReportFilter.semester==='all'?'selected':''}>ทุกภาคการศึกษา</option>
            ${sems.map(s => `<option value="${escapeHtml(s)}" ${adminReportFilter.semester===s?'selected':''}>ภาคการศึกษา ${escapeHtml(s)}</option>`).join('')}
          </select>
        </div>
        <div class="fg fg-sm">
          <label>สถานะคำขอ</label>
          <select onchange="adminReportFilter.status=this.value;renderMain()">
            <option value="all" ${adminReportFilter.status==='all'?'selected':''}>ทุกสถานะ</option>
            <option value="pending" ${adminReportFilter.status==='pending'?'selected':''}>รออนุมัติ</option>
            <option value="approved" ${adminReportFilter.status==='approved'?'selected':''}>อนุมัติแล้ว</option>
            <option value="rejected" ${adminReportFilter.status==='rejected'?'selected':''}>ไม่อนุมัติ</option>
          </select>
        </div>
        <div class="fg">
          <label>ค้นหาชื่ออาจารย์ / รายวิชา / Sec. / สาขา</label>
          <input type="text" value="${escapeHtml(adminReportFilter.search)}" placeholder="พิมพ์ชื่ออาจารย์หรือรายวิชา..." oninput="adminReportFilter.search=this.value;renderMain()">
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="adminReportFilter={semester:'all',status:'all',search:''};renderMain()">ล้างตัวกรอง</button>
      </div>

      <!-- สถิติตามตัวกรอง -->
      <div class="stats-grid" style="margin-bottom:1rem">
        <div class="stat-card navy"><div class="label">คำขอตามตัวกรอง</div><div class="value">${filtered.length}</div></div>
        <div class="stat-card warning"><div class="label">รออนุมัติ</div><div class="value" style="color:#B45309">${pending}</div></div>
        <div class="stat-card success"><div class="label">อนุมัติแล้ว</div><div class="value" style="color:#15803D">${approved}</div></div>
        <div class="stat-card danger"><div class="label">ไม่อนุมัติ</div><div class="value" style="color:#B91C1C">${rejected}</div></div>
        <div class="stat-card"><div class="label">รวมชั่วโมงสอน</div><div class="value">${totalHrs}</div></div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>วันที่ยื่น</th>
              <th class="center">ภาคการศึกษา</th>
              <th>ชื่ออาจารย์ผู้ขอ</th>
              <th>ระดับ / เหตุผล</th>
              <th>รายวิชา (Sec. / ห้อง)</th>
              <th class="center">ชม.</th>
              <th class="center">สถานะ</th>
              <th>พิจารณา / เอกสาร</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="8" class="empty-cell">ไม่พบรายการผู้ขอสอนชดเชยตามเงื่อนไขที่เลือก</td></tr>` :
              filtered.map(r => `
                <tr>
                  <td>${escapeHtml(formatShortThaiDate(r.docDate))}</td>
                  <td class="center"><span class="badge badge-navy">${escapeHtml(r.semester)}</span></td>
                  <td>
                    <b>${escapeHtml(r.teacherName)}</b>
                    <div style="font-size:0.75rem;color:var(--text-muted)">${escapeHtml(r.department || '')}</div>
                  </td>
                  <td>
                    <div>${escapeHtml(r.level)}</div>
                    <div style="font-size:0.75rem;color:var(--text-muted)">${escapeHtml(getReasonLabel(r.reasonType))}</div>
                  </td>
                  <td>${(r.rows || []).map(row => `• ${escapeHtml(row.course)} <span style="color:var(--text-muted)">(${escapeHtml(row.sec)} / ${escapeHtml(row.room)})</span>`).join('<br>')}</td>
                  <td class="center"><b>${getRequestTotalHours(r)}</b></td>
                  <td class="center">
                    <span class="badge badge-${escapeHtml(r.status)}">${getStatusLabel(r.status)}</span>
                    ${r.reviewNote ? `<div style="font-size:0.71rem;color:var(--text-muted);margin-top:3px;max-width:140px">${escapeHtml(r.reviewNote)}</div>` : ''}
                  </td>
                  <td>
                    <div class="btn-group">
                      <button type="button" class="btn btn-success btn-sm" onclick="openReviewModal('${escapeHtml(r.id)}','approved')">อนุมัติ</button>
                      <button type="button" class="btn btn-danger btn-sm" onclick="openReviewModal('${escapeHtml(r.id)}','rejected')">ไม่อนุมัติ</button>
                      <button type="button" class="btn btn-primary btn-sm" onclick="previewPDF('${escapeHtml(r.id)}')">PDF</button>
                      <button type="button" class="btn btn-outline btn-sm" onclick="deleteRequest('${escapeHtml(r.id)}')">ลบ</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openReviewModal(id, presetStatus) {
  const r = state.requests.find(x => x.id === id);
  if (!r) return;
  openAppModal(`พิจารณาคำขอของ ${r.teacherName} (${r.semester})`, `
    <form onsubmit="submitReview(event, '${escapeHtml(r.id)}')">
      <div class="form-group">
        <label>ผลการพิจารณา</label>
        <select id="rv-status">
          <option value="approved" ${presetStatus==='approved'?'selected':''}>✅ อนุมัติ</option>
          <option value="rejected" ${presetStatus==='rejected'?'selected':''}>❌ ไม่อนุมัติ</option>
          <option value="pending" ${presetStatus==='pending'?'selected':''}>⏳ รออนุมัติ</option>
        </select>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>ชื่อหัวหน้าสาขาวิชา</label><input id="rv-head" value="${escapeHtml(r.deptHeadName || 'ผศ.ดร.สมหญิง รักเรียน')}"></div>
        <div class="form-group"><label>วันที่พิจารณา</label><input id="rv-date" type="date" value="${escapeHtml(r.deanDate || todayISO())}"></div>
      </div>
      <div class="form-group"><label>หมายเหตุการพิจารณา (แสดงในตารางและเอกสาร PDF)</label><textarea id="rv-note" placeholder="ระบุความเห็นเพิ่มเติม (ถ้ามี)">${escapeHtml(r.reviewNote || '')}</textarea></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="closeAppModal()">ยกเลิก</button>
        <button type="submit" class="btn btn-gold">💾 บันทึกผลการพิจารณา</button>
      </div>
    </form>
  `);
}

function submitReview(e, id) {
  e.preventDefault();
  const status = document.getElementById('rv-status').value;
  const deptHeadName = document.getElementById('rv-head').value.trim();
  const reviewDate = document.getElementById('rv-date').value;
  const reviewNote = document.getElementById('rv-note').value.trim();

  const req = state.requests.find(r => r.id === id);
  if (req) {
    req.status = status;
    req.deptHeadName = status === 'pending' ? '' : deptHeadName;
    req.deptHeadDate = status === 'pending' ? '' : reviewDate;
    req.deanDate = status === 'pending' ? '' : reviewDate;
    req.reviewNote = reviewNote;
  }
  saveState();
  closeAppModal();
  renderSidebar();
  renderMain();
  showToast(`อัปเดตสถานะเป็น "${getStatusLabel(status)}" เรียบร้อยแล้ว`);
}

function exportReportCSV() {
  const filtered = getFilteredReportRequests(
    adminReportFilter.semester,
    adminReportFilter.status,
    adminReportFilter.search
  );
  const semTag = adminReportFilter.semester === 'all' ? 'all' : adminReportFilter.semester.replace('/', '-');
  downloadCSV(
    `makeup-class-report-${semTag}.csv`,
    ['วันที่ยื่น', 'ภาคการศึกษา', 'ชื่ออาจารย์', 'สาขาวิชา', 'ระดับ', 'เหตุผล', 'รายวิชา (Sec./ห้อง)', 'รวมชั่วโมง', 'สถานะ', 'หมายเหตุ'],
    filtered.map(r => [
      formatShortThaiDate(r.docDate),
      r.semester,
      r.teacherName,
      r.department || '',
      r.level,
      getReasonLabel(r.reasonType),
      (r.rows || []).map(row => `${row.course} (${row.sec}/${row.room})`).join('; '),
      getRequestTotalHours(r),
      getStatusLabel(r.status),
      r.reviewNote || ''
    ])
  );
  showToast(`ส่งออกรายงาน CSV จำนวน ${filtered.length} รายการเรียบร้อยแล้ว`);
}

// =====================================================================
//                       SYSTEM 2: TEACHER VIEWS
// =====================================================================

function getMyRequests() {
  const myEmail = (currentUser?.email || '').toLowerCase();
  const myName = getDisplayFullname(currentUser);
  return state.requests.filter(r =>
    (r.ownerEmail && r.ownerEmail.toLowerCase() === myEmail) ||
    (!r.ownerEmail && r.teacherName === myName)
  );
}

function renderTeacherDashboard(el) {
  const myReqs = getMyRequests();
  const sems = getAllSemesters(state);
  const q = teacherFormFilter.search.trim().toLowerCase();
  const filtered = myReqs.filter(r => {
    const matchSem = teacherFormFilter.semester === 'all' || r.semester === teacherFormFilter.semester;
    const matchStatus = teacherFormFilter.status === 'all' || r.status === teacherFormFilter.status;
    const matchQ = !q ||
      (r.dutySubject || '').toLowerCase().includes(q) ||
      (r.urgentReason || '').toLowerCase().includes(q) ||
      (r.rows || []).some(row => (row.course || '').toLowerCase().includes(q) || (row.sec || '').toLowerCase().includes(q));
    return matchSem && matchStatus && matchQ;
  }).sort((a, b) => (b.docDate || '').localeCompare(a.docDate || ''));

  const pending = myReqs.filter(r => r.status === 'pending').length;
  const approved = myReqs.filter(r => r.status === 'approved').length;
  const rejected = myReqs.filter(r => r.status === 'rejected').length;
  const totalHrs = myReqs.reduce((s, r) => s + getRequestTotalHours(r), 0);

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card navy"><div class="label">คำขอของฉันทั้งหมด</div><div class="value">${myReqs.length}</div></div>
      <div class="stat-card warning"><div class="label">รออนุมัติ</div><div class="value" style="color:#B45309">${pending}</div></div>
      <div class="stat-card success"><div class="label">อนุมัติแล้ว</div><div class="value" style="color:#15803D">${approved}</div></div>
      <div class="stat-card danger"><div class="label">ไม่อนุมัติ</div><div class="value" style="color:#B91C1C">${rejected}</div></div>
      <div class="stat-card"><div class="label">รวมชั่วโมงสอนชดเชย</div><div class="value">${totalHrs}</div></div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>📋 รายการแบบฟอร์มขอแลกชั่วโมงสอน / จัดสอนแทน / สอนชดเชย</h2>
        <div class="header-actions">
          <button type="button" class="btn btn-gold" onclick="startNewTeacherForm()">+ สร้างแบบฟอร์มใหม่</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="switchTab('teacher-schedule')">📅 ดูตารางสอนของฉัน</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="fg">
          <label>ค้นหารายวิชา / Sec. / เหตุผล</label>
          <input type="text" value="${escapeHtml(teacherFormFilter.search)}" placeholder="พิมพ์คำค้นหา..." oninput="teacherFormFilter.search=this.value;renderMain()">
        </div>
        <div class="fg fg-sm">
          <label>ภาคการศึกษา</label>
          <select onchange="teacherFormFilter.semester=this.value;renderMain()">
            <option value="all" ${teacherFormFilter.semester==='all'?'selected':''}>ทุกภาคการศึกษา</option>
            ${sems.map(s => `<option value="${escapeHtml(s)}" ${teacherFormFilter.semester===s?'selected':''}>${escapeHtml(s)}</option>`).join('')}
          </select>
        </div>
        <div class="fg fg-sm">
          <label>สถานะ</label>
          <select onchange="teacherFormFilter.status=this.value;renderMain()">
            <option value="all" ${teacherFormFilter.status==='all'?'selected':''}>ทุกสถานะ</option>
            <option value="pending" ${teacherFormFilter.status==='pending'?'selected':''}>รออนุมัติ</option>
            <option value="approved" ${teacherFormFilter.status==='approved'?'selected':''}>อนุมัติแล้ว</option>
            <option value="rejected" ${teacherFormFilter.status==='rejected'?'selected':''}>ไม่อนุมัติ</option>
          </select>
        </div>
        <button type="button" class="btn btn-outline btn-sm" onclick="teacherFormFilter={search:'',semester:'all',status:'all'};renderMain()">ล้างตัวกรอง</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>วันที่ยื่น</th>
              <th class="center">ภาคการศึกษา</th>
              <th>เหตุผล / ระดับ</th>
              <th>รายวิชาที่ขอสอนชดเชย</th>
              <th class="center">ชม.</th>
              <th class="center">สถานะ</th>
              <th>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="7" class="empty-cell">ยังไม่มีแบบฟอร์มขอสอนชดเชย กดปุ่ม "+ สร้างแบบฟอร์มใหม่" หรือเลือกจากตารางสอนได้ครับ</td></tr>` :
              filtered.map(r => `
                <tr>
                  <td>${escapeHtml(formatShortThaiDate(r.docDate))}</td>
                  <td class="center"><span class="badge badge-navy">${escapeHtml(r.semester)}</span></td>
                  <td>
                    <div><b>${escapeHtml(getReasonLabel(r.reasonType))}</b></div>
                    <div style="font-size:0.76rem;color:var(--text-muted)">${escapeHtml(r.level)}</div>
                  </td>
                  <td>
                    ${(r.rows || []).map(row => `• ${escapeHtml(row.course)} <span style="color:var(--text-muted)">(${escapeHtml(row.sec)}, ${escapeHtml(row.room)} → ${escapeHtml(formatShortThaiDate(row.newDate))})</span>`).join('<br>')}
                  </td>
                  <td class="center"><b>${getRequestTotalHours(r)}</b></td>
                  <td class="center">
                    <span class="badge badge-${escapeHtml(r.status)}">${getStatusLabel(r.status)}</span>
                    ${r.reviewNote ? `<div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;max-width:160px">${escapeHtml(r.reviewNote)}</div>` : ''}
                  </td>
                  <td>
                    <div class="btn-group">
                      <button type="button" class="btn btn-primary btn-sm" onclick="previewPDF('${escapeHtml(r.id)}')">📥 PDF</button>
                      ${r.status !== 'approved'
                        ? `<button type="button" class="btn btn-warning btn-sm" onclick="editRequest('${escapeHtml(r.id)}')">✏️ แก้ไข</button>`
                        : `<button type="button" class="btn btn-outline btn-sm" onclick="duplicateRequest('${escapeHtml(r.id)}')">📑 ทำสำเนา</button>`}
                      <button type="button" class="btn btn-danger btn-sm" onclick="deleteRequest('${escapeHtml(r.id)}')">🗑️ ลบ</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ---------- TEACHER: CREATE / EDIT MULTI-ROW FORM ----------
function createBlankRow(prefill = {}) {
  return {
    sec: prefill.sec || (state.sections[0]?.sec_code || ''),
    room: prefill.room || (state.rooms[0]?.room_code || ''),
    time: prefill.time || '08:30-11:30',
    hours: String(prefill.hours || '3'),
    course: prefill.course || (state.courses[0]?.name || ''),
    subName: prefill.subName || '',
    newDate: prefill.newDate || '',
    newTime: prefill.newTime || '13:00-16:00',
    newHours: String(prefill.newHours || prefill.hours || '3'),
    newRoom: prefill.newRoom || prefill.room || (state.rooms[0]?.room_code || '')
  };
}

function initBlankTeacherForm() {
  editingRequestId = null;
  formPrefillNotice = '';
  formDraftRows = [createBlankRow()];
}

function startNewTeacherForm() {
  initBlankTeacherForm();
  currentTab = 'teacher-form';
  renderSidebar();
  renderMain();
}

function editRequest(id) {
  const r = state.requests.find(x => x.id === id);
  if (!r) return;
  editingRequestId = r.id;
  formPrefillNotice = r.status === 'rejected'
    ? 'กำลังแก้ไขแบบฟอร์มที่ไม่อนุมัติ — เมื่อบันทึกแล้วสถานะจะกลับเป็น "รออนุมัติ" ให้อัตโนมัติ'
    : `กำลังแก้ไขแบบฟอร์มวันที่ ${formatShortThaiDate(r.docDate)} (${r.semester})`;
  formDraftRows = (r.rows && r.rows.length) ? JSON.parse(JSON.stringify(r.rows)) : [createBlankRow()];
  currentTab = 'teacher-form';
  renderSidebar();
  renderMain();
}

function duplicateRequest(id) {
  const r = state.requests.find(x => x.id === id);
  if (!r) return;
  editingRequestId = null;
  formPrefillNotice = `คัดลอกข้อมูลรายวิชาจากแบบฟอร์มเดิม (${r.semester}) — ปรับวันที่หรือรายละเอียดก่อนบันทึก`;
  formDraftRows = (r.rows && r.rows.length)
    ? JSON.parse(JSON.stringify(r.rows)).map(row => ({ ...row, newDate: '' }))
    : [createBlankRow()];
  currentTab = 'teacher-form';
  renderSidebar();
  renderMain();
}

function createMakeupFromSchedule(scheduleId) {
  const slot = state.schedules.find(s => s.id === scheduleId);
  if (!slot) return;
  editingRequestId = null;
  formPrefillNotice = `ดึงข้อมูลจากตารางสอน: ${slot.courseCode} ${slot.courseName} (วัน${slot.day} ${slot.time}, Sec. ${slot.sec})`;
  formDraftRows = [createBlankRow({
    sec: slot.sec,
    room: slot.room,
    time: slot.time || `${slot.startTime}-${slot.endTime}`,
    hours: slot.hours || calcHoursFromTimes(slot.startTime, slot.endTime) || 3,
    course: slot.courseName,
    newRoom: slot.room,
    newTime: slot.time || `${slot.startTime}-${slot.endTime}`
  })];
  currentTab = 'teacher-form';
  window.__prefillSemester = slot.semester;
  renderSidebar();
  renderMain();
}

function syncDraftRowsFromDOM() {
  const cards = document.querySelectorAll('.row-editor-card');
  if (!cards.length) return;
  formDraftRows = Array.from(cards).map((_, i) => ({
    sec: document.getElementById(`row-sec-${i}`)?.value || '',
    room: document.getElementById(`row-room-${i}`)?.value || '',
    time: document.getElementById(`row-time-${i}`)?.value || '',
    hours: document.getElementById(`row-hours-${i}`)?.value || '3',
    course: document.getElementById(`row-course-${i}`)?.value || '',
    subName: document.getElementById(`row-subname-${i}`)?.value || '',
    newDate: document.getElementById(`row-newdate-${i}`)?.value || '',
    newTime: document.getElementById(`row-newtime-${i}`)?.value || '',
    newHours: document.getElementById(`row-newhours-${i}`)?.value || '3',
    newRoom: document.getElementById(`row-newroom-${i}`)?.value || ''
  }));
}

function addFormRow() {
  syncDraftRowsFromDOM();
  formDraftRows.push(createBlankRow());
  renderFormRowsContainer();
}

function removeFormRow(idx) {
  syncDraftRowsFromDOM();
  if (formDraftRows.length <= 1) {
    alert('ต้องมีรายละเอียดรายวิชาอย่างน้อย 1 แถว');
    return;
  }
  formDraftRows.splice(idx, 1);
  renderFormRowsContainer();
}

function openPickScheduleModal() {
  const myEmail = (currentUser.email || '').toLowerCase();
  const mySlots = state.schedules.filter(s => (s.teacherEmail || '').toLowerCase() === myEmail);
  openAppModal('เลือกคาบสอนจากตารางสอนของฉัน', mySlots.length === 0
    ? `<p class="empty-cell">ยังไม่มีข้อมูลตารางสอนในบัญชีของคุณ สามารถเพิ่มได้ที่เมนู "ตารางสอนประจำสัปดาห์"</p>`
    : `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>ภาค</th><th>วัน</th><th>เวลา</th><th>รายวิชา</th><th>Sec.</th><th></th></tr></thead>
        <tbody>
          ${mySlots.map(s => `
            <tr>
              <td>${escapeHtml(s.semester)}</td>
              <td>${escapeHtml(s.day)}</td>
              <td>${escapeHtml(s.time || `${s.startTime}-${s.endTime}`)}</td>
              <td>${escapeHtml(s.courseCode)} ${escapeHtml(s.courseName)}</td>
              <td>${escapeHtml(s.sec)}</td>
              <td><button type="button" class="btn btn-gold btn-sm" onclick="appendRowFromSchedule('${escapeHtml(s.id)}')">เลือก</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>`
  );
}

function appendRowFromSchedule(schId) {
  const slot = state.schedules.find(s => s.id === schId);
  if (!slot) return;
  syncDraftRowsFromDOM();
  formDraftRows.push(createBlankRow({
    sec: slot.sec,
    room: slot.room,
    time: slot.time || `${slot.startTime}-${slot.endTime}`,
    hours: slot.hours || calcHoursFromTimes(slot.startTime, slot.endTime) || 3,
    course: slot.courseName,
    newRoom: slot.room,
    newTime: slot.time || `${slot.startTime}-${slot.endTime}`
  }));
  closeAppModal();
  renderFormRowsContainer();
  showToast(`เพิ่มรายวิชา ${slot.courseCode} ลงในแบบฟอร์มแล้ว`);
}

// ---------- MASTER DATA DROPDOWN & SUPABASE SYNC ----------
function buildSecOptionsHTML(selectedVal = '', placeholder = '-- เลือก Sec. --') {
  const sections = Array.isArray(state.sections) ? state.sections : [];
  const val = String(selectedVal || '').trim();
  const hasVal = val && sections.some(s => String(s.sec_code || '').trim().toUpperCase() === val.toUpperCase());
  const sorted = [...sections].sort((a, b) =>
    String(a.sec_code || '').localeCompare(String(b.sec_code || ''), 'th')
  );

  return [
    `<option value="">${escapeHtml(placeholder)}</option>`,
    ...sorted.map(s => {
      const code = String(s.sec_code || '').trim();
      const extra = s.major ? ` — ${s.major}` : (s.level ? ` — ${s.level}` : '');
      const selected = val && code.toUpperCase() === val.toUpperCase();
      return `<option value="${escapeHtml(code)}" ${selected ? 'selected' : ''}>${escapeHtml(code + extra)}</option>`;
    }),
    !hasVal && val
      ? `<option value="${escapeHtml(val)}" selected>${escapeHtml(val)} (ค่าเดิม)</option>`
      : ''
  ].join('');
}

function buildRoomOptionsHTML(selectedVal = '', placeholder = '-- เลือกรหัสห้อง --') {
  const rooms = Array.isArray(state.rooms) ? state.rooms : [];
  const val = String(selectedVal || '').trim();
  const hasVal = val && rooms.some(r => String(r.room_code || '').trim().toUpperCase() === val.toUpperCase());
  const sorted = [...rooms].sort((a, b) =>
    String(a.room_code || '').localeCompare(String(b.room_code || ''), 'th')
  );

  return [
    `<option value="">${escapeHtml(placeholder)}</option>`,
    ...sorted.map(r => {
      const code = String(r.room_code || '').trim();
      const extra = r.building ? ` (${r.building})` : '';
      const selected = val && code.toUpperCase() === val.toUpperCase();
      return `<option value="${escapeHtml(code)}" ${selected ? 'selected' : ''}>${escapeHtml(code + extra)}</option>`;
    }),
    !hasVal && val
      ? `<option value="${escapeHtml(val)}" selected>${escapeHtml(val)} (ค่าเดิม)</option>`
      : ''
  ].join('');
}

async function getSupabaseCredentials() {
  let url = (localStorage.getItem('sb_url') || '').trim();
  let key = (localStorage.getItem('sb_key') || '').trim();
  if (!url || !key) {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const cfg = await res.json();
        url = url || (cfg.supabaseUrl || '').trim();
        key = key || (cfg.supabaseAnonKey || '').trim();
      }
    } catch (_) {
      // กรณีออฟไลน์จะใช้ข้อมูลใน localStorage ต่อ
    }
  }
  return { url: url.replace(/\/+$/, ''), key };
}

let isSyncingMaster = false;
async function syncMasterRoomsAndSectionsFromSupabase(silent = true) {
  if (isSyncingMaster) return false;
  const { url, key } = await getSupabaseCredentials();
  if (!url || !key) {
    if (!silent) alert('ยังไม่ได้ตั้งค่า SUPABASE_URL และ SUPABASE_ANON_KEY');
    return false;
  }

  isSyncingMaster = true;
  try {
    const headers = { apikey: key, Authorization: `Bearer ${key}` };
    const [roomsRes, secsRes] = await Promise.all([
      fetch(`${url}/rest/v1/rooms?select=id,room_code,building,capacity,room_type&order=room_code.asc`, { headers }),
      fetch(`${url}/rest/v1/sections?select=id,sec_code,level,major,student_count&order=sec_code.asc`, { headers })
    ]);

    if (!roomsRes.ok || !secsRes.ok) {
      throw new Error(`HTTP ${roomsRes.status} / ${secsRes.status}`);
    }

    const [rooms, sections] = await Promise.all([roomsRes.json(), secsRes.json()]);
    const prevRooms = JSON.stringify(state.rooms || []);
    const prevSecs = JSON.stringify(state.sections || []);
    if (Array.isArray(rooms)) state.rooms = rooms;
    if (Array.isArray(sections)) state.sections = sections;
    const changed = prevRooms !== JSON.stringify(state.rooms || []) || prevSecs !== JSON.stringify(state.sections || []);

    if (changed) {
      saveState();

      // รีเฟรชเฉพาะ dropdown ในแบบฟอร์มโดยเก็บค่าที่กำลังกรอกไว้
      const rowsContainer = document.getElementById('form-rows-container');
      if (rowsContainer) {
        syncDraftRowsFromDOM();
        formDraftRows.forEach((row, i) => {
          const secEl = document.getElementById(`row-sec-${i}`);
          const rmEl = document.getElementById(`row-room-${i}`);
          const nrmEl = document.getElementById(`row-newroom-${i}`);
          if (secEl) secEl.innerHTML = buildSecOptionsHTML(row.sec, '-- เลือก Sec. --');
          if (rmEl) rmEl.innerHTML = buildRoomOptionsHTML(row.room, '-- เลือกห้องเรียนเดิม --');
          if (nrmEl) nrmEl.innerHTML = buildRoomOptionsHTML(row.newRoom, '-- เลือกห้องเรียนใหม่ --');
        });
      }

      // รีเฟรช dropdown ใน modal ตารางสอน (ถ้าเปิดอยู่)
      const mschSecEl = document.getElementById('msch-sec');
      const mschRoomEl = document.getElementById('msch-room');
      if (mschSecEl) mschSecEl.innerHTML = buildSecOptionsHTML(mschSecEl.value, '-- เลือก Sec. --');
      if (mschRoomEl) mschRoomEl.innerHTML = buildRoomOptionsHTML(mschRoomEl.value, '-- เลือกรหัสห้อง --');
    }

    if (!silent) {
      showToast(`ซิงค์สำเร็จ: ห้องเรียน ${state.rooms.length} รายการ, Sec. ${state.sections.length} รายการ`);
    }
    return true;
  } catch (err) {
    console.warn('Supabase sync failed:', err);
    if (!silent) alert('ดึงข้อมูลจาก Supabase ไม่สำเร็จ กรุณาตรวจสอบ URL, Anon Key และ RLS Policy');
    return false;
  } finally {
    isSyncingMaster = false;
  }
}

async function saveSupabaseConfig() {
  const url = document.getElementById('sb-url').value.trim();
  const key = document.getElementById('sb-key').value.trim();
  localStorage.setItem('sb_url', url);
  localStorage.setItem('sb_key', key);
  if (url && key) {
    await syncMasterRoomsAndSectionsFromSupabase(false);
  } else {
    showToast('บันทึกการตั้งค่า Supabase แล้ว');
  }
}

function renderFormRowsContainer() {
  const container = document.getElementById('form-rows-container');
  if (!container) return;

  const courseOptions = state.courses
    .map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.code)} - ${escapeHtml(c.name)}</option>`)
    .join('');

  container.innerHTML = `
    <datalist id="dl-courses">${courseOptions}</datalist>
    ${formDraftRows.map((row, i) => `
      <div class="row-editor-card">
        <div class="row-editor-head">
          <span class="row-editor-title">รายวิชาที่ ${i + 1}</span>
          ${formDraftRows.length > 1 ? `<button type="button" class="btn btn-danger btn-sm" onclick="removeFormRow(${i})">ลบแถวนี้</button>` : ''}
        </div>
        <div class="row-grid-5">
          <div class="form-group" style="min-width:0"><label>ชื่อวิชา <span class="req-star">*</span></label><input list="dl-courses" id="row-course-${i}" required value="${escapeHtml(row.course)}" placeholder="เลือกหรือพิมพ์ชื่อวิชา"></div>
          <div class="form-group" style="min-width:0">
            <label>Sec. <span class="req-star">*</span></label>
            <select id="row-sec-${i}" required>
              ${buildSecOptionsHTML(row.sec, '-- เลือก Sec. --')}
            </select>
          </div>
          <div class="form-group" style="min-width:0">
            <label>ห้องเรียนเดิม <span class="req-star">*</span></label>
            <select id="row-room-${i}" required>
              ${buildRoomOptionsHTML(row.room, '-- เลือกห้องเรียนเดิม --')}
            </select>
          </div>
          <div class="form-group" style="min-width:0"><label>เวลาสอนเดิม</label><input id="row-time-${i}" value="${escapeHtml(row.time)}" placeholder="08:30-11:30"></div>
          <div class="form-group" style="min-width:0"><label>ชม. เดิม</label><input type="number" step="0.5" min="0.5" id="row-hours-${i}" value="${escapeHtml(row.hours)}"></div>
        </div>
        <div class="row-grid-5">
          <div class="form-group" style="min-width:0"><label>ชื่อผู้สอนแทน/ชดเชย</label><input id="row-subname-${i}" value="${escapeHtml(row.subName)}" placeholder="เว้นว่างได้หากสอนชดเชยเอง"></div>
          <div class="form-group" style="min-width:0"><label>วันที่จะสอนชดเชย</label><input type="date" id="row-newdate-${i}" value="${escapeHtml(/^\d{4}-\d{2}-\d{2}$/.test(row.newDate) ? row.newDate : '')}"></div>
          <div class="form-group" style="min-width:0"><label>เวลาสอนใหม่</label><input id="row-newtime-${i}" value="${escapeHtml(row.newTime)}" placeholder="13:00-16:00"></div>
          <div class="form-group" style="min-width:0"><label>ชม. ใหม่</label><input type="number" step="0.5" min="0.5" id="row-newhours-${i}" value="${escapeHtml(row.newHours || row.hours)}"></div>
          <div class="form-group" style="min-width:0">
            <label>ห้องเรียนใหม่</label>
            <select id="row-newroom-${i}">
              ${buildRoomOptionsHTML(row.newRoom, '-- เลือกห้องเรียนใหม่ --')}
            </select>
          </div>
        </div>
      </div>
    `).join('')}
  `;
}

function renderTeacherForm(el) {
  const editing = editingRequestId ? state.requests.find(x => x.id === editingRequestId) : null;
  const sems = getAllSemesters(state);
  const selectedSem = editing?.semester || window.__prefillSemester || '1/2569';
  window.__prefillSemester = null;
  const reason = editing?.reasonType || 'official_duty';
  const defaultName = editing?.teacherName || getDisplayFullname(currentUser);

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>${editing ? '✏️ แก้ไขแบบฟอร์มขอแลกชั่วโมงสอน / จัดสอนแทน / สอนชดเชย' : '📝 สร้างแบบฟอร์มขอแลกชั่วโมงสอน / จัดสอนแทน / สอนชดเชย'}</h2>
        <button type="button" class="btn btn-outline btn-sm" onclick="editingRequestId=null;switchTab('dashboard')">← กลับหน้ารายการ</button>
      </div>

      ${formPrefillNotice ? `<div class="sub-banner"><span>ℹ️ ${escapeHtml(formPrefillNotice)}</span></div>` : ''}

      <form onsubmit="submitRequest(event, false)">
        <div class="form-grid">
          <div class="form-group"><label>วันที่ยื่นเอกสาร <span class="req-star">*</span></label><input type="date" id="f-date" required value="${escapeHtml(editing?.docDate || todayISO())}"></div>
          <div class="form-group"><label>ภาคการศึกษา <span class="req-star">*</span></label>
            <select id="f-semester">${sems.map(s => `<option value="${escapeHtml(s)}" ${selectedSem===s?'selected':''}>${escapeHtml(s)}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>ชื่อ-นามสกุลผู้ขอ <span class="req-star">*</span></label><input type="text" id="f-teacher" required value="${escapeHtml(defaultName)}"></div>
          <div class="form-group"><label>ระดับการศึกษา <span class="req-star">*</span></label>
            <select id="f-level">
              ${EDU_LEVELS.map(lv => `<option value="${escapeHtml(lv)}" ${(editing?.level || 'ปริญญาตรี ภาคปกติ')===lv?'selected':''}>${escapeHtml(lv)}</option>`).join('')}
            </select>
          </div>
        </div>

        <label style="display:block;font-size:0.84rem;font-weight:700;color:var(--navy-dark);margin-bottom:0.4rem">เหตุผลในการขออนุญาต <span class="req-star">*</span></label>
        <div class="reason-options">
          <label class="reason-card ${reason==='official_duty'?'selected':''}">
            <input type="radio" name="reason_type" value="official_duty" ${reason==='official_duty'?'checked':''} onchange="onReasonChange(this.value)">
            <div><div class="rc-title">ไปราชการ</div><div class="rc-desc">แลกชั่วโมงสอน/สอนชดเชย เนื่องจากไปราชการ</div></div>
          </label>
          <label class="reason-card ${reason==='substitute'?'selected':''}">
            <input type="radio" name="reason_type" value="substitute" ${reason==='substitute'?'checked':''} onchange="onReasonChange(this.value)">
            <div><div class="rc-title">จัดสอนแทน</div><div class="rc-desc">จัดสอนแทนเนื่องจากอาจารย์ลาหยุดราชการ</div></div>
          </label>
          <label class="reason-card ${reason==='urgent'?'selected':''}">
            <input type="radio" name="reason_type" value="urgent" ${reason==='urgent'?'checked':''} onchange="onReasonChange(this.value)">
            <div><div class="rc-title">เหตุจำเป็นอื่น</div><div class="rc-desc">ไม่สามารถแลกชั่วโมงสอนได้ตามตารางสอน</div></div>
          </label>
        </div>

        <div id="reason-extra-box"></div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin:1.1rem 0 0.65rem;flex-wrap:wrap;gap:0.5rem">
          <h3 style="margin:0;color:var(--navy-main);font-size:1.02rem">รายละเอียดรายวิชาที่ขอแลก / สอนแทน / ชดเชย</h3>
          <div class="btn-group">
            <button type="button" class="btn btn-outline btn-sm" onclick="openPickScheduleModal()">📅 ดึงจากตารางสอนของฉัน</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="addFormRow()">+ เพิ่มแถวรายวิชา</button>
          </div>
        </div>

        <div id="form-rows-container"></div>

        <div class="btn-group" style="margin-top:1rem">
          <button type="submit" class="btn btn-gold">💾 ${editing ? 'บันทึกการแก้ไขแบบฟอร์ม' : 'บันทึกแบบฟอร์ม'}</button>
          <button type="button" class="btn btn-primary" onclick="submitRequest(event, true)">📥 บันทึกและเปิดดู PDF</button>
          <button type="button" class="btn btn-outline" onclick="editingRequestId=null;switchTab('dashboard')">ยกเลิก</button>
        </div>
      </form>
    </div>
  `;

  window.__editingSnapshot = editing || {};
  renderReasonExtraBox(reason);
  renderFormRowsContainer();
  syncMasterRoomsAndSectionsFromSupabase(true);
}

function onReasonChange(val) {
  document.querySelectorAll('.reason-card').forEach(card => {
    const radio = card.querySelector('input[type="radio"]');
    card.classList.toggle('selected', radio && radio.value === val);
  });
  renderReasonExtraBox(val);
}

function renderReasonExtraBox(type) {
  const box = document.getElementById('reason-extra-box');
  if (!box) return;
  const s = window.__editingSnapshot || {};
  if (type === 'official_duty') {
    box.innerHTML = `
      <div class="form-grid">
        <div class="form-group"><label>เรื่อง (ไปราชการ)</label><input type="text" id="f-duty-subject" value="${escapeHtml(s.dutySubject || '')}" placeholder="ระบุชื่อโครงการ/เรื่อง"></div>
        <div class="form-group"><label>สถานที่</label><input type="text" id="f-duty-loc" value="${escapeHtml(s.dutyLocation || '')}" placeholder="ระบุสถานที่"></div>
        <div class="form-group"><label>จำนวนวัน</label><input type="number" min="1" id="f-duty-days" value="${escapeHtml(s.dutyDays || '1')}"></div>
      </div>`;
  } else if (type === 'substitute') {
    box.innerHTML = `
      <div class="form-grid">
        <div class="form-group"><label>จัดสอนแทนเนื่องจาก (ชื่ออาจารย์ที่ลา)</label><input type="text" id="f-sub-for" value="${escapeHtml(s.substituteFor || '')}" placeholder="ระบุชื่อ-นามสกุลอาจารย์ผู้ลา"></div>
        <div class="form-group"><label>ลาหยุดราชการจำนวน (วัน)</label><input type="number" min="1" id="f-leave-days" value="${escapeHtml(s.leaveDays || '1')}"></div>
      </div>`;
  } else {
    box.innerHTML = `
      <div class="form-group"><label>ระบุเหตุจำเป็น</label><input type="text" id="f-urgent-reason" value="${escapeHtml(s.urgentReason || '')}" placeholder="เช่น ติดภารกิจกรรมการสอบ หรือตรงวันหยุดนักขัตฤกษ์"></div>`;
  }
}

function submitRequest(e, openPdfAfter = false) {
  if (e && e.preventDefault) e.preventDefault();
  const form = document.querySelector('#main-content form');
  if (form && !form.reportValidity()) return;

  syncDraftRowsFromDOM();
  if (!formDraftRows.length) {
    alert('กรุณาเพิ่มรายวิชาอย่างน้อย 1 แถว');
    return;
  }

  const reasonRadio = document.querySelector('input[name="reason_type"]:checked');
  const reasonType = reasonRadio ? reasonRadio.value : 'official_duty';

  const payload = {
    docDate: document.getElementById('f-date').value,
    semester: document.getElementById('f-semester').value,
    teacherName: document.getElementById('f-teacher').value.trim(),
    department: currentUser.department || '',
    ownerEmail: currentUser.email,
    level: document.getElementById('f-level').value,
    reasonType,
    substituteFor: document.getElementById('f-sub-for')?.value.trim() || '',
    leaveDays: document.getElementById('f-leave-days')?.value || '',
    dutySubject: document.getElementById('f-duty-subject')?.value.trim() || '',
    dutyLocation: document.getElementById('f-duty-loc')?.value.trim() || '',
    dutyDays: document.getElementById('f-duty-days')?.value || '',
    urgentReason: document.getElementById('f-urgent-reason')?.value.trim() || '',
    rows: JSON.parse(JSON.stringify(formDraftRows))
  };

  let targetId = '';
  if (editingRequestId) {
    const existing = state.requests.find(x => x.id === editingRequestId);
    if (existing) {
      Object.assign(existing, payload);
      if (existing.status === 'rejected') {
        existing.status = 'pending';
        existing.reviewNote = '';
      }
      targetId = existing.id;
    }
    showToast('บันทึกการแก้ไขแบบฟอร์มเรียบร้อยแล้ว');
  } else {
    targetId = 'req' + Date.now();
    state.requests.unshift({
      id: targetId,
      ...payload,
      status: 'pending',
      deptHeadName: '',
      deptHeadDate: '',
      deanName: 'นางสาวอโณทัย ทิพเนตร',
      deanDate: '',
      reviewNote: ''
    });
    showToast('สร้างแบบฟอร์มขอสอนชดเชยเรียบร้อยแล้ว');
  }

  editingRequestId = null;
  formPrefillNotice = '';
  formDraftRows = [];
  saveState();
  currentTab = 'dashboard';
  renderSidebar();
  renderMain();

  if (openPdfAfter && targetId) {
    previewPDF(targetId);
  }
}

function deleteRequest(id) {
  const r = state.requests.find(x => x.id === id);
  if (!r) return;
  const warn = r.status === 'approved' ? '\n(คำขอนี้ได้รับการอนุมัติแล้ว โปรดตรวจสอบก่อนลบ)' : '';
  if (!confirm(`ยืนยันการลบแบบฟอร์มวันที่ ${formatShortThaiDate(r.docDate)} (${r.semester}) ของ ${r.teacherName}?${warn}`)) return;
  state.requests = state.requests.filter(x => x.id !== id);
  saveState();
  renderSidebar();
  renderMain();
  showToast('ลบแบบฟอร์มเรียบร้อยแล้ว');
}

// ---------- TEACHER & ADMIN: WEEKLY SCHEDULE ----------
function renderTeacherSchedule(el) {
  const sems = getAllSemesters(state);
  const myEmail = (currentUser.email || '').toLowerCase();
  const myName = getDisplayFullname(currentUser);
  const slots = state.schedules.filter(s =>
    (s.teacherEmail || '').toLowerCase() === myEmail &&
    s.semester === teacherScheduleFilter.semester
  );
  const totalHours = slots.reduce((sum, s) => sum + (parseFloat(s.hours) || calcHoursFromTimes(s.startTime, s.endTime)), 0);
  const uniqueCourses = new Set(slots.map(s => s.courseCode)).size;

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card navy"><div class="label">ภาคการศึกษาที่เลือก</div><div class="value">${escapeHtml(teacherScheduleFilter.semester)}</div></div>
      <div class="stat-card"><div class="label">จำนวนคาบสอน / สัปดาห์</div><div class="value">${slots.length}</div></div>
      <div class="stat-card success"><div class="label">ชั่วโมงสอนรวม / สัปดาห์</div><div class="value">${totalHours} ชม.</div></div>
      <div class="stat-card"><div class="label">จำนวนรายวิชาที่สอน</div><div class="value">${uniqueCourses}</div></div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2>📅 ตารางสอนประจำสัปดาห์ของฉัน</h2>
        <div class="header-actions">
          <div class="view-toggle">
            <button type="button" class="${teacherScheduleFilter.view==='grid'?'active':''}" onclick="teacherScheduleFilter.view='grid';renderMain()">ตารางรายสัปดาห์</button>
            <button type="button" class="${teacherScheduleFilter.view==='list'?'active':''}" onclick="teacherScheduleFilter.view='list';renderMain()">รายการ</button>
          </div>
          <button type="button" class="btn btn-gold btn-sm" onclick="openScheduleModal(null, '${escapeHtml(currentUser.email)}', '${escapeHtml(teacherScheduleFilter.semester)}')">+ เพิ่มคาบสอน</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="previewWeeklySchedulePDF('${escapeHtml(myName)}','${escapeHtml(currentUser.email)}','${escapeHtml(teacherScheduleFilter.semester)}')">📥 PDF / พิมพ์</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="fg fg-sm">
          <label>ภาคการศึกษา</label>
          <select onchange="teacherScheduleFilter.semester=this.value;renderMain()">
            ${sems.map(s => `<option value="${escapeHtml(s)}" ${teacherScheduleFilter.semester===s?'selected':''}>ภาคการศึกษา ${escapeHtml(s)}</option>`).join('')}
          </select>
        </div>
        <div style="font-size:0.84rem;color:var(--text-muted);padding:0.45rem 0.25rem">
          💡 กดปุ่ม <b>"ขอชดเชย"</b> บนคาบสอนเพื่อสร้างแบบฟอร์มขอสอนชดเชยพร้อมกรอกข้อมูลอัตโนมัติ
        </div>
      </div>

      ${teacherScheduleFilter.view === 'grid'
        ? buildTimetableGridHTML(slots, true)
        : buildScheduleListHTML(slots, true)}
    </div>
  `;
}

function buildTimetableGridHTML(slots, allowRequestBtn) {
  const START_MIN = 8 * 60;  // 08:00
  const END_MIN = 20 * 60;   // 20:00 (12 hours = 12 cols)
  const SPAN = END_MIN - START_MIN;
  const hours = Array.from({ length: 12 }, (_, i) => i + 8);

  return `
    <div class="timetable-scroll">
      <div class="timetable-grid">
        <div class="tt-corner">วัน / เวลา</div>
        ${hours.map(h => `<div class="tt-hour-head">${String(h).padStart(2,'0')}:00</div>`).join('')}

        ${DAYS_OF_WEEK.map(day => {
          const isWk = day === 'เสาร์' || day === 'อาทิตย์';
          const daySlots = slots
            .filter(s => s.day === day)
            .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

          const blocks = daySlots.map((s, idx) => {
            const st = Math.max(START_MIN, Math.min(END_MIN - 30, timeToMinutes(s.startTime)));
            const en = Math.max(st + 30, Math.min(END_MIN, timeToMinutes(s.endTime)));
            const leftPct = ((st - START_MIN) / SPAN) * 100;
            const widthPct = ((en - st) / SPAN) * 100;
            const hasOverlap = daySlots.some((other, j) => j !== idx && timesOverlap(s.startTime, s.endTime, other.startTime, other.endTime));
            return `
              <div class="tt-slot ${hasOverlap ? 'overlap' : ''}" style="left:calc(${leftPct}% + 2px);width:calc(${widthPct}% - 4px)" title="${escapeHtml(`${s.courseCode} ${s.courseName} (${s.time}) Sec.${s.sec} ห้อง ${s.room}`)}">
                <div>
                  <div class="ts-code">${escapeHtml(s.courseCode)} · ${escapeHtml(s.time || `${s.startTime}-${s.endTime}`)}</div>
                  <div class="ts-name">${escapeHtml(s.courseName)}</div>
                  <div class="ts-meta">Sec.${escapeHtml(s.sec)} | ${escapeHtml(s.room)}${hasOverlap ? ' ⚠️ เวลาชน' : ''}</div>
                </div>
                <div class="tt-slot-actions">
                  ${allowRequestBtn ? `<button type="button" class="tt-mini-btn" onclick="createMakeupFromSchedule('${escapeHtml(s.id)}')">ขอชดเชย</button>` : ''}
                  <button type="button" class="tt-mini-btn edit" onclick="openScheduleModal('${escapeHtml(s.id)}')">แก้</button>
                  <button type="button" class="tt-mini-btn del" onclick="deleteSchedule('${escapeHtml(s.id)}')">ลบ</button>
                </div>
              </div>
            `;
          }).join('');

          return `
            <div class="tt-day-label ${isWk ? 'weekend' : ''}">${day}</div>
            <div class="tt-track ${isWk ? 'weekend' : ''}">${blocks}</div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function buildScheduleListHTML(slots, allowRequestBtn) {
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>วัน</th><th>เวลา</th><th class="center">ชม.</th><th>รายวิชา</th><th>กลุ่มเรียน (Sec.)</th><th>ห้องเรียน</th><th>จัดการ</th></tr></thead>
        <tbody>
          ${DAYS_OF_WEEK.map(d => {
            const items = slots.filter(s => s.day === d).sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
            if (!items.length) return `<tr><td><b>${d}</b></td><td colspan="6" style="color:#94A3B8">- ไม่มีตารางสอน -</td></tr>`;
            return items.map(s => `
              <tr>
                <td><b>${d}</b></td>
                <td>${escapeHtml(s.time || `${s.startTime}-${s.endTime}`)}</td>
                <td class="center">${escapeHtml(s.hours || calcHoursFromTimes(s.startTime, s.endTime))}</td>
                <td><b>${escapeHtml(s.courseCode)}</b> ${escapeHtml(s.courseName)}</td>
                <td>${escapeHtml(s.sec)}</td>
                <td>${escapeHtml(s.room)}</td>
                <td>
                  <div class="btn-group">
                    ${allowRequestBtn ? `<button type="button" class="btn btn-gold btn-sm" onclick="createMakeupFromSchedule('${escapeHtml(s.id)}')">ขอสอนชดเชย</button>` : ''}
                    <button type="button" class="btn btn-warning btn-sm" onclick="openScheduleModal('${escapeHtml(s.id)}')">แก้ไข</button>
                    <button type="button" class="btn btn-danger btn-sm" onclick="deleteSchedule('${escapeHtml(s.id)}')">ลบ</button>
                  </div>
                </td>
              </tr>
            `).join('');
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function openScheduleModal(id = null, defaultEmail = '', defaultSemester = '1/2569') {
  const s = id ? state.schedules.find(x => x.id === id) : null;
  const targetEmail = s?.teacherEmail || defaultEmail || currentUser.email;
  const targetSem = s?.semester || defaultSemester || '1/2569';
  const sems = getAllSemesters(state);

  openAppModal(s ? 'แก้ไขคาบสอน' : 'เพิ่มคาบสอนประจำสัปดาห์', `
    <form onsubmit="saveSchedule(event, '${id || ''}', '${escapeHtml(targetEmail)}')">
      <div class="form-grid">
        <div class="form-group"><label>ภาคการศึกษา <span class="req-star">*</span></label>
          <select id="msch-sem">${sems.map(sem => `<option value="${escapeHtml(sem)}" ${targetSem===sem?'selected':''}>${escapeHtml(sem)}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>วัน <span class="req-star">*</span></label>
          <select id="msch-day">${DAYS_OF_WEEK.map(d => `<option value="${d}" ${(s?.day||'จันทร์')===d?'selected':''}>${d}</option>`).join('')}</select>
        </div>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>เวลาเริ่ม <span class="req-star">*</span></label><input type="time" id="msch-start" required value="${escapeHtml(s?.startTime || '08:30')}" min="08:00" max="19:30"></div>
        <div class="form-group"><label>เวลาสิ้นสุด <span class="req-star">*</span></label><input type="time" id="msch-end" required value="${escapeHtml(s?.endTime || '11:30')}" min="08:30" max="20:00"></div>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>รหัสวิชา <span class="req-star">*</span></label>
          <input list="sch-course-codes" id="msch-code" required value="${escapeHtml(s?.courseCode || '')}" placeholder="เช่น BIS201" onchange="autofillCourseName(this.value)">
          <datalist id="sch-course-codes">${state.courses.map(c => `<option value="${escapeHtml(c.code)}">${escapeHtml(c.name)}</option>`).join('')}</datalist>
        </div>
        <div class="form-group"><label>ชื่อรายวิชา <span class="req-star">*</span></label><input id="msch-name" required value="${escapeHtml(s?.courseName || '')}" placeholder="ระบุชื่อรายวิชา"></div>
      </div>
      <div class="form-grid">
        <div class="form-group" style="min-width:0"><label>กลุ่มเรียน (Sec.) <span class="req-star">*</span></label>
          <select id="msch-sec" required>${buildSecOptionsHTML(s?.sec || '', '-- เลือก Sec. --')}</select>
        </div>
        <div class="form-group" style="min-width:0"><label>ห้องเรียน <span class="req-star">*</span></label>
          <select id="msch-room" required>${buildRoomOptionsHTML(s?.room || '', '-- เลือกรหัสห้อง --')}</select>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="closeAppModal()">ยกเลิก</button>
        <button type="submit" class="btn btn-gold">💾 บันทึกคาบสอน</button>
      </div>
    </form>
  `);
  syncMasterRoomsAndSectionsFromSupabase(true);
}

function autofillCourseName(code) {
  const c = state.courses.find(x => x.code.toUpperCase() === code.trim().toUpperCase());
  const nameInput = document.getElementById('msch-name');
  if (c && nameInput && !nameInput.value.trim()) nameInput.value = c.name;
}

function saveSchedule(e, id, teacherEmail) {
  e.preventDefault();
  const semester = document.getElementById('msch-sem').value;
  const day = document.getElementById('msch-day').value;
  const startTime = document.getElementById('msch-start').value;
  const endTime = document.getElementById('msch-end').value;
  const courseCode = document.getElementById('msch-code').value.trim().toUpperCase();
  const courseName = document.getElementById('msch-name').value.trim();
  const sec = document.getElementById('msch-sec').value.trim().toUpperCase();
  const room = document.getElementById('msch-room').value.trim().toUpperCase();

  const hours = calcHoursFromTimes(startTime, endTime);
  if (hours <= 0) {
    alert('เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น');
    return;
  }

  const conflict = state.schedules.find(s =>
    s.id !== id &&
    (s.teacherEmail || '').toLowerCase() === teacherEmail.toLowerCase() &&
    s.semester === semester &&
    s.day === day &&
    timesOverlap(startTime, endTime, s.startTime, s.endTime)
  );
  if (conflict) {
    if (!confirm(`⚠️ เวลานี้ชนกับวิชา ${conflict.courseCode} (${conflict.time}) วัน${day}\nต้องการบันทึกต่อหรือไม่?`)) return;
  }

  const teacherUser = state.users.find(u => u.email.toLowerCase() === teacherEmail.toLowerCase());
  const teacherName = teacherUser ? getDisplayFullname(teacherUser) : getDisplayFullname(currentUser);
  const record = { teacherEmail, teacherName, semester, day, startTime, endTime, time: `${startTime}-${endTime}`, hours, courseCode, courseName, sec, room };

  if (id) {
    state.schedules = state.schedules.map(s => s.id === id ? { ...s, ...record } : s);
    showToast('แก้ไขคาบสอนเรียบร้อยแล้ว');
  } else {
    state.schedules.push({ id: 'sch' + Date.now(), ...record });
    showToast('เพิ่มคาบสอนเรียบร้อยแล้ว');
  }
  saveState();
  closeAppModal();
  renderMain();
}

function deleteSchedule(id) {
  const s = state.schedules.find(x => x.id === id);
  if (!s) return;
  if (!confirm(`ยืนยันการลบคาบสอน ${s.courseCode} วัน${s.day} (${s.time})?`)) return;
  state.schedules = state.schedules.filter(x => x.id !== id);
  saveState();
  showToast('ลบคาบสอนแล้ว');
  renderMain();
}

// ---------- BOOT ----------
window.addEventListener('DOMContentLoaded', () => {
  if (currentUser) enterApp();
  else document.getElementById('auth-screen').style.display = 'flex';
  syncMasterRoomsAndSectionsFromSupabase(true);
});
