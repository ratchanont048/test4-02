/* ==========================================================================
   หมอคิว (MorQ) — script.js
   ต้นแบบ (Prototype) ล้วน ๆ: ไม่มีการเชื่อมต่อฐานข้อมูลหรือ AI จริง
   ใช้ข้อมูลจำลอง (mock data) และตรรกะคัดกรองแบบกฎเกณฑ์ง่าย ๆ เพื่อสาธิตการทำงาน
   ========================================================================== */

/* --------------------------------------------------------------------------
   1) ตัวช่วยนำทางระหว่างหน้า (SPA แบบง่าย: สลับ class .page--active)
   -------------------------------------------------------------------------- */
function goToPage(pageId) {
  document.querySelectorAll('.page').forEach((section) => {
    section.classList.toggle('page--active', section.id === pageId);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ปุ่มใด ๆ ที่มี data-goto จะพาไปยังหน้าที่ระบุ (ใช้ทั้งใน demo-switcher และปุ่มจริงในแอป)
document.querySelectorAll('[data-goto]').forEach((el) => {
  el.addEventListener('click', () => goToPage(el.dataset.goto));
});

/* --------------------------------------------------------------------------
   2) หน้า Login — สลับแท็บบทบาท + จำลองการเข้าสู่ระบบ
   -------------------------------------------------------------------------- */
let currentRole = 'patient'; // 'patient' | 'staff'

document.querySelectorAll('.role-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.role-tab').forEach((t) => {
      t.classList.remove('role-tab--active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('role-tab--active');
    tab.setAttribute('aria-selected', 'true');
    currentRole = tab.dataset.role;
  });
});

document.getElementById('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  // ต้นแบบสาธิต: ไม่ตรวจสอบรหัสผ่านจริง เพียงพาไปยังหน้าถัดไปตามบทบาทที่เลือก
  if (currentRole === 'staff') {
    renderDashboard();
    goToPage('page-dashboard');
  } else {
    goToPage('page-form');
  }
});

/* --------------------------------------------------------------------------
   3) หน้ากรอกข้อมูลผู้ป่วย — แสดงตัวเลขความเจ็บปวดแบบเรียลไทม์
   -------------------------------------------------------------------------- */
const painRange = document.getElementById('p-pain');
const painOutput = document.getElementById('pain-output');
painRange.addEventListener('input', () => {
  painOutput.textContent = painRange.value;
});

/* --------------------------------------------------------------------------
   4) ตรรกะคัดกรอง (mock rule-based triage)
   หลักการอย่างง่าย คล้ายแนวคิด ESI (Emergency Severity Index):
   - มีอาการอันตรายถึงชีวิต (chest_pain, breathless, unconscious, bleeding, seizure, vomiting_blood)
     หรือปวดระดับ 8-10  -> แดง (วิกฤต ต้องพบแพทย์ทันที)
   - มีไข้สูง/ปวดศีรษะรุนแรง หรือปวดระดับ 5-7 หรืออายุมาก/น้อยเป็นพิเศษ -> เหลือง (เร่งด่วน)
   - นอกเหนือจากนั้น -> เขียว (ไม่เร่งด่วน)
   -------------------------------------------------------------------------- */
const CRITICAL_FLAGS = ['chest_pain', 'breathless', 'unconscious', 'bleeding', 'seizure', 'vomiting_blood'];
const URGENT_FLAGS = ['high_fever', 'severe_headache'];

function computeTriage({ age, flags, pain }) {
  const hasCritical = flags.some((f) => CRITICAL_FLAGS.includes(f));
  const hasUrgent = flags.some((f) => URGENT_FLAGS.includes(f));
  const isExtremeAge = age !== null && (age <= 2 || age >= 75);

  if (hasCritical || pain >= 8) {
    return {
      level: 'red',
      title: 'วิกฤต',
      subtitle: 'ต้องพบแพทย์ทันที',
      advice: [
        'แจ้งเจ้าหน้าที่ทันที ไม่ต้องรอคิวปกติ',
        'งดน้ำและอาหารไว้ก่อนจนกว่าแพทย์จะประเมิน',
        'หากมีผู้ดูแล ให้อยู่ใกล้ ๆ ผู้ป่วยตลอดเวลา',
      ],
    };
  }
  if (hasUrgent || pain >= 5 || isExtremeAge) {
    return {
      level: 'yellow',
      title: 'เร่งด่วน',
      subtitle: 'ควรพบแพทย์ภายใน 30 นาที',
      advice: [
        'พักรอในบริเวณที่จัดไว้ เจ้าหน้าที่จะเรียกคิวตามลำดับ',
        'หากอาการรุนแรงขึ้น แจ้งเจ้าหน้าที่ได้ทันที',
        'จิบน้ำได้ตามปกติ เว้นแต่เจ้าหน้าที่แจ้งเป็นอย่างอื่น',
      ],
    };
  }
  return {
    level: 'green',
    title: 'ไม่เร่งด่วน',
    subtitle: 'รอตามคิวปกติได้',
    advice: [
      'พักรอตามลำดับคิวที่ได้รับ ใช้เวลารอตามปกติของแผนก',
      'สังเกตอาการของตนเอง หากรุนแรงขึ้นแจ้งเจ้าหน้าที่ได้ทันที',
      'เตรียมบัตรประชาชนและเอกสารสิทธิการรักษาให้พร้อม',
    ],
  };
}

document.getElementById('patient-form').addEventListener('submit', (e) => {
  e.preventDefault();

  const name = document.getElementById('p-name').value.trim() || 'ไม่ระบุชื่อ';
  const age = parseInt(document.getElementById('p-age').value, 10) || null;
  const gender = document.querySelector('input[name="gender"]:checked').value;
  const symptomText = document.getElementById('p-symptom').value.trim();
  const flags = Array.from(document.querySelectorAll('input[name="flag"]:checked')).map((i) => i.value);
  const pain = parseInt(painRange.value, 10);

  const result = computeTriage({ age, flags, pain });

  // สุ่มหมายเลขคิวจำลอง (ในระบบจริงจะมาจากฐานข้อมูล/เซิร์ฟเวอร์)
  const queueNumber = `${result.level === 'red' ? 'A' : result.level === 'yellow' ? 'B' : 'C'}-${String(
    Math.floor(Math.random() * 90) + 10
  ).padStart(3, '0')}`;

  // เพิ่มผู้ป่วยรายนี้เข้าไปในคิวจำลองของแดชบอร์ดด้วย เพื่อให้เห็นการทำงานเชื่อมโยงกัน
  mockQueue.push({
    id: queueNumber,
    name,
    age,
    gender,
    symptom: symptomText || 'ไม่ได้ระบุรายละเอียดอาการเพิ่มเติม',
    level: result.level,
    waitMin: 0,
    done: false,
  });

  renderResultPage({ name, queueNumber, result });
  goToPage('page-result');
});

function renderResultPage({ name, queueNumber, result }) {
  document.getElementById('result-name-line').textContent = `คุณ ${name}`;
  document.getElementById('queue-number').textContent = queueNumber;

  const badge = document.getElementById('triage-badge');
  badge.className = `triage-badge triage-badge--${result.level}`;
  document.getElementById('triage-level').textContent =
    result.level === 'red' ? 'แดง' : result.level === 'yellow' ? 'เหลือง' : 'เขียว';
  document.getElementById('triage-label').textContent = `${result.title} · ${result.subtitle}`;

  const adviceList = document.getElementById('advice-list');
  adviceList.innerHTML = '';
  result.advice.forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    adviceList.appendChild(li);
  });
}

/* --------------------------------------------------------------------------
   5) ข้อมูลจำลองสำหรับแดชบอร์ดเจ้าหน้าที่ (mock queue data)
   -------------------------------------------------------------------------- */
let mockQueue = [
  { id: 'A-011', name: 'สมชาย ใจดี', age: 58, gender: 'ชาย', symptom: 'เจ็บแน่นหน้าอก ร้าวไปแขนซ้าย', level: 'red', waitMin: 2, done: false },
  { id: 'A-014', name: 'พิมพ์ชนก แสงทอง', age: 34, gender: 'หญิง', symptom: 'หายใจลำบากเฉียบพลัน', level: 'red', waitMin: 4, done: false },
  { id: 'B-021', name: 'อนุชา ศรีสุข', age: 45, gender: 'ชาย', symptom: 'ไข้สูง 39.5°C ปวดเมื่อยตัว', level: 'yellow', waitMin: 12, done: false },
  { id: 'B-022', name: 'ธัญญา รักเรียน', age: 8, gender: 'หญิง', symptom: 'ปวดท้องรุนแรง อาเจียน', level: 'yellow', waitMin: 15, done: false },
  { id: 'B-025', name: 'วีระ พงษ์ไพร', age: 70, gender: 'ชาย', symptom: 'ปวดศีรษะรุนแรงฉับพลัน', level: 'yellow', waitMin: 18, done: false },
  { id: 'C-031', name: 'กมลวรรณ ทองดี', age: 27, gender: 'หญิง', symptom: 'ไอ เจ็บคอ มา 3 วัน', level: 'green', waitMin: 25, done: false },
  { id: 'C-032', name: 'ประเสริฐ มั่นคง', age: 41, gender: 'ชาย', symptom: 'ปวดหลังเรื้อรัง', level: 'green', waitMin: 30, done: false },
  { id: 'C-034', name: 'สุนิสา ปิ่นแก้ว', age: 19, gender: 'หญิง', symptom: 'ผื่นคันตามแขน', level: 'green', waitMin: 33, done: false },
];

const LEVEL_ORDER = { red: 0, yellow: 1, green: 2 };
const LEVEL_TEXT = { red: 'วิกฤต', yellow: 'เร่งด่วน', green: 'ไม่เร่งด่วน' };

let activeFilter = 'all';

/* --------------------------------------------------------------------------
   6) วาดแดชบอร์ด — สรุปจำนวน + รายการคิวเรียงตามความเร่งด่วน
   -------------------------------------------------------------------------- */
function renderDashboard() {
  renderSummary();
  renderQueueList();
}

function renderSummary() {
  const counts = { red: 0, yellow: 0, green: 0 };
  mockQueue.forEach((p) => { if (!p.done) counts[p.level]++; });

  const summaryRow = document.getElementById('summary-row');
  summaryRow.innerHTML = `
    <div class="summary-chip summary-chip--red">
      <span class="summary-chip__count">${counts.red}</span>
      <span class="summary-chip__label">วิกฤต</span>
    </div>
    <div class="summary-chip summary-chip--yellow">
      <span class="summary-chip__count">${counts.yellow}</span>
      <span class="summary-chip__label">เร่งด่วน</span>
    </div>
    <div class="summary-chip summary-chip--green">
      <span class="summary-chip__count">${counts.green}</span>
      <span class="summary-chip__label">ไม่เร่งด่วน</span>
    </div>
  `;
}

function renderQueueList() {
  const list = document.getElementById('queue-list');

  // เรียงตามความเร่งด่วนก่อน (แดง > เหลือง > เขียว) แล้วจึงเรียงตามเวลารอ (มารอนานสุดก่อน)
  const sorted = [...mockQueue]
    .filter((p) => activeFilter === 'all' || p.level === activeFilter)
    .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || b.waitMin - a.waitMin);

  if (sorted.length === 0) {
    list.innerHTML = `<li class="empty-state">ไม่มีผู้ป่วยในกลุ่มนี้ในขณะนี้</li>`;
    return;
  }

  list.innerHTML = sorted
    .map(
      (p) => `
      <li class="queue-card queue-card--${p.level} ${p.done ? 'queue-card--done' : ''}">
        <span class="queue-card__number">${p.id}</span>
        <div class="queue-card__body">
          <div class="queue-card__name">${p.name}</div>
          <div class="queue-card__meta">อายุ ${p.age ?? '-'} ปี · ${p.gender} · ${LEVEL_TEXT[p.level]}</div>
          <div class="queue-card__symptom">${p.symptom}</div>
          <div class="queue-card__wait">รอมาแล้ว ${p.waitMin} นาที</div>
        </div>
        <button class="queue-card__action" data-call="${p.id}" ${p.done ? 'disabled' : ''}>
          ${p.done ? 'ตรวจแล้ว' : 'เรียกคิว'}
        </button>
      </li>`
    )
    .join('');

  // ผูกอีเวนต์ปุ่ม "เรียกคิว" ใหม่ทุกครั้งที่วาดรายการใหม่
  list.querySelectorAll('[data-call]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const patient = mockQueue.find((p) => p.id === btn.dataset.call);
      if (patient) patient.done = true;
      renderDashboard();
    });
  });
}

// ปุ่มกรองระดับความเร่งด่วนบนแดชบอร์ด
document.getElementById('filter-row').addEventListener('click', (e) => {
  const chip = e.target.closest('.filter-chip');
  if (!chip) return;
  document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('filter-chip--active'));
  chip.classList.add('filter-chip--active');
  activeFilter = chip.dataset.filter;
  renderQueueList();
});

/* --------------------------------------------------------------------------
   7) เริ่มต้นแอป
   -------------------------------------------------------------------------- */
renderDashboard();