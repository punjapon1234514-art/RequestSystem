// =====================================================================
// data.js — ค่าคงที่, ข้อมูลตัวอย่างเริ่มต้น และฟังก์ชันช่วยคำนวณ
// =====================================================================

const DB_KEY = 'rmutsb_makeup_data_v4';
const SESSION_KEY = 'rmutsb_makeup_session_v4';

const STANDARD_SEMESTERS = ['1/2569', '2/2569', '3/2569'];
const DAYS_OF_WEEK = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
const EDU_LEVELS = ['ปวช.', 'ปวส.', 'ปริญญาตรี ภาคปกติ', 'ปริญญาตรี ภาคสมทบ'];
const ROOM_TYPES = ['ห้องบรรยาย', 'ห้องปฏิบัติการคอมพิวเตอร์', 'ห้องปฏิบัติการเครือข่าย', 'ห้องประชุม/สัมมนา', 'การสอนออนไลน์'];

const defaultData = {
  users: [
    {
      id: 'u1',
      title_prefix: 'อาจารย์',
      fullname: 'สมชาย ใจดี',
      username: 'teacher',
      email: 'teacher@rmutsb.ac.th',
      phone: '081-234-5678',
      position: 'อาจารย์ประจำ',
      department: 'เทคโนโลยีสารสนเทศทางธุรกิจ',
      password: '123456',
      role: 'teacher'
    },
    {
      id: 'u3',
      title_prefix: 'ผศ.ดร.',
      fullname: 'สมหญิง รักเรียน',
      username: 'somying',
      email: 'somying@rmutsb.ac.th',
      phone: '082-345-6789',
      position: 'หัวหน้าสาขาวิชา',
      department: 'เทคโนโลยีสารสนเทศทางธุรกิจ',
      password: '123456',
      role: 'teacher'
    },
    {
      id: 'u2',
      title_prefix: 'นาย',
      fullname: 'ดูแลระบบ คณะฯ',
      username: 'admin',
      email: 'admin@rmutsb.ac.th',
      phone: '035-241-100',
      position: 'เจ้าหน้าที่บริหารงานทั่วไป / ผู้ดูแลระบบ',
      department: 'สำนักงานคณบดี / งานวิชาการ',
      password: 'admin123',
      role: 'admin'
    }
  ],
  courses: [
    { id: 'c1', code: 'BIS201', name: 'การวิเคราะห์และออกแบบระบบ', credits: '3(2-2-5)', semester: '1/2569' },
    { id: 'c2', code: 'BIS304', name: 'การจัดการฐานข้อมูล', credits: '3(2-2-5)', semester: '1/2569' },
    { id: 'c3', code: 'MGT102', name: 'หลักการจัดการธุรกิจ', credits: '3(3-0-6)', semester: '1/2569' },
    { id: 'c4', code: 'BIS310', name: 'การพัฒนาเว็บแอปพลิเคชัน', credits: '3(2-2-5)', semester: '2/2569' },
    { id: 'c5', code: 'ACC201', name: 'การบัญชีชั้นกลาง 1', credits: '3(3-0-6)', semester: '1/2569' },
    { id: 'c6', code: 'BIS402', name: 'โครงงานเทคโนโลยีสารสนเทศทางธุรกิจ', credits: '3(0-6-3)', semester: '2/2569' },
    { id: 'c7', code: 'MGT205', name: 'การตลาดดิจิทัล', credits: '3(2-2-5)', semester: '3/2569' }
  ],
  rooms: [
    { id: 'r1', room_code: 'BUS-301', building: 'อาคาร 24', capacity: 45, room_type: 'ห้องปฏิบัติการคอมพิวเตอร์' },
    { id: 'r2', room_code: 'BUS-204', building: 'อาคาร 24', capacity: 60, room_type: 'ห้องบรรยาย' },
    { id: 'r3', room_code: 'BUS-305', building: 'อาคาร 24', capacity: 50, room_type: 'ห้องบรรยาย' },
    { id: 'r4', room_code: 'IT-402', building: 'อาคาร 26', capacity: 40, room_type: 'ห้องปฏิบัติการคอมพิวเตอร์' },
    { id: 'r5', room_code: 'IT-405', building: 'อาคาร 26', capacity: 35, room_type: 'ห้องปฏิบัติการเครือข่าย' },
    { id: 'r6', room_code: 'ACC-102', building: 'อาคาร 23', capacity: 55, room_type: 'ห้องบรรยาย' }
  ],
  sections: [
    { id: 's1', sec_code: 'BIS.67-1', level: 'ปริญญาตรี ภาคปกติ', major: 'เทคโนโลยีสารสนเทศทางธุรกิจ', student_count: 35 },
    { id: 's2', sec_code: 'BIS.67-2', level: 'ปริญญาตรี ภาคสมทบ', major: 'เทคโนโลยีสารสนเทศทางธุรกิจ', student_count: 28 },
    { id: 's3', sec_code: 'BIS.68-1', level: 'ปริญญาตรี ภาคปกติ', major: 'เทคโนโลยีสารสนเทศทางธุรกิจ', student_count: 40 },
    { id: 's4', sec_code: 'MGT.68-1', level: 'ปริญญาตรี ภาคปกติ', major: 'การจัดการ', student_count: 42 },
    { id: 's5', sec_code: 'ACC.68-1', level: 'ปริญญาตรี ภาคปกติ', major: 'การบัญชี', student_count: 38 },
    { id: 's6', sec_code: 'CSC.67-1', level: 'ปวส.', major: 'วิทยาการคอมพิวเตอร์', student_count: 25 }
  ],
  schedules: [
    { id: 'sch1', teacherEmail: 'teacher@rmutsb.ac.th', teacherName: 'อาจารย์สมชาย ใจดี', semester: '1/2569', day: 'จันทร์', startTime: '08:30', endTime: '11:30', time: '08:30-11:30', hours: 3, courseCode: 'BIS201', courseName: 'การวิเคราะห์และออกแบบระบบ', sec: 'BIS.67-1', room: 'BUS-301' },
    { id: 'sch2', teacherEmail: 'teacher@rmutsb.ac.th', teacherName: 'อาจารย์สมชาย ใจดี', semester: '1/2569', day: 'อังคาร', startTime: '13:00', endTime: '16:00', time: '13:00-16:00', hours: 3, courseCode: 'BIS304', courseName: 'การจัดการฐานข้อมูล', sec: 'BIS.67-2', room: 'IT-402' },
    { id: 'sch3', teacherEmail: 'teacher@rmutsb.ac.th', teacherName: 'อาจารย์สมชาย ใจดี', semester: '1/2569', day: 'พุธ', startTime: '09:00', endTime: '12:00', time: '09:00-12:00', hours: 3, courseCode: 'BIS201', courseName: 'การวิเคราะห์และออกแบบระบบ', sec: 'BIS.68-1', room: 'BUS-301' },
    { id: 'sch4', teacherEmail: 'teacher@rmutsb.ac.th', teacherName: 'อาจารย์สมชาย ใจดี', semester: '1/2569', day: 'พฤหัสบดี', startTime: '09:00', endTime: '12:00', time: '09:00-12:00', hours: 3, courseCode: 'MGT102', courseName: 'หลักการจัดการธุรกิจ', sec: 'MGT.68-1', room: 'BUS-204' },
    { id: 'sch5', teacherEmail: 'teacher@rmutsb.ac.th', teacherName: 'อาจารย์สมชาย ใจดี', semester: '2/2569', day: 'จันทร์', startTime: '13:00', endTime: '16:00', time: '13:00-16:00', hours: 3, courseCode: 'BIS310', courseName: 'การพัฒนาเว็บแอปพลิเคชัน', sec: 'BIS.67-1', room: 'IT-402' },
    { id: 'sch6', teacherEmail: 'teacher@rmutsb.ac.th', teacherName: 'อาจารย์สมชาย ใจดี', semester: '2/2569', day: 'ศุกร์', startTime: '09:00', endTime: '12:00', time: '09:00-12:00', hours: 3, courseCode: 'BIS402', courseName: 'โครงงานเทคโนโลยีสารสนเทศทางธุรกิจ', sec: 'BIS.67-2', room: 'BUS-301' },
    { id: 'sch7', teacherEmail: 'somying@rmutsb.ac.th', teacherName: 'ผศ.ดร.สมหญิง รักเรียน', semester: '1/2569', day: 'อังคาร', startTime: '08:30', endTime: '11:30', time: '08:30-11:30', hours: 3, courseCode: 'ACC201', courseName: 'การบัญชีชั้นกลาง 1', sec: 'ACC.68-1', room: 'ACC-102' },
    { id: 'sch8', teacherEmail: 'somying@rmutsb.ac.th', teacherName: 'ผศ.ดร.สมหญิง รักเรียน', semester: '3/2569', day: 'เสาร์', startTime: '09:00', endTime: '12:00', time: '09:00-12:00', hours: 3, courseCode: 'MGT205', courseName: 'การตลาดดิจิทัล', sec: 'MGT.68-1', room: 'BUS-204' }
  ],
  requests: [
    {
      id: 'req1',
      ownerEmail: 'teacher@rmutsb.ac.th',
      docDate: '2026-12-20',
      semester: '1/2569',
      teacherName: 'อาจารย์สมชาย ใจดี',
      department: 'เทคโนโลยีสารสนเทศทางธุรกิจ',
      level: 'ปริญญาตรี ภาคปกติ',
      reasonType: 'official_duty',
      substituteFor: '',
      leaveDays: '',
      dutySubject: 'อบรมเชิงปฏิบัติการ AI เพื่อการเรียนการสอน',
      dutyLocation: 'ศูนย์นนทบุรี มทร.สุวรรณภูมิ',
      dutyDays: '2',
      urgentReason: '',
      status: 'approved',
      deptHeadName: 'ผศ.ดร.สมหญิง รักเรียน',
      deptHeadDate: '2026-12-21',
      deanName: 'นางสาวอโณทัย ทิพเนตร',
      deanDate: '2026-12-22',
      reviewNote: 'อนุมัติตามเสนอ แนบคำสั่งไปราชการครบถ้วน',
      rows: [
        { sec: 'BIS.67-1', room: 'BUS-301', time: '08:30-11:30', hours: '3', course: 'การวิเคราะห์และออกแบบระบบ', subName: 'ผศ.ดร.สมหญิง รักเรียน', newDate: '2026-12-25', newTime: '13:00-16:00', newHours: '3', newRoom: 'BUS-301' }
      ]
    },
    {
      id: 'req2',
      ownerEmail: 'teacher@rmutsb.ac.th',
      docDate: '2026-12-26',
      semester: '1/2569',
      teacherName: 'อาจารย์สมชาย ใจดี',
      department: 'เทคโนโลยีสารสนเทศทางธุรกิจ',
      level: 'ปริญญาตรี ภาคสมทบ',
      reasonType: 'urgent',
      substituteFor: '',
      leaveDays: '',
      dutySubject: '',
      dutyLocation: '',
      dutyDays: '',
      urgentReason: 'ติดภารกิจร่วมเป็นกรรมการสอบโครงงานนักศึกษาประจำคณะ',
      status: 'pending',
      deptHeadName: '',
      deptHeadDate: '',
      deanName: 'นางสาวอโณทัย ทิพเนตร',
      deanDate: '',
      reviewNote: '',
      rows: [
        { sec: 'BIS.67-2', room: 'IT-402', time: '13:00-16:00', hours: '3', course: 'การจัดการฐานข้อมูล', subName: '', newDate: '2027-01-05', newTime: '13:00-16:00', newHours: '3', newRoom: 'IT-402' },
        { sec: 'BIS.68-1', room: 'BUS-301', time: '09:00-12:00', hours: '3', course: 'การวิเคราะห์และออกแบบระบบ', subName: '', newDate: '2027-01-06', newTime: '09:00-12:00', newHours: '3', newRoom: 'BUS-301' }
      ]
    },
    {
      id: 'req3',
      ownerEmail: 'somying@rmutsb.ac.th',
      docDate: '2026-12-18',
      semester: '1/2569',
      teacherName: 'ผศ.ดร.สมหญิง รักเรียน',
      department: 'เทคโนโลยีสารสนเทศทางธุรกิจ',
      level: 'ปริญญาตรี ภาคปกติ',
      reasonType: 'substitute',
      substituteFor: 'อาจารย์มานะ ขยันสอน',
      leaveDays: '1',
      dutySubject: '',
      dutyLocation: '',
      dutyDays: '',
      urgentReason: '',
      status: 'approved',
      deptHeadName: 'ผศ.ดร.สมหญิง รักเรียน',
      deptHeadDate: '2026-12-18',
      deanName: 'นางสาวอโณทัย ทิพเนตร',
      deanDate: '2026-12-19',
      reviewNote: 'เห็นสมควรอนุญาต',
      rows: [
        { sec: 'ACC.68-1', room: 'ACC-102', time: '08:30-11:30', hours: '3', course: 'การบัญชีชั้นกลาง 1', subName: 'ผศ.ดร.สมหญิง รักเรียน', newDate: '2026-12-23', newTime: '08:30-11:30', newHours: '3', newRoom: 'ACC-102' }
      ]
    },
    {
      id: 'req4',
      ownerEmail: 'teacher@rmutsb.ac.th',
      docDate: '2027-02-02',
      semester: '2/2569',
      teacherName: 'อาจารย์สมชาย ใจดี',
      department: 'เทคโนโลยีสารสนเทศทางธุรกิจ',
      level: 'ปริญญาตรี ภาคปกติ',
      reasonType: 'official_duty',
      substituteFor: '',
      leaveDays: '',
      dutySubject: 'นำเสนอผลงานวิจัยระดับชาติ ณ มหาวิทยาลัยเกษตรศาสตร์',
      dutyLocation: 'กรุงเทพมหานคร',
      dutyDays: '2',
      urgentReason: '',
      status: 'pending',
      deptHeadName: '',
      deptHeadDate: '',
      deanName: 'นางสาวอโณทัย ทิพเนตร',
      deanDate: '',
      reviewNote: '',
      rows: [
        { sec: 'BIS.67-1', room: 'IT-402', time: '13:00-16:00', hours: '3', course: 'การพัฒนาเว็บแอปพลิเคชัน', subName: 'ผศ.ดร.สมหญิง รักเรียน', newDate: '2027-02-09', newTime: '13:00-16:00', newHours: '3', newRoom: 'IT-402' }
      ]
    },
    {
      id: 'req5',
      ownerEmail: 'somying@rmutsb.ac.th',
      docDate: '2027-04-12',
      semester: '3/2569',
      teacherName: 'ผศ.ดร.สมหญิง รักเรียน',
      department: 'เทคโนโลยีสารสนเทศทางธุรกิจ',
      level: 'ปริญญาตรี ภาคปกติ',
      reasonType: 'urgent',
      substituteFor: '',
      leaveDays: '',
      dutySubject: '',
      dutyLocation: '',
      dutyDays: '',
      urgentReason: 'ตรงกับวันหยุดนักขัตฤกษ์เทศกาลสงกรานต์',
      status: 'rejected',
      deptHeadName: 'ผศ.ดร.สมหญิง รักเรียน',
      deptHeadDate: '2027-04-13',
      deanName: 'นางสาวอโณทัย ทิพเนตร',
      deanDate: '2027-04-14',
      reviewNote: 'กรุณาระบุห้องเรียนและเวลาสอนชดเชยใหม่ให้ชัดเจนแล้วยื่นอีกครั้ง',
      rows: [
        { sec: 'MGT.68-1', room: 'BUS-204', time: '09:00-12:00', hours: '3', course: 'การตลาดดิจิทัล', subName: '', newDate: '2027-04-24', newTime: '09:00-12:00', newHours: '3', newRoom: 'BUS-204' }
      ]
    }
  ]
};

// ---------- Helper Functions ----------
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDisplayFullname(user) {
  if (!user) return '';
  const prefix = (user.title_prefix || '').trim();
  const name = (user.fullname || '').trim();
  if (!prefix) return name;
  return `${prefix}${name}`;
}

function formatThaiDate(dateStr) {
  if (!dateStr) return { day: '....', month: '..........', year: '......' };
  const months = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  const s = String(dateStr).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]) - 1;
    const d = Number(iso[3]);
    if (m >= 0 && m < 12) return { day: d, month: months[m], year: y > 2400 ? y : y + 543 };
  }
  const dt = new Date(s);
  if (isNaN(dt.getTime())) return { day: '....', month: '..........', year: '......' };
  return { day: dt.getDate(), month: months[dt.getMonth()], year: dt.getFullYear() + 543 };
}

function formatShortThaiDate(dateStr) {
  if (!dateStr) return '-';
  const s = String(dateStr).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const y = Number(iso[1]);
    return `${iso[3]}/${iso[2]}/${y > 2400 ? y : y + 543}`;
  }
  return s;
}

function getStatusLabel(status) {
  if (status === 'approved') return 'อนุมัติแล้ว';
  if (status === 'rejected') return 'ไม่อนุมัติ';
  return 'รออนุมัติ';
}

function getReasonLabel(type) {
  if (type === 'substitute') return 'จัดสอนแทน (ลาหยุดราชการ)';
  if (type === 'urgent') return 'เหตุจำเป็นอื่น';
  return 'ไปราชการ';
}

function getRequestTotalHours(req) {
  if (!req || !Array.isArray(req.rows)) return 0;
  return req.rows.reduce((sum, r) => sum + (parseFloat(r.hours) || 0), 0);
}

function getAllSemesters(stateObj) {
  const set = new Set(STANDARD_SEMESTERS);
  (stateObj.courses || []).forEach(c => c.semester && set.add(c.semester));
  (stateObj.requests || []).forEach(r => r.semester && set.add(r.semester));
  (stateObj.schedules || []).forEach(s => s.semester && set.add(s.semester));
  return Array.from(set).sort((a, b) => {
    const [ta, ya] = a.split('/').map(Number);
    const [tb, yb] = b.split('/').map(Number);
    if ((yb || 0) !== (ya || 0)) return (ya || 0) - (yb || 0);
    return (ta || 0) - (tb || 0);
  });
}

function timeToMinutes(t) {
  const m = String(t || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}

function calcHoursFromTimes(start, end) {
  const s = timeToMinutes(start);
  const e = timeToMinutes(end);
  if (isNaN(s) || isNaN(e) || e <= s) return 0;
  return Math.round(((e - s) / 60) * 10) / 10;
}

function timesOverlap(s1, e1, s2, e2) {
  const a1 = timeToMinutes(s1), b1 = timeToMinutes(e1);
  const a2 = timeToMinutes(s2), b2 = timeToMinutes(e2);
  if ([a1, b1, a2, b2].some(isNaN)) return false;
  return a1 < b2 && a2 < b1;
}

function downloadCSV(filename, headers, rows) {
  const quote = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(quote).join(',')];
  rows.forEach(r => lines.push(r.map(quote).join(',')));
  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}
