-- =====================================================================
-- ฐานข้อมูลระบบสอนชดเชย (Make-up & Substitute Class System) v4
-- คณะบริหารธุรกิจและเทคโนโลยีสารสนเทศ มหาวิทยาลัยเทคโนโลยีราชมงคลสุวรรณภูมิ
-- รันสคริปต์นี้ใน Supabase -> SQL Editor
-- =====================================================================

-- 0. ตารางผู้ใช้งาน (users)
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title_prefix TEXT NOT NULL DEFAULT '',
  fullname TEXT NOT NULL,
  username TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT '',
  position TEXT DEFAULT 'อาจารย์ประจำ',
  department TEXT DEFAULT 'เทคโนโลยีสารสนเทศทางธุรกิจ',
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'teacher', -- teacher | admin
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS title_prefix TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS position TEXT DEFAULT 'อาจารย์ประจำ';
ALTER TABLE users ADD COLUMN IF NOT EXISTS department TEXT DEFAULT 'เทคโนโลยีสารสนเทศทางธุรกิจ';
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique ON users (username) WHERE username IS NOT NULL;

-- 1. ตารางรายวิชา (courses)
CREATE TABLE IF NOT EXISTS courses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  credits TEXT DEFAULT '3(2-2-5)',
  semester TEXT NOT NULL DEFAULT '1/2569',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_semester ON courses (semester);

-- 2. ตารางห้องเรียน (rooms)
CREATE TABLE IF NOT EXISTS rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_code TEXT NOT NULL UNIQUE,
  building TEXT NOT NULL,
  capacity INT DEFAULT 40,
  room_type TEXT DEFAULT 'ห้องบรรยาย',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE rooms ADD COLUMN IF NOT EXISTS room_type TEXT DEFAULT 'ห้องบรรยาย';

-- 3. ตารางห้องนักศึกษา / กลุ่มเรียน (sections)
CREATE TABLE IF NOT EXISTS sections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sec_code TEXT NOT NULL UNIQUE,
  level TEXT NOT NULL,
  major TEXT NOT NULL,
  student_count INT DEFAULT 30,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE sections ADD COLUMN IF NOT EXISTS student_count INT DEFAULT 30;

-- 4. ตารางแบบฟอร์มขอแลกชั่วโมงสอน/จัดสอนแทน/สอนชดเชย (makeup_requests)
CREATE TABLE IF NOT EXISTS makeup_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  doc_date DATE NOT NULL,
  semester TEXT NOT NULL DEFAULT '1/2569',
  owner_email TEXT,
  teacher_name TEXT NOT NULL,
  department TEXT DEFAULT '',
  education_level TEXT NOT NULL,
  reason_type TEXT NOT NULL, -- official_duty | substitute | urgent
  substitute_for_name TEXT,
  leave_days INT,
  duty_subject TEXT,
  duty_location TEXT,
  duty_days INT,
  urgent_reason TEXT,
  schedule_rows JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  dept_head_name TEXT,
  dept_head_date DATE,
  dean_name TEXT DEFAULT 'นางสาวอโณทัย ทิพเนตร',
  dean_date DATE,
  review_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE makeup_requests ADD COLUMN IF NOT EXISTS owner_email TEXT;
ALTER TABLE makeup_requests ADD COLUMN IF NOT EXISTS department TEXT DEFAULT '';
ALTER TABLE makeup_requests ADD COLUMN IF NOT EXISTS review_note TEXT DEFAULT '';
ALTER TABLE makeup_requests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_requests_semester ON makeup_requests (semester);
CREATE INDEX IF NOT EXISTS idx_requests_owner ON makeup_requests (owner_email);

-- 5. ตารางสอนประจำสัปดาห์ของอาจารย์ (weekly_schedules)
CREATE TABLE IF NOT EXISTS weekly_schedules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_email TEXT,
  teacher_name TEXT NOT NULL,
  day_of_week TEXT NOT NULL,
  start_time TEXT NOT NULL DEFAULT '08:30',
  end_time TEXT NOT NULL DEFAULT '11:30',
  time_slot TEXT NOT NULL,
  hours NUMERIC(4,1) DEFAULT 3,
  course_code TEXT NOT NULL,
  course_name TEXT NOT NULL,
  sec_code TEXT NOT NULL,
  room_code TEXT NOT NULL,
  semester TEXT NOT NULL DEFAULT '1/2569',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE weekly_schedules ADD COLUMN IF NOT EXISTS teacher_email TEXT;
ALTER TABLE weekly_schedules ADD COLUMN IF NOT EXISTS start_time TEXT NOT NULL DEFAULT '08:30';
ALTER TABLE weekly_schedules ADD COLUMN IF NOT EXISTS end_time TEXT NOT NULL DEFAULT '11:30';
ALTER TABLE weekly_schedules ADD COLUMN IF NOT EXISTS hours NUMERIC(4,1) DEFAULT 3;
CREATE INDEX IF NOT EXISTS idx_schedules_teacher_sem ON weekly_schedules (teacher_email, semester);

-- เปิดใช้งาน RLS เบื้องต้น (สำหรับการพัฒนา/ทดสอบ)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE makeup_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_schedules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all access for anon users" ON users;
DROP POLICY IF EXISTS "Allow all access for anon courses" ON courses;
DROP POLICY IF EXISTS "Allow all access for anon rooms" ON rooms;
DROP POLICY IF EXISTS "Allow all access for anon sections" ON sections;
DROP POLICY IF EXISTS "Allow all access for anon makeup_requests" ON makeup_requests;
DROP POLICY IF EXISTS "Allow all access for anon weekly_schedules" ON weekly_schedules;

CREATE POLICY "Allow all access for anon users" ON users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access for anon courses" ON courses FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access for anon rooms" ON rooms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access for anon sections" ON sections FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access for anon makeup_requests" ON makeup_requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access for anon weekly_schedules" ON weekly_schedules FOR ALL USING (true) WITH CHECK (true);

-- ข้อมูลตัวอย่างเริ่มต้น
INSERT INTO users (title_prefix, fullname, username, email, phone, position, department, password, role) VALUES
  ('อาจารย์', 'สมชาย ใจดี', 'teacher', 'teacher@rmutsb.ac.th', '081-234-5678', 'อาจารย์ประจำ', 'เทคโนโลยีสารสนเทศทางธุรกิจ', '123456', 'teacher'),
  ('ผศ.ดร.', 'สมหญิง รักเรียน', 'somying', 'somying@rmutsb.ac.th', '082-345-6789', 'หัวหน้าสาขาวิชา', 'เทคโนโลยีสารสนเทศทางธุรกิจ', '123456', 'teacher'),
  ('นาย', 'ดูแลระบบ คณะฯ', 'admin', 'admin@rmutsb.ac.th', '035-241-100', 'เจ้าหน้าที่บริหารงานทั่วไป / ผู้ดูแลระบบ', 'สำนักงานคณบดี / งานวิชาการ', 'admin123', 'admin')
ON CONFLICT (email) DO NOTHING;

INSERT INTO rooms (room_code, building, capacity, room_type) VALUES
  ('BUS-301', 'อาคาร 24', 45, 'ห้องปฏิบัติการคอมพิวเตอร์'),
  ('BUS-204', 'อาคาร 24', 60, 'ห้องบรรยาย'),
  ('BUS-305', 'อาคาร 24', 50, 'ห้องบรรยาย'),
  ('IT-402', 'อาคาร 26', 40, 'ห้องปฏิบัติการคอมพิวเตอร์'),
  ('IT-405', 'อาคาร 26', 35, 'ห้องปฏิบัติการเครือข่าย'),
  ('ACC-102', 'อาคาร 23', 55, 'ห้องบรรยาย')
ON CONFLICT (room_code) DO NOTHING;

INSERT INTO sections (sec_code, level, major, student_count) VALUES
  ('BIS.67-1', 'ปริญญาตรี ภาคปกติ', 'เทคโนโลยีสารสนเทศทางธุรกิจ', 35),
  ('BIS.67-2', 'ปริญญาตรี ภาคสมทบ', 'เทคโนโลยีสารสนเทศทางธุรกิจ', 28),
  ('BIS.68-1', 'ปริญญาตรี ภาคปกติ', 'เทคโนโลยีสารสนเทศทางธุรกิจ', 40),
  ('MGT.68-1', 'ปริญญาตรี ภาคปกติ', 'การจัดการ', 42),
  ('ACC.68-1', 'ปริญญาตรี ภาคปกติ', 'การบัญชี', 38),
  ('CSC.67-1', 'ปวส.', 'วิทยาการคอมพิวเตอร์', 25)
ON CONFLICT (sec_code) DO NOTHING;
