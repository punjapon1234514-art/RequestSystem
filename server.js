const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API สำหรับตรวจสอบสถานะระบบ และดึงค่า Public Config ของ Supabase (ถ้าตั้งค่าใน .env)
app.get('/api/config', (req, res) => {
  res.json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ''
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '4.0.0', message: 'RMUTSB Make-up Class System is running.' });
});

// Fallback ไปที่ index.html สำหรับ SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
