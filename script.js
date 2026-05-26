// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ═══════════════════════════════════════════════════
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   MARKET TERMINAL — SCRIPT.JS
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   Live data via Twelve Data API
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   No backend, no mock data, no build step
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
═══════════════════════════════════════════════════ */
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   CONSTANTS & CONFIG
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: กำหนด URL หลักของ Twelve Data API
const BASE_URL          = 'https://api.twelvedata.com';
// คอมเมนต์: กำหนดอายุแคชข้อมูล time series เป็นมิลลิวินาที
const TS_CACHE_TTL_MS   = 12 * 60 * 60 * 1000;   // 12h for time_series
// คอมเมนต์: กำหนดอายุแคชราคาล่าสุดเป็นมิลลิวินาที
const QUOTE_CACHE_TTL_MS = 60 * 1000;              // 1 min for quotes (soft cache)
// คอมเมนต์: กำหนดจำนวน request ต่อนาทีของแผนฟรี
const FREE_PLAN_RPM     = 8;                        // free tier requests/minute
// คอมเมนต์: กำหนดจำนวนสัญลักษณ์สูงสุดต่อการเรียกแบบ batch
const FREE_PLAN_BATCH   = 8;                        // max symbols per batch request
 
// คอมเมนต์: กำหนด key สำหรับบันทึกข้อมูลใน localStorage
const LS_KEY_WATCHLIST  = 'mt_watchlist';
// คอมเมนต์: กำหนด key สำหรับบันทึกข้อมูลใน localStorage
const LS_KEY_API_KEY    = 'mt_api_key';
// คอมเมนต์: กำหนด key สำหรับบันทึกข้อมูลใน localStorage
const LS_KEY_INTERVAL   = 'mt_interval';
// คอมเมนต์: กำหนด key สำหรับบันทึกข้อมูลใน localStorage
const LS_KEY_TS_CACHE   = 'mt_ts_cache';            // JSON blob
// คอมเมนต์: กำหนด key สำหรับบันทึกข้อมูลใน localStorage
const LS_KEY_Q_CACHE    = 'mt_quote_cache';
 
// คอมเมนต์: กำหนดข้อความแทนค่าที่ไม่มีข้อมูล
const NA = '—';
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   STATE
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: เก็บ API key ที่ใช้เรียกข้อมูลตลาด
let apiKey       = '';
// คอมเมนต์: เก็บรายการ ticker ที่ผู้ใช้ติดตาม
let watchlist    = [];            // array of display symbols, e.g. ["AAPL","BTC-USD"]
// คอมเมนต์: เก็บข้อมูลราคาของแต่ละ ticker สำหรับแสดงในตาราง
let rowData      = {};            // { AAPL: { price, change, ... }, ... }
// คอมเมนต์: เก็บช่วงเวลา auto refresh เป็นวินาที
let autoInterval = 0;             // seconds; 0 = off
// คอมเมนต์: เก็บตัวจับเวลาของการ refresh อัตโนมัติ
let intervalTimer= null;
// คอมเมนต์: เก็บสถานะว่ากำลังโหลดข้อมูลอยู่หรือไม่
let isLoading    = false;
// คอมเมนต์: เก็บเวลาที่อัปเดตข้อมูลล่าสุด
let lastUpdated  = null;
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   INIT
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: เริ่มทำงานเมื่อ DOM โหลดเสร็จ
document.addEventListener('DOMContentLoaded', () => {
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Resolve API key: local-config.js > localStorage
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const configKey = (window.APP_CONFIG && window.APP_CONFIG.TWELVE_DATA_API_KEY !== 'PASTE_KEY_HERE')
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    ? window.APP_CONFIG.TWELVE_DATA_API_KEY
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    : null;
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  apiKey = configKey || localStorage.getItem(LS_KEY_API_KEY) || '';
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Load persisted watchlist
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const saved = localStorage.getItem(LS_KEY_WATCHLIST);
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  watchlist = saved ? JSON.parse(saved) : ['AAPL', 'NVDA', 'TSLA', 'BTC-USD', 'ETH-USD', 'SPY', 'QQQ', 'VTI', 'GLD', 'TLT'];
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Load persisted interval
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  autoInterval = parseInt(localStorage.getItem(LS_KEY_INTERVAL) || '0', 10);
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Keyboard shortcut
  // คอมเมนต์: เลือก element จากหน้าเว็บด้วย id
  document.getElementById('ticker-input').addEventListener('keydown', e => {
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (e.key === 'Enter') addTicker();
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  });
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Render empty skeleton rows
  // คอมเมนต์: วาดตาราง watchlist ใหม่
  renderTable();
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  markIntervalButton(autoInterval);
 
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!apiKey) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    showApiModal();
    // คอมเมนต์: อัปเดตสถานะการเชื่อมต่อบนหน้าเว็บ
    setConnectionStatus('error', 'NO API KEY');
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } else {
    // คอมเมนต์: เรียกโหลดข้อมูลทั้งหมดอีกครั้ง
    fetchAll();
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (autoInterval > 0) startAutoRefresh(autoInterval);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
});
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   API KEY MODAL
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน showApiModal
function showApiModal() {
  // คอมเมนต์: เลือก element จากหน้าเว็บด้วย id
  document.getElementById('api-modal').classList.remove('hidden');
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน saveApiKey
function saveApiKey() {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const input = document.getElementById('api-key-input').value.trim();
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!input) return;
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  apiKey = input;
  // คอมเมนต์: บันทึกค่าลง localStorage ของเบราว์เซอร์
  localStorage.setItem(LS_KEY_API_KEY, apiKey);
  // คอมเมนต์: เลือก element จากหน้าเว็บด้วย id
  document.getElementById('api-modal').classList.add('hidden');
  // คอมเมนต์: เรียกโหลดข้อมูลทั้งหมดอีกครั้ง
  fetchAll();
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (autoInterval > 0) startAutoRefresh(autoInterval);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   SYMBOL NORMALISATION
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   Display:    "BTC-USD"  →  TD format: "BTC/USD"
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   Crypto detection: contains "/"  or "-USD"/"-BTC" etc
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน toTDSymbol
function toTDSymbol(displaySym) {
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return displaySym.replace('-', '/');
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน isCrypto
function isCrypto(displaySym) {
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return displaySym.includes('-') || displaySym.includes('/');
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   WATCHLIST MANAGEMENT
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน addTicker
function addTicker() {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const input = document.getElementById('ticker-input');
  // คอมเมนต์: สร้างตัวแปรที่สามารถเปลี่ยนค่าได้
  let sym = input.value.trim().toUpperCase();
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!sym) return;
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Normalise: user might type BTC/USD → store as BTC-USD
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  sym = sym.replace('/', '-');
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (watchlist.includes(sym)) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    input.value = '';
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  watchlist.push(sym);
  // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
  rowData[sym] = { loading: true };
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  saveWatchlist();
  // คอมเมนต์: วาดตาราง watchlist ใหม่
  renderTable();
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  input.value = '';
  // คอมเมนต์: เรียกโหลดข้อมูลเฉพาะ ticker นี้
  fetchSingle(sym);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน removeTicker
function removeTicker(sym) {
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  watchlist = watchlist.filter(s => s !== sym);
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  delete rowData[sym];
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  saveWatchlist();
  // คอมเมนต์: วาดตาราง watchlist ใหม่
  renderTable();
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน saveWatchlist
function saveWatchlist() {
  // คอมเมนต์: บันทึกค่าลง localStorage ของเบราว์เซอร์
  localStorage.setItem(LS_KEY_WATCHLIST, JSON.stringify(watchlist));
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   AUTO-REFRESH LOGIC
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   Free plan: 8 req/min. A full refresh costs
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   ceil(watchlist.length / 8) requests for quotes
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   + possibly time_series calls (cached 12h, so ignored in budget).
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   We allow auto-refresh only when that cost fits in quota:
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   - 30s  → 2 rounds/min → need ≤4 symbols
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   - 1m   → 1 round/min  → need ≤8 symbols
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   - 5m   → 1 round/5min → always OK
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
const INTERVAL_MAX_SYMBOLS = {
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  30:  4,
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  60:  8,
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  300: Infinity,
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
};
 
// คอมเมนต์: ประกาศฟังก์ชัน isIntervalSafe
function isIntervalSafe(intervalSec) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (intervalSec === 0) return true;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const max = INTERVAL_MAX_SYMBOLS[intervalSec] ?? 0;
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return watchlist.length <= max;
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน setInterval_
function setInterval_(sec) {
  // คอมเมนต์: หยุดระบบ refresh อัตโนมัติที่กำลังทำงาน
  clearAutoRefresh();
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  hideQuotaWarning();
 
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (sec === 0) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    autoInterval = 0;
    // คอมเมนต์: บันทึกค่าลง localStorage ของเบราว์เซอร์
    localStorage.setItem(LS_KEY_INTERVAL, '0');
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    markIntervalButton(0);
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!isIntervalSafe(sec)) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    showQuotaWarning();
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    markIntervalButton(autoInterval); // revert UI
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  autoInterval = sec;
  // คอมเมนต์: บันทึกค่าลง localStorage ของเบราว์เซอร์
  localStorage.setItem(LS_KEY_INTERVAL, String(sec));
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  markIntervalButton(sec);
  // คอมเมนต์: เริ่มระบบ refresh อัตโนมัติ
  startAutoRefresh(sec);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน startAutoRefresh
function startAutoRefresh(sec) {
  // คอมเมนต์: หยุดระบบ refresh อัตโนมัติที่กำลังทำงาน
  clearAutoRefresh();
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  intervalTimer = setInterval(() => {
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (!isIntervalSafe(autoInterval)) {
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      showQuotaWarning();
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      setInterval_(0);
      // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
      return;
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    }
    // คอมเมนต์: เรียกโหลดข้อมูลทั้งหมดอีกครั้ง
    fetchAll();
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }, sec * 1000);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน clearAutoRefresh
function clearAutoRefresh() {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (intervalTimer) { clearInterval(intervalTimer); intervalTimer = null; }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน manualRefresh
function manualRefresh() {
  // คอมเมนต์: หยุดระบบ refresh อัตโนมัติที่กำลังทำงาน
  clearAutoRefresh();
  // คอมเมนต์: เรียกโหลดข้อมูลทั้งหมดอีกครั้ง
  fetchAll().then(() => {
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (autoInterval > 0) startAutoRefresh(autoInterval);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  });
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน markIntervalButton
function markIntervalButton(sec) {
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  document.querySelectorAll('.interval-btn').forEach(btn => {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    btn.classList.toggle('active', parseInt(btn.dataset.interval, 10) === sec);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  });
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน showQuotaWarning
function showQuotaWarning() {
  // คอมเมนต์: เลือก element จากหน้าเว็บด้วย id
  document.getElementById('quota-warning').classList.remove('hidden');
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
// คอมเมนต์: ประกาศฟังก์ชัน hideQuotaWarning
function hideQuotaWarning() {
  // คอมเมนต์: เลือก element จากหน้าเว็บด้วย id
  document.getElementById('quota-warning').classList.add('hidden');
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   FETCH ORCHESTRATION
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน async fetchAll
async function fetchAll() {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (isLoading) return;
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!apiKey) { showApiModal(); return; }
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (watchlist.length === 0) return;
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  isLoading = true;
  // คอมเมนต์: อัปเดตสถานะการเชื่อมต่อบนหน้าเว็บ
  setConnectionStatus('loading', 'LOADING');
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  spinRefreshIcon(true);
 
  // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
  try {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    // 1) Batch quote fetch (all symbols in one request)
    // คอมเมนต์: รอให้คำสั่ง async ทำงานเสร็จก่อนดำเนินต่อ
    await fetchQuotesBatch(watchlist);
 
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    // 2) Time series: only fetch if not cached (12h TTL)
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const needTS = watchlist.filter(sym => !getTSCache(sym));
    // คอมเมนต์: วนซ้ำเพื่อจัดการข้อมูลหลายรายการ
    for (const sym of needTS) {
      // คอมเมนต์: รอให้คำสั่ง async ทำงานเสร็จก่อนดำเนินต่อ
      await sleep(200); // tiny gap between requests
      // คอมเมนต์: รอให้คำสั่ง async ทำงานเสร็จก่อนดำเนินต่อ
      await fetchTimeSeries(sym);
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    }
 
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    lastUpdated = new Date();
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    updateLastUpdated();
    // คอมเมนต์: อัปเดตสถานะการเชื่อมต่อบนหน้าเว็บ
    setConnectionStatus('connected', 'LIVE');
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    updateMarketStatus();
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } catch (err) {
    // คอมเมนต์: แสดงข้อความสำหรับตรวจสอบหรือ debug
    console.error('fetchAll error:', err);
    // คอมเมนต์: อัปเดตสถานะการเชื่อมต่อบนหน้าเว็บ
    setConnectionStatus('error', 'ERROR');
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } finally {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    isLoading = false;
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    spinRefreshIcon(false);
    // คอมเมนต์: วาดตาราง watchlist ใหม่
    renderTable();
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน async fetchSingle
async function fetchSingle(sym) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!apiKey) return;
  // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
  try {
    // คอมเมนต์: รอให้คำสั่ง async ทำงานเสร็จก่อนดำเนินต่อ
    await fetchQuotesBatch([sym]);
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const cached = getTSCache(sym);
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (!cached) await fetchTimeSeries(sym);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } catch (e) {
    // คอมเมนต์: แสดงข้อความสำหรับตรวจสอบหรือ debug
    console.error('fetchSingle error:', e);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
  // คอมเมนต์: วาดตาราง watchlist ใหม่
  renderTable();
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  lastUpdated = new Date();
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  updateLastUpdated();
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   QUOTE BATCH  — /quote?symbol=A,B,C
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   Returns object keyed by TD symbol when multiple,
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   or a single object when one symbol.
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน async fetchQuotesBatch
async function fetchQuotesBatch(symbols) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (symbols.length === 0) return;
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Split into batches of FREE_PLAN_BATCH
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const batches = [];
  // คอมเมนต์: วนซ้ำเพื่อจัดการข้อมูลหลายรายการ
  for (let i = 0; i < symbols.length; i += FREE_PLAN_BATCH) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    batches.push(symbols.slice(i, i + FREE_PLAN_BATCH));
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: วนซ้ำเพื่อจัดการข้อมูลหลายรายการ
  for (let b = 0; b < batches.length; b++) {
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (b > 0) await sleep(15000 / FREE_PLAN_RPM); // space out batches
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const batch = batches[b];
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const tdSyms = batch.map(toTDSymbol).join(',');
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const url = `${BASE_URL}/quote?symbol=${encodeURIComponent(tdSyms)}&apikey=${apiKey}`;
 
    // คอมเมนต์: สร้างตัวแปรที่สามารถเปลี่ยนค่าได้
    let data;
    // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
    try {
      // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
      const resp = await fetch(url);
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      data = await resp.json();
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    } catch (e) {
      // คอมเมนต์: แสดงข้อความสำหรับตรวจสอบหรือ debug
      console.warn('Quote fetch failed:', e);
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      continue;
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    }
 
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    // If single symbol, TD returns object directly (not keyed)
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (batch.length === 1) {
      // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
      const sym = batch[0];
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      processQuote(sym, data);
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    } else {
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      // Keyed by TD symbol
      // คอมเมนต์: วนซ้ำเพื่อจัดการข้อมูลหลายรายการ
      for (const sym of batch) {
        // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
        const tdSym = toTDSymbol(sym);
        // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
        const q = data[tdSym];
        // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
        if (q) processQuote(sym, q);
      // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
      }
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    }
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน processQuote
function processQuote(displaySym, q) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!q || q.status === 'error' || q.code) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    // Keep existing data if available, mark as stale
    // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
    rowData[displaySym] = rowData[displaySym] || {};
    // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
    rowData[displaySym].quoteError = q?.message || 'unavailable';
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const prev = (rowData[displaySym] || {});
 
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const price   = parseFloat(q.close)  || parseFloat(q.price) || null;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const open    = parseFloat(q.open)   || null;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const prevClose = parseFloat(q.previous_close) || null;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const change  = parseFloat(q.change) || null;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const changePct = parseFloat(q.percent_change) || null;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const high52  = q.fifty_two_week?.high  ? parseFloat(q.fifty_two_week.high)  : null;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const low52   = q.fifty_two_week?.low   ? parseFloat(q.fifty_two_week.low)   : null;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const pe      = q.pe ? parseFloat(q.pe) : null;
  // คอมเมนต์: กำหนดข้อความแทนค่าที่ไม่มีข้อมูล
  const name    = q.name || displaySym;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const isMarketOpen = q.is_market_open;
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Flash animation
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const oldPrice = prev.price;
 
  // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
  rowData[displaySym] = {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    ...prev,
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    price, open, prevClose, change, changePct,
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    high52, low52, pe, name, isMarketOpen,
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    loading: false,
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    quoteError: null,
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    priceDir: price && oldPrice
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      ? (price > oldPrice ? 'up' : price < oldPrice ? 'down' : null)
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      : null,
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  };
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Cache quote
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  setQCache(displaySym, rowData[displaySym]);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   TIME SERIES  — /time_series
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   Used for: 365D Change, 1Y Return
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   Cached in localStorage for 12h
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน async fetchTimeSeries
async function fetchTimeSeries(sym) {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const tdSym = toTDSymbol(sym);
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const url = `${BASE_URL}/time_series?symbol=${encodeURIComponent(tdSym)}&interval=1day&outputsize=365&apikey=${apiKey}`;
 
  // คอมเมนต์: สร้างตัวแปรที่สามารถเปลี่ยนค่าได้
  let data;
  // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
  try {
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const resp = await fetch(url);
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    data = await resp.json();
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } catch (e) {
    // คอมเมนต์: แสดงข้อความสำหรับตรวจสอบหรือ debug
    console.warn('TS fetch failed:', sym, e);
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!data || data.status === 'error' || !data.values || data.values.length === 0) {
    // คอมเมนต์: แสดงข้อความสำหรับตรวจสอบหรือ debug
    console.warn('TS error for', sym, data?.message);
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // values[0] = most recent, values[last] = oldest
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const values = data.values;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const newest = parseFloat(values[0].close);
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const oldest = parseFloat(values[values.length - 1].close);
 
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const change365  = newest - oldest;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const return1yr  = oldest !== 0 ? ((newest - oldest) / oldest) * 100 : null;
  // คอมเมนต์: เลือกข้อมูลล่าสุด 60 แท่งเพื่อคำนวณแนวรับแนวต้าน
  const recentLevels = values.slice(0, Math.min(60, values.length));
  // คอมเมนต์: ดึงราคา low หรือ close ที่ใช้แทนแนวรับ
  const supportVals = recentLevels.map(v => parseFloat(v.low ?? v.close)).filter(Number.isFinite);
  // คอมเมนต์: ดึงราคา high หรือ close ที่ใช้แทนแนวต้าน
  const resistanceVals = recentLevels.map(v => parseFloat(v.high ?? v.close)).filter(Number.isFinite);
  // คอมเมนต์: หาแนวรับจากค่าต่ำสุดของช่วงล่าสุด
  const support = supportVals.length ? Math.min(...supportVals) : null;
  // คอมเมนต์: หาแนวต้านจากค่าสูงสุดของช่วงล่าสุด
  const resistance = resistanceVals.length ? Math.max(...resistanceVals) : null;
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Merge into rowData
  // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
  rowData[sym] = rowData[sym] || {};
  // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
  rowData[sym].change365  = change365;
  // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
  rowData[sym].return1yr  = return1yr;
  // คอมเมนต์: อัปเดตแนวรับของ ticker ในหน่วยความจำ
  rowData[sym].support    = support;
  // คอมเมนต์: อัปเดตแนวต้านของ ticker ในหน่วยความจำ
  rowData[sym].resistance = resistance;
  // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
  rowData[sym].tsLoaded   = true;
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Cache
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  setTSCache(sym, { change365, return1yr, support, resistance, ts: Date.now() });
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   CACHE HELPERS
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน getTSCache
function getTSCache(sym) {
  // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
  try {
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const raw = localStorage.getItem(LS_KEY_TS_CACHE);
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (!raw) return null;
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const all = JSON.parse(raw);
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const entry = all[sym];
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (!entry) return null;
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (Date.now() - entry.ts > TS_CACHE_TTL_MS) return null;
    // คอมเมนต์: บังคับ refresh cache รุ่นเก่าที่ยังไม่มีแนวรับแนวต้าน
    if (entry.support == null || entry.resistance == null) return null;
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return entry;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } catch { return null; }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน setTSCache
function setTSCache(sym, entry) {
  // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
  try {
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const raw = localStorage.getItem(LS_KEY_TS_CACHE);
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const all = raw ? JSON.parse(raw) : {};
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    all[sym] = entry;
    // คอมเมนต์: บันทึกค่าลง localStorage ของเบราว์เซอร์
    localStorage.setItem(LS_KEY_TS_CACHE, JSON.stringify(all));
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } catch { /* storage full */ }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน setQCache
function setQCache(sym, data) {
  // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
  try {
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const raw = localStorage.getItem(LS_KEY_Q_CACHE);
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const all = raw ? JSON.parse(raw) : {};
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    all[sym] = { ...data, ts: Date.now() };
    // คอมเมนต์: บันทึกค่าลง localStorage ของเบราว์เซอร์
    localStorage.setItem(LS_KEY_Q_CACHE, JSON.stringify(all));
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } catch { }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน loadCachedData
function loadCachedData() {
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Pre-fill rowData from localStorage on cold start (before first fetch)
  // คอมเมนต์: เริ่มบล็อกที่อาจเกิดข้อผิดพลาด
  try {
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const qRaw = localStorage.getItem(LS_KEY_Q_CACHE);
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const tsRaw = localStorage.getItem(LS_KEY_TS_CACHE);
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const qAll = qRaw ? JSON.parse(qRaw) : {};
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const tsAll = tsRaw ? JSON.parse(tsRaw) : {};
 
    // คอมเมนต์: วนซ้ำเพื่อจัดการข้อมูลหลายรายการ
    for (const sym of watchlist) {
      // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
      rowData[sym] = rowData[sym] || {};
      // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
      if (qAll[sym] && (Date.now() - qAll[sym].ts < QUOTE_CACHE_TTL_MS)) {
        // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
        Object.assign(rowData[sym], qAll[sym]);
        // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
        rowData[sym].loading = false;
      // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
      }
      // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
      if (tsAll[sym] && (Date.now() - tsAll[sym].ts < TS_CACHE_TTL_MS)) {
        // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
        rowData[sym].change365 = tsAll[sym].change365;
        // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
        rowData[sym].return1yr  = tsAll[sym].return1yr;
        // คอมเมนต์: อัปเดตแนวรับจาก cache
        rowData[sym].support    = tsAll[sym].support;
        // คอมเมนต์: อัปเดตแนวต้านจาก cache
        rowData[sym].resistance = tsAll[sym].resistance;
        // คอมเมนต์: อัปเดตข้อมูลของ ticker ในหน่วยความจำ
        rowData[sym].tsLoaded   = true;
      // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
      }
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    }
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } catch { }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   TABLE RENDERING
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน renderTable
function renderTable() {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const tbody  = document.getElementById('watchlist-body');
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const empty  = document.getElementById('empty-state');
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const table  = document.getElementById('watchlist-table');
 
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (watchlist.length === 0) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    tbody.innerHTML = '';
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    empty.classList.remove('hidden');
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    table.classList.add('hidden');
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  empty.classList.add('hidden');
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  table.classList.remove('hidden');
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Keep existing rows, update in place where possible
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const existingRows = {};
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  tbody.querySelectorAll('tr[data-sym]').forEach(tr => {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    existingRows[tr.dataset.sym] = tr;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  });
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Rebuild in watchlist order
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const frag = document.createDocumentFragment();
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  watchlist.forEach((sym, idx) => {
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const d = rowData[sym] || { loading: true };
    // คอมเมนต์: สร้างตัวแปรที่สามารถเปลี่ยนค่าได้
    let tr = existingRows[sym];
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const isNew = !tr;
 
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (!tr) {
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      tr = document.createElement('tr');
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      tr.dataset.sym = sym;
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      tr.className = 'row-animate';
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    }
 
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    // Price flash
    // คอมเมนต์: สร้างตัวแปรที่สามารถเปลี่ยนค่าได้
    let flashClass = '';
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (!isNew && d.priceDir === 'up')   flashClass = 'flash-green';
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (!isNew && d.priceDir === 'down') flashClass = 'flash-red';
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (flashClass) {
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      tr.classList.remove('flash-green', 'flash-red');
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      void tr.offsetWidth; // reflow
      // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
      tr.classList.add(flashClass);
    // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
    }
 
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    tr.innerHTML = buildRow(sym, d);
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    frag.appendChild(tr);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  });
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  tbody.innerHTML = '';
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  tbody.appendChild(frag);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน buildRow
function buildRow(sym, d) {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const loading = d.loading && !d.price;
 
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const cell = (val, cls = '') => {
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (loading) return `<td class="${cls}"><span class="loading-cell"></span></td>`;
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return `<td class="${cls}">${val}</td>`;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  };
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // ── Price
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const priceStr = fmtPrice(d.price);
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const priceCls = 'td-price' + (d.price == null ? ' na' : '');
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // ── Day's change & %
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const dayChange = fmtChange(d.change);
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const dayChangePct = d.changePct != null ? fmtPct(d.changePct) : NA;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const dayChangeCls = colorClass(d.change);
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const dayPctCls    = colorClass(d.changePct);
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // ── 365-day change (from time_series)
  // คอมเมนต์: สร้างตัวแปรที่สามารถเปลี่ยนค่าได้
  // คอมเมนต์: สร้างข้อความแนวรับเพื่อแสดงในตาราง
  const supportStr = d.support != null ? fmtPrice(d.support) : NA;
  // คอมเมนต์: กำหนด class ของแนวรับเมื่อไม่มีข้อมูล
  const supportCls = d.support == null ? 'na' : '';
  // คอมเมนต์: สร้างข้อความแนวต้านเพื่อแสดงในตาราง
  const resistanceStr = d.resistance != null ? fmtPrice(d.resistance) : NA;
  // คอมเมนต์: กำหนด class ของแนวต้านเมื่อไม่มีข้อมูล
  const resistanceCls = d.resistance == null ? 'na' : '';

  let change365Str, change365Cls;
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (d.change365 != null) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    change365Str = fmtChange(d.change365);
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    change365Cls = colorClass(d.change365);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } else {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    change365Str = NA;
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    change365Cls = 'na';
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // ── 52W
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const high52Str = d.high52 != null ? fmtPrice(d.high52) : NA;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const low52Str  = d.low52  != null ? fmtPrice(d.low52)  : NA;
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // ── 1Y Return
  // คอมเมนต์: สร้างตัวแปรที่สามารถเปลี่ยนค่าได้
  let return1yrStr, return1yrCls;
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (d.return1yr != null) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    return1yrStr = fmtPct(d.return1yr);
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    return1yrCls = colorClass(d.return1yr);
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } else {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    return1yrStr = NA;
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    return1yrCls = 'na';
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // ── PE
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const peStr = d.pe != null ? d.pe.toFixed(1) : NA;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const peCls = d.pe == null ? 'na' : '';
 
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // ── Name
  // คอมเมนต์: กำหนดข้อความแทนค่าที่ไม่มีข้อมูล
  const nameStr = escHtml(d.name || sym);
 
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return `
    <td class="td-ticker">${escHtml(sym)}</td>
    <td class="td-name" title="${nameStr}">${nameStr}</td>
    ${loading
      ? `<td><span class="loading-cell"></span></td>`.repeat(10)
      : `
    <td class="${priceCls}">${priceStr}</td>
    <td class="${supportCls}">${supportStr}</td>
    <td class="${resistanceCls}">${resistanceStr}</td>
    <td class="${change365Cls}">${change365Str}</td>
    <td class="${dayChangeCls}">${dayChange}</td>
    <td class="${dayPctCls}">${dayChangePct}</td>
    <td class="${d.high52 == null ? 'na' : ''}">${high52Str}</td>
    <td class="${d.low52  == null ? 'na' : ''}">${low52Str}</td>
    <td class="${return1yrCls}">${return1yrStr}</td>
    <td class="${peCls}">${peStr}</td>
    `}
    <td><button class="btn-remove" onclick="removeTicker('${escHtml(sym)}')" title="Remove">✕</button></td>
  `;
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   FORMATTING HELPERS
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน fmtPrice
function fmtPrice(val) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val == null) return NA;
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val >= 1000) return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val >= 1)    return val.toFixed(2);
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return val.toFixed(4);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน fmtChange
function fmtChange(val) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val == null) return NA;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const sign = val >= 0 ? '+' : '';
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return sign + fmtPrice(val);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน fmtPct
function fmtPct(val) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val == null) return NA;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const sign = val >= 0 ? '+' : '';
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return `${sign}${val.toFixed(2)}%`;
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน colorClass
function colorClass(val) {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val == null) return 'na';
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val > 0)  return 'positive';
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (val < 0)  return 'negative';
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return 'neutral';
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน escHtml
function escHtml(str) {
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return String(str)
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    .replace(/&/g, '&amp;')
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    .replace(/</g, '&lt;')
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    .replace(/>/g, '&gt;')
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    .replace(/"/g, '&quot;')
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    .replace(/'/g, '&#39;');
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   STATUS UI
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน setConnectionStatus
function setConnectionStatus(type, label) {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const el = document.getElementById('connection-status');
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  el.className = 'status-pill ' + type;
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  el.querySelector('.status-label').textContent = label;
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน updateLastUpdated
function updateLastUpdated() {
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!lastUpdated) return;
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const hh = String(lastUpdated.getHours()).padStart(2, '0');
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const mm = String(lastUpdated.getMinutes()).padStart(2, '0');
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const ss = String(lastUpdated.getSeconds()).padStart(2, '0');
  // คอมเมนต์: เลือก element จากหน้าเว็บด้วย id
  document.getElementById('last-updated').textContent = `LAST UPDATE: ${hh}:${mm}:${ss}`;
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน updateMarketStatus
function updateMarketStatus() {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const el = document.getElementById('market-value');
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  // Use the first stock's isMarketOpen field
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const stockSym = watchlist.find(s => !isCrypto(s));
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const d = stockSym ? rowData[stockSym] : null;
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (!d || d.isMarketOpen == null) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    el.textContent = NA;
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    el.className = 'market-value';
    // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
    return;
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
  // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
  if (d.isMarketOpen === true) {
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    el.textContent = 'OPEN';
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    el.className = 'market-value open';
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  } else {
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const now = new Date();
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const h = now.getUTCHours() + (now.getUTCDay() === 6 || now.getUTCDay() === 0 ? -24 : 0);
    // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
    // Crude pre/after-hours check (ET ≈ UTC-4)
    // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
    const etH = ((now.getUTCHours() - 4) + 24) % 24;
    // คอมเมนต์: ตรวจสอบเงื่อนไขก่อนทำงานต่อ
    if (etH >= 4 && etH < 9.5)        { el.textContent = 'PRE';   el.className = 'market-value pre'; }
    // คอมเมนต์: ตรวจสอบเงื่อนไขทางเลือกถัดไป
    else if (etH >= 16 && etH < 20)   { el.textContent = 'AFTER'; el.className = 'market-value after'; }
    // คอมเมนต์: ทำงานในกรณีที่ไม่เข้าเงื่อนไขก่อนหน้า
    else                               { el.textContent = 'CLOSED';el.className = 'market-value closed'; }
  // คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
  }
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: ประกาศฟังก์ชัน spinRefreshIcon
function spinRefreshIcon(on) {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const el = document.getElementById('refresh-icon');
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  el.classList.toggle('spinning', on);
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   UTILITIES
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: ประกาศฟังก์ชัน sleep
function sleep(ms) {
  // คอมเมนต์: ส่งค่ากลับจากฟังก์ชันหรือหยุดการทำงาน
  return new Promise(resolve => setTimeout(resolve, ms));
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
}
 
// คอมเมนต์: อธิบายส่วนของไฟล์หรือหมวดการทำงานนี้
/* ─────────────────────────────────────────
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   BOOT: load cached data first, then render
   // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
   so user sees something immediately
// คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
───────────────────────────────────────── */
// คอมเมนต์: เรียกฟังก์ชันเริ่มต้น boot ทันที
(function boot() {
  // คอมเมนต์: สร้างค่าคงที่สำหรับใช้งานในส่วนนี้
  const saved = localStorage.getItem(LS_KEY_WATCHLIST);
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  watchlist = saved ? JSON.parse(saved) : ['AAPL', 'NVDA', 'TSLA', 'BTC-USD', 'ETH-USD', 'SPY', 'QQQ', 'VTI', 'GLD', 'TLT'];
  // คอมเมนต์: ทำงานตามคำสั่งของบรรทัดถัดไป
  loadCachedData();
// คอมเมนต์: ปิดบล็อกคำสั่งก่อนหน้า
})();
