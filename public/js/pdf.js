// =====================================================================
// pdf.js — สร้างตัวอย่างเอกสาร A4, Export ไฟล์ .pdf จริง และพิมพ์
// =====================================================================

let currentPDFMeta = {
  filename: 'document.pdf',
  orientation: 'portrait'
};

function setPrintOrientation(orientation) {
  const styleEl = document.getElementById('print-page-style');
  if (styleEl) {
    styleEl.textContent = `@page { size: A4 ${orientation}; margin: 8mm; }`;
  }
  const box = document.getElementById('pdf-modal-box');
  if (box) box.classList.toggle('landscape', orientation === 'landscape');
}

function openPDFModal(title, htmlContent, filename, orientation = 'portrait') {
  currentPDFMeta = { filename, orientation };
  setPrintOrientation(orientation);
  document.getElementById('pdf-modal-title').textContent = title;
  document.getElementById('pdf-preview-body').innerHTML = htmlContent;
  document.getElementById('pdf-modal').classList.add('open');
}

function closePDFModal() {
  document.getElementById('pdf-modal').classList.remove('open');
}

function printCurrentPDF() {
  setPrintOrientation(currentPDFMeta.orientation);
  window.print();
}

async function downloadCurrentPDF() {
  const target = document.querySelector('#pdf-preview-body .a4-paper');
  if (!target) return;

  const btn = document.getElementById('btn-download-pdf');
  const originalText = btn ? btn.textContent : '';

  if (typeof window.html2pdf !== 'function') {
    showToast('ไม่สามารถโหลดตัวสร้าง PDF ได้ (อาจออฟไลน์) — เปิดหน้าต่างพิมพ์เพื่อบันทึก PDF');
    printCurrentPDF();
    return;
  }

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ กำลังสร้างไฟล์ PDF...';
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const opt = {
      margin: [4, 4, 4, 4],
      filename: currentPDFMeta.filename,
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        scrollX: 0,
        scrollY: 0,
        logging: false
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: currentPDFMeta.orientation
      },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    const prevShadow = target.style.boxShadow;
    const prevBorder = target.style.border;
    target.style.boxShadow = 'none';
    target.style.border = 'none';

    await window.html2pdf().set(opt).from(target).save();

    target.style.boxShadow = prevShadow;
    target.style.border = prevBorder;
    showToast(`ดาวน์โหลด ${currentPDFMeta.filename} เรียบร้อยแล้ว`);
  } catch (err) {
    console.error('PDF export error:', err);
    showToast('สร้างไฟล์ PDF อัตโนมัติไม่สำเร็จ — เปิดหน้าต่างพิมพ์เพื่อบันทึกเป็น PDF แทน');
    printCurrentPDF();
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }
}

// ---------- 1. แบบฟอร์มขอแลกชั่วโมงสอน / จัดสอนแทน / สอนชดเชย (A4 แนวตั้ง) ----------
function previewPDF(id) {
  const r = state.requests.find(x => x.id === id);
  if (!r) return;
  const dt = formatThaiDate(r.docDate);
  const ck = (val) => val ? '☑' : '☐';

  const rows = Array.isArray(r.rows) ? r.rows : [];
  const minBlankRows = Math.max(0, 4 - rows.length);
  const blankHtml = Array.from({ length: minBlankRows })
    .map(() => '<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>')
    .join('');

  const headDt = r.deptHeadDate ? formatShortThaiDate(r.deptHeadDate) : '........./........./.........';
  const deanDt = r.deanDate ? formatShortThaiDate(r.deanDate) : '........./........./.........';
  const statusBanner = r.status === 'approved'
    ? `<span class="badge badge-approved">สถานะในระบบ: อนุมัติแล้ว</span>`
    : r.status === 'rejected'
      ? `<span class="badge badge-rejected">สถานะในระบบ: ไม่อนุมัติ</span>`
      : `<span class="badge badge-pending">สถานะในระบบ: รออนุมัติ</span>`;

  const html = `
    <div class="a4-paper">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px" class="no-print">
        <span style="font-size:12px;color:#475569">ภาคการศึกษา: <b>${escapeHtml(r.semester)}</b></span>
        ${statusBanner}
      </div>
      <div class="a4-title">เอกสารแลกชั่วโมงสอน/จัดสอนแทน/สอนชดเชย</div>
      <div class="a4-subtitle">มหาวิทยาลัยเทคโนโลยีราชมงคลสุวรรณภูมิ</div>
      <div class="a4-date">
        วันที่ <span class="dotted-line">${dt.day}</span>
        เดือน <span class="dotted-line">${dt.month}</span>
        พ.ศ. <span class="dotted-line">${dt.year}</span>
      </div>

      <p style="margin:6px 0"><b>เรียน</b> &nbsp; รองคณบดีด้านวิชาการและวิจัย คณะบริหารธุรกิจและเทคโนโลยีสารสนเทศ</p>
      <p style="text-indent:2rem;margin:6px 0">
        ข้าพเจ้า <span class="dotted-line" style="min-width:250px">${escapeHtml(r.teacherName)}</span>
        ภาคการศึกษา <span class="dotted-line" style="min-width:75px">${escapeHtml(r.semester)}</span>
        มีความประสงค์ขออนุญาต
      </p>
      <p style="text-indent:2rem;margin:6px 0">
        ระดับ &nbsp;
        ${ck(r.level === 'ปวช.')} ปวช. &nbsp;
        ${ck(r.level === 'ปวส.')} ปวส. &nbsp;
        ${ck(r.level === 'ปริญญาตรี ภาคปกติ')} ปริญญาตรี ภาคปกติ &nbsp;
        ${ck(r.level === 'ปริญญาตรี ภาคสมทบ')} ปริญญาตรี ภาคสมทบ
      </p>

      <p style="padding-left:2rem;margin:6px 0;line-height:1.75">
        ${ck(r.reasonType === 'substitute')} จัดสอนแทนเนื่องจาก นาย/นาง/นางสาว
        <span class="dotted-line" style="min-width:170px">${escapeHtml(r.substituteFor)}</span>
        ลาหยุดราชการจำนวน <span class="dotted-line" style="min-width:42px">${escapeHtml(r.leaveDays)}</span> วัน<br>
        ${ck(r.reasonType === 'official_duty')} แลกชั่วโมงสอน/สอนชดเชย เนื่องจากไปราชการ (แนบหลักฐาน)<br>
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;เรื่อง <span class="dotted-line" style="min-width:340px">${escapeHtml(r.dutySubject)}</span><br>
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;สถานที่ <span class="dotted-line" style="min-width:240px">${escapeHtml(r.dutyLocation)}</span>
        จำนวน <span class="dotted-line" style="min-width:42px">${escapeHtml(r.dutyDays)}</span> วัน<br>
        ${ck(r.reasonType === 'urgent')} เนื่องจากได้งดสอนเพราะมีเหตุจำเป็น ไม่สามารถแลกชั่วโมงสอนได้ตามที่กำหนดในตารางสอน (ระบุเหตุจำเป็น)
        <span class="dotted-line" style="min-width:200px">${escapeHtml(r.urgentReason)}</span>
      </p>

      <p style="text-indent:2rem;margin:8px 0">จึงเรียนมาเพื่อโปรดอนุญาต</p>

      <div style="text-align:right;margin:18px 0 14px">
        ลงชื่อ <span class="dotted-line" style="min-width:185px"></span> ผู้ขอแลกชั่วโมง/จัดสอนแทน/สอนชดเชย<br>
        <span style="padding-right:105px">( ${escapeHtml(r.teacherName)} )</span>
      </div>

      <p style="margin:6px 0">
        <b>รายละเอียด</b> ระดับ
        ${ck(r.level === 'ปวช.')} ปวช.
        ${ck(r.level === 'ปวส.')} ปวส.
        ${ck(r.level === 'ปริญญาตรี ภาคปกติ')} ปริญญาตรี ภาคปกติ
        ${ck(r.level === 'ปริญญาตรี ภาคสมทบ')} ปริญญาตรี ภาคสมทบ
      </p>

      <table class="a4-table">
        <thead>
          <tr>
            <th rowspan="2">Sec.</th>
            <th rowspan="2">ห้องเรียน</th>
            <th rowspan="2">เวลาสอน</th>
            <th rowspan="2">จำนวน<br>ชม.สอน</th>
            <th rowspan="2">ชื่อวิชา</th>
            <th colspan="2">ผู้สอนแทน/ชดเชย</th>
            <th colspan="4">ผู้ขอแลกจะสอน</th>
          </tr>
          <tr>
            <th>ชื่อ</th>
            <th>ลายเซ็น</th>
            <th>วัน/เดือน/ปี</th>
            <th>เวลาสอน</th>
            <th>จำนวน<br>ชม.สอน</th>
            <th>ห้องเรียน</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(row => `
            <tr>
              <td>${escapeHtml(row.sec)}</td>
              <td>${escapeHtml(row.room)}</td>
              <td>${escapeHtml(row.time)}</td>
              <td>${escapeHtml(row.hours)}</td>
              <td class="left">${escapeHtml(row.course)}</td>
              <td>${escapeHtml(row.subName)}</td>
              <td></td>
              <td>${escapeHtml(formatShortThaiDate(row.newDate))}</td>
              <td>${escapeHtml(row.newTime)}</td>
              <td>${escapeHtml(row.newHours || row.hours)}</td>
              <td>${escapeHtml(row.newRoom)}</td>
            </tr>
          `).join('')}
          ${blankHtml}
        </tbody>
      </table>

      <div style="margin-top:20px;line-height:1.9">
        <p style="margin:4px 0"><b>เห็นสมควรอนุญาต</b></p>
        <p style="margin:4px 0">
          ลงชื่อ <span class="dotted-line" style="min-width:185px">${escapeHtml(r.deptHeadName || '')}</span> หัวหน้าสาขาวิชา
          &nbsp;&nbsp; (${escapeHtml(headDt)})
        </p>
        <p style="margin:4px 0">ลงชื่อ <span class="dotted-line" style="min-width:185px"></span> รองคณบดี</p>
        <p style="padding-left:2rem;margin:0">(${escapeHtml(r.deanName || 'นางสาวอโณทัย ทิพเนตร')}) &nbsp;&nbsp; ${escapeHtml(deanDt)}</p>
        ${r.reviewNote ? `<p style="margin:8px 0 0;font-size:12px;color:#334155"><b>หมายเหตุการพิจารณา:</b> ${escapeHtml(r.reviewNote)}</p>` : ''}
      </div>

      <div style="margin-top:18px;font-size:11.8px;line-height:1.6;border-top:1px dashed #94A3B8;padding-top:8px">
        <b>หมายเหตุ</b><br>
        1. การแลกชั่วโมงสอน/จัดสอนแทน/สอนชดเชย ต้องยื่นล่วงหน้าก่อนวันทำการสอน ห้ามทำการแลกชั่วโมงย้อนหลัง<br>
        2. หากมีการแลกชั่วโมงสอน/จัดสอนแทน/สอนชดเชย ควรได้รับการอนุญาตก่อนวันทำการสอน<br>
        3. กรณีมีการจัดสอนแทนต้องเป็นหัวหน้าสาขาวิชาเป็นผู้เขียนจัดสอนแทนเท่านั้น<br>
        4. กรณีไปราชการ หรือวันหยุดขัดฤกษ์ ต้องยื่นเอกสารการแลกชั่วโมงสอน/จัดสอนแทน/สอนชดเชย ก่อนล่วงหน้า
      </div>
    </div>
  `;

  const safeSem = String(r.semester || '').replace(/[^0-9a-zA-Z-]/g, '-');
  openPDFModal(
    `ตัวอย่างแบบฟอร์มขอสอนชดเชย (${r.semester})`,
    html,
    `makeup-form-${safeSem}-${r.id}.pdf`,
    'portrait'
  );
}

// ---------- 2. รายงานผู้ขอสอนชดเชย แยกตามภาคการศึกษา (A4 แนวนอน) ----------
function previewSemesterReportPDF(semesterFilter, statusFilter, searchText) {
  const filtered = getFilteredReportRequests(semesterFilter, statusFilter, searchText);
  const semTitle = semesterFilter === 'all' ? 'ทุกภาคการศึกษา' : `ภาคการศึกษา ${semesterFilter}`;
  const statusTitle = statusFilter === 'all' ? 'ทุกสถานะ' : getStatusLabel(statusFilter);

  const pending = filtered.filter(r => r.status === 'pending').length;
  const approved = filtered.filter(r => r.status === 'approved').length;
  const rejected = filtered.filter(r => r.status === 'rejected').length;
  const totalHours = filtered.reduce((sum, r) => sum + getRequestTotalHours(r), 0);

  // แยกสรุปตามภาคการศึกษา
  const grouped = {};
  filtered.forEach(r => {
    if (!grouped[r.semester]) grouped[r.semester] = [];
    grouped[r.semester].push(r);
  });
  const semKeys = Object.keys(grouped).sort();

  const printDt = formatThaiDate(todayISO());

  const html = `
    <div class="a4-paper landscape">
      <div class="a4-report-head">
        <img src="/images/logo.png" class="a4-report-logo" alt="logo">
        <div style="flex:1">
          <div style="font-size:16px;font-weight:700;color:#0F1E36">รายงานสรุปผู้ขอแลกชั่วโมงสอน / จัดสอนแทน / สอนชดเชย แยกตามภาคการศึกษา</div>
          <div style="font-size:12.5px;color:#334155">คณะบริหารธุรกิจและเทคโนโลยีสารสนเทศ มหาวิทยาลัยเทคโนโลยีราชมงคลสุวรรณภูมิ</div>
        </div>
        <div style="text-align:right;font-size:11.5px;color:#334155">
          <div>ขอบเขต: <b>${escapeHtml(semTitle)}</b> (${escapeHtml(statusTitle)})</div>
          <div>วันที่ออกรายงาน: ${printDt.day} ${printDt.month} ${printDt.year}</div>
        </div>
      </div>

      <div class="a4-summary-strip">
        <div class="a4-summary-box"><div class="sb-l">คำขอทั้งหมด</div><div class="sb-v">${filtered.length}</div></div>
        <div class="a4-summary-box"><div class="sb-l">รออนุมัติ</div><div class="sb-v" style="color:#B45309">${pending}</div></div>
        <div class="a4-summary-box"><div class="sb-l">อนุมัติแล้ว</div><div class="sb-v" style="color:#15803D">${approved}</div></div>
        <div class="a4-summary-box"><div class="sb-l">ไม่อนุมัติ</div><div class="sb-v" style="color:#B91C1C">${rejected}</div></div>
        <div class="a4-summary-box"><div class="sb-l">รวมชั่วโมงสอน</div><div class="sb-v">${totalHours}</div></div>
      </div>

      ${semKeys.length === 0 ? `<p style="text-align:center;color:#64748B;padding:24px 0">ไม่พบรายการตามเงื่อนไขที่เลือก</p>` : semKeys.map(sem => {
        const list = grouped[sem];
        const semHrs = list.reduce((s, r) => s + getRequestTotalHours(r), 0);
        return `
          <div style="margin-top:12px">
            <div style="background:#0F1E36;color:#F3E5AB;padding:4px 10px;font-weight:700;font-size:12.5px;border-left:4px solid #D4AF37;display:flex;justify-content:space-between">
              <span>ภาคการศึกษา ${escapeHtml(sem)}</span>
              <span>จำนวน ${list.length} คำขอ | รวม ${semHrs} ชั่วโมง</span>
            </div>
            <table class="a4-table" style="margin-top:0">
              <thead>
                <tr>
                  <th style="width:4%">ลำดับ</th>
                  <th style="width:9%">วันที่ยื่น</th>
                  <th style="width:16%">ชื่ออาจารย์ผู้ขอ</th>
                  <th style="width:13%">ระดับการศึกษา</th>
                  <th style="width:14%">เหตุผล</th>
                  <th style="width:24%">รายวิชา / Sec. / ห้อง</th>
                  <th style="width:7%">ชม.</th>
                  <th style="width:13%">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((r, idx) => `
                  <tr>
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(formatShortThaiDate(r.docDate))}</td>
                    <td class="left">${escapeHtml(r.teacherName)}</td>
                    <td>${escapeHtml(r.level)}</td>
                    <td class="left">${escapeHtml(getReasonLabel(r.reasonType))}</td>
                    <td class="left">${(r.rows || []).map(row => `${escapeHtml(row.course)} (${escapeHtml(row.sec)} / ${escapeHtml(row.room)})`).join('<br>')}</td>
                    <td>${getRequestTotalHours(r)}</td>
                    <td>${escapeHtml(getStatusLabel(r.status))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }).join('')}

      <div style="display:flex;justify-content:space-around;margin-top:26px;font-size:12px">
        <div style="text-align:center">
          ลงชื่อ <span class="dotted-line" style="min-width:170px"></span><br>
          (${escapeHtml(getDisplayFullname(currentUser))})<br>ผู้จัดทำรายงาน
        </div>
        <div style="text-align:center">
          ลงชื่อ <span class="dotted-line" style="min-width:170px"></span><br>
          (นางสาวอโณทัย ทิพเนตร)<br>รองคณบดีด้านวิชาการและวิจัย
        </div>
      </div>
    </div>
  `;

  const safeSem = semesterFilter === 'all' ? 'all' : semesterFilter.replace(/[^0-9a-zA-Z-]/g, '-');
  openPDFModal(
    `รายงานผู้ขอสอนชดเชย (${semTitle})`,
    html,
    `report-makeup-${safeSem}.pdf`,
    'landscape'
  );
}

// ---------- 3. ตารางสอนประจำสัปดาห์ (A4 แนวนอน) ----------
function previewWeeklySchedulePDF(teacherName, teacherEmail, semester) {
  const slots = state.schedules
    .filter(s => s.teacherEmail === teacherEmail && s.semester === semester)
    .sort((a, b) => DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day) || timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const totalHours = slots.reduce((sum, s) => sum + (parseFloat(s.hours) || calcHoursFromTimes(s.startTime, s.endTime)), 0);
  const printDt = formatThaiDate(todayISO());

  const html = `
    <div class="a4-paper landscape">
      <div class="a4-report-head">
        <img src="/images/logo.png" class="a4-report-logo" alt="logo">
        <div style="flex:1">
          <div style="font-size:16px;font-weight:700;color:#0F1E36">ตารางสอนประจำสัปดาห์ — ${escapeHtml(teacherName)}</div>
          <div style="font-size:12.5px;color:#334155">ภาคการศึกษา ${escapeHtml(semester)} | คณะบริหารธุรกิจและเทคโนโลยีสารสนเทศ มทร.สุวรรณภูมิ</div>
        </div>
        <div style="text-align:right;font-size:11.5px;color:#334155">
          <div>จำนวนคาบ: <b>${slots.length} คาบ</b> | รวม <b>${totalHours} ชม./สัปดาห์</b></div>
          <div>วันที่พิมพ์: ${printDt.day} ${printDt.month} ${printDt.year}</div>
        </div>
      </div>

      <table class="a4-table">
        <thead>
          <tr>
            <th style="width:12%">วัน</th>
            <th style="width:13%">เวลาสอน</th>
            <th style="width:8%">ชม.</th>
            <th style="width:12%">รหัสวิชา</th>
            <th style="width:30%">ชื่อรายวิชา</th>
            <th style="width:13%">กลุ่มเรียน (Sec.)</th>
            <th style="width:12%">ห้องเรียน</th>
          </tr>
        </thead>
        <tbody>
          ${DAYS_OF_WEEK.map(day => {
            const list = slots.filter(s => s.day === day);
            if (!list.length) {
              return `<tr><td><b>${day}</b></td><td colspan="6" style="color:#94A3B8">- ไม่มีตารางสอน -</td></tr>`;
            }
            return list.map((s, i) => `
              <tr>
                <td>${i === 0 ? `<b>${day}</b>` : ''}</td>
                <td>${escapeHtml(s.time || `${s.startTime}-${s.endTime}`)}</td>
                <td>${escapeHtml(s.hours || calcHoursFromTimes(s.startTime, s.endTime))}</td>
                <td>${escapeHtml(s.courseCode)}</td>
                <td class="left">${escapeHtml(s.courseName)}</td>
                <td>${escapeHtml(s.sec)}</td>
                <td>${escapeHtml(s.room)}</td>
              </tr>
            `).join('');
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  const safeSem = semester.replace(/[^0-9a-zA-Z-]/g, '-');
  openPDFModal(
    `ตารางสอนประจำสัปดาห์ (${semester})`,
    html,
    `schedule-${safeSem}.pdf`,
    'landscape'
  );
}
