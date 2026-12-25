import { library } from './data.js';
import { parseQuestions } from './import-parser.js';

const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M12 6c-3-2-6-2.5-9-1v13c3-1.5 6-1 9 1 3-2 6-2.5 9-1V5c-3-1.5-6-1-9 1zM12 6v13"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  file: '<path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v6h5M8 13h7M8 17h7"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V5M17 16V8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20a2 2 0 0 0 4 0"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  right: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  left: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  checks: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  flame: '<path d="M12 22c5 0 8-3.5 8-8 0-3-2-6-5-8 0 3-1 4-2 5 0-4-3-7-5-9 0 5-4 8-4 12 0 5 3 8 8 8z"/><path d="M12 22c-3 0-4-2-4-4 0-2 2-4 4-6 0 3 4 4 4 7 0 2-2 3-4 3z"/>',
  spark: '<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 1.5-1.5 3M12 17h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  atom: '<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4"/><circle cx="12" cy="12" r="1.3"/>',
  math: '<path d="M3 14h3l3 6 4-16h8M15 10l5 6m0-6-5 6"/>',
  language: '<path d="M3 18 8 5l5 13M5 14h6M15 10c4-1 6 0 6 3v5m0-4c-6-2-8 4-4 4 2 0 3-1 4-2"/>',
  flask: '<path d="M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10"/>',
  leaf: '<path d="M20 3C8 3 3 8 5 15c2 6 13 6 15-12zM4 21c3-6 7-10 13-14"/>',
  logout: '<path d="M10 4H5v16h5m4-12 4 4-4 4m-6-4h10"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 10v7m4-7v7"/>'
  , key: '<circle cx="8" cy="9" r="5"/><path d="m12 13 8 8m-4-4 3-3m-1 5 3-3"/>'
  , share: '<path d="M12 16V3m-5 5 5-5 5 5M5 13v7h14v-7"/>'
  , edit: '<path d="m4 20 4-1 12-12-3-3L5 16zM14 7l3 3"/>'
  , flag: '<path d="M5 22V3m0 1c6-4 9 4 16 0v11c-7 4-10-4-16 0"/>'
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const app = $('#app'), overlay = $('#overlay');
const uid = () => globalThis.crypto.randomUUID();
const blank = () => ({ custom: [], attempts: [], drafts: {} });
function demoState() {
  const s = blank();
  const counts = [3, 2, 1];
  library.slice(0, 3).forEach((q, i) => s.drafts[q.id] = q.questions.map((x, j) => j < counts[i] ? x.correct : null));
  library.slice(3).forEach((q, i) => {
    const date = new Date(); date.setDate(date.getDate() - i); date.setHours(9, 15, 0, 0);
    const answers = q.questions.map((x, j) => j < (i === 1 ? 3 : 4) ? x.correct : (x.correct + 1) % x.options.length);
    s.attempts.push({ id: 'sample-' + i, quizId: q.id, answers, date: date.toISOString() });
  });
  return s;
}
let user = null, state, route = 'overview', routeId = '', quizIndex = 0;
let menu = '', modal = '', authMode = 'login', query = '', subject = 'Tất cả', editor = null, mobileOpen = false;
let published = [], pendingPublish = null, shareCode = '', editorId = '', activeRun = null, runAnswers = [], runIndex = 0;
let runFlags = [], runFeedback = {}, joinPreview = null;
let recoveryAnswers = null;
let activeReceipt = null, submissionList = null, loadingDetail = '', detailError = '', detailMissing = false, submitting = false;
let runSaveQueue = Promise.resolve();
let runSaveTimer;
let quizFilter = 'all', sheetOpen = false, quizStarted = 0;
let editorFilter = 'all';
let importText = '', importName = '', importNotes = [], importBusy = false, importError = '';
const importDraftKey = 'devai-import-draft-v1';
try {
  const savedImport = JSON.parse(sessionStorage.getItem(importDraftKey));
  if (savedImport && typeof savedImport.text === 'string') {
    importText = savedImport.text; importName = savedImport.name || '';
    importNotes = Array.isArray(savedImport.notes) ? savedImport.notes : [];
  }
} catch {}
function saveImportDraft() {
  try { sessionStorage.setItem(importDraftKey, JSON.stringify({ text: importText, name: importName, notes: importNotes })); } catch {}
}
let saveQueue = Promise.resolve();
const guestKey = 'devai-guest-v1';
function guestState() {
  try { const s = JSON.parse(localStorage.getItem(guestKey)); if (s && Array.isArray(s.attempts) && Array.isArray(s.custom) && s.drafts) return s; } catch {}
  return demoState();
}
async function api(path, method = 'GET', data) {
  const r = await fetch('/api/' + path, { method, headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined });
  const result = await r.json();
  if (!r.ok) { const error = new Error(result.error || 'Có lỗi xảy ra.'); error.status = r.status; throw error; }
  return result;
}
function save() {
  if (!user) { localStorage.setItem(guestKey, JSON.stringify(state)); return; }
  const snapshot = structuredClone(state), owner = user.email;
  saveQueue = saveQueue.then(() => user?.email === owner ? api('state', 'PUT', snapshot) : null).catch(e => toast('Chưa lưu được tiến độ. ' + e.message));
}
let toastTimer;
function toast(message) {
  const t = $('#toast'); t.textContent = message; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
const allQuizzes = () => [...library, ...state.custom];
const findQuiz = id => allQuizzes().find(q => q.id === id) || (state.archived || []).find(q => q.id === id);
const score = a => {
  const q = findQuiz(a.quizId);
  return q ? q.questions.filter((x, i) => isCorrect(x, a.answers[i])).length : 0;
};
const normalized = value => String(value ?? '').trim().toLocaleLowerCase('vi').replace(/\s+/g, ' ');
const isCorrect = (q, answer) => q.type === 'short' ? !!normalized(answer) && normalized(answer) === normalized(q.answer) : answer === q.correct;
const answered = x => x !== null && x !== undefined && String(x).trim() !== '';
const answerText = (q, answer) => q.type === 'short' ? (answer || 'Chưa trả lời') : (q.options?.[answer] ?? 'Chưa trả lời');
const correctText = q => q.type === 'short' ? q.answer : q.options[q.correct];
const dateText = d => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d));
function streak() {
  const days = new Set(state.attempts.map(a => new Date(a.date).toDateString()));
  let n = 0; const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function stats() {
  const attempts = state.attempts.filter(a => findQuiz(a.quizId));
  const total = attempts.reduce((n, a) => n + findQuiz(a.quizId).questions.length, 0);
  const right = attempts.reduce((n, a) => n + score(a), 0);
  return { total, right, accuracy: total ? Math.round(100 * right / total) : 0 };
}
function goto(name, id = '') {
  mobileOpen = false; menu = ''; modal = ''; query = name === 'library' ? query : ''; subject = 'Tất cả';
  const hash = '#' + name + (id ? '/' + encodeURIComponent(id) : '');
  if (location.hash === hash) { readRoute(); render(); } else location.hash = hash;
}
function readRoute() {
  const parts = location.hash.slice(1).split('/');
  route = ['overview', 'library', 'mine', 'results', 'quiz', 'result', 'create', 'join', 'take', 'receipt', 'submissions', 'import', 'login', 'register'].includes(parts[0]) ? parts[0] : 'overview';
  routeId = decodeURIComponent(parts[1] || '');
  if (route === 'login' || route === 'register') authMode = route;
  if (!['login', 'register'].includes(route)) pendingPublish = null;
  if (route === 'quiz') {
    const q = findQuiz(routeId);
    const answers = state.drafts[routeId] || [];
    quizIndex = q ? Math.max(0, q.questions.findIndex((_, i) => !answered(answers[i]))) : 0;
    quizFilter = 'all'; sheetOpen = false;
    const key = 'devai-started-' + routeId;
    quizStarted = Number(sessionStorage.getItem(key)) || Date.now();
    sessionStorage.setItem(key, String(quizStarted));
  }
  if (route === 'take') { quizFilter = 'all'; sheetOpen = false; }
  if (route !== 'join') joinPreview = null;
  if (route === 'create' && !editor) {
    const existing = state.custom.find(q => q.id === routeId);
    editor = existing ? structuredClone(existing) : newEditor(); editorId = existing?.id || '';
  }
  if (route === 'mine' && user) refreshPublished().then(() => { if (route === 'mine') render(); });
  if (route === 'submissions') submissionList = null;
  if (['take', 'receipt', 'submissions'].includes(route)) loadDetail(route, routeId);
  menu = ''; modal = ''; mobileOpen = false; window.scrollTo(0, 0);
}
const subjectIcon = s => ({ 'Toán học': 'math', 'Vật lý': 'atom', 'Tiếng Anh': 'language', 'Hóa học': 'flask', 'Sinh học': 'leaf' }[s] || 'book');
const colorClass = q => ['violet', 'mint', 'peach', 'blue', 'rose'].includes(q.color) ? q.color : 'blue';
const navItems = [
  ['overview', 'Tổng quan', 'grid'], ['library', 'Kho bài tập', 'book'],
  ['import', 'Tải file lên', 'share'],
  ['join', 'Vào làm bài', 'key'],
  ['mine', 'Đề của tôi', 'layers'], ['results', 'Kết quả học tập', 'chart']
];
function shell(content) {
  const active = route === 'quiz' ? 'library' : route === 'result' ? 'results' : ['create','submissions'].includes(route) ? 'mine' : route === 'take' || route === 'receipt' ? 'join' : route;
  const pageName = route === 'login' ? 'Đăng nhập' : route === 'register' ? 'Tạo tài khoản' : navItems.find(n => n[0] === active)?.[1] || 'Tổng quan';
  return `<div class="layout">
    <div class="sidebar-backdrop ${mobileOpen ? 'visible' : ''}" data-action="close-mobile"></div>
    <aside class="sidebar ${mobileOpen ? 'open' : ''}">
      <button class="brand" data-go="overview" aria-label="DevAi, về tổng quan"><img src="/mark.svg" alt=""><span>Dev<span class="brand-accent">Ai</span></span></button>
      <div class="side-label">KHÔNG GIAN HỌC TẬP</div>
      <nav class="side-nav" aria-label="Điều hướng chính">${navItems.map(([id, name, i]) => `<button class="nav-item ${active === id ? 'active' : ''}" data-go="${id}">${icon(i, 20)}<span>${name}</span>${active === id ? '<i></i>' : ''}</button>`).join('')}</nav>
      <div class="side-bottom">
        <div class="streak-card"><div class="streak-icon">${icon('flame', 23)}</div><div><span>Chuỗi học tập</span><strong>${streak()} ngày liên tiếp</strong></div></div>
        <button class="help-link" data-action="help">${icon('help', 19)} Trung tâm trợ giúp</button>
      </div>
    </aside>
    <div class="main-area">
      <header class="topbar">
        <div class="crumb"><button class="icon-btn mobile-toggle" data-action="open-mobile" aria-label="Mở menu">${icon('menu')}</button><span class="crumb-parent">Không gian học tập</span><span class="crumb-divider">/</span><strong>${pageName}</strong></div>
        <div class="top-actions">
          <form class="search-box" id="search-form">${icon('search', 18)}<input id="global-search" aria-label="Tìm bài tập" placeholder="Tìm bài tập..." value="${esc(query)}"><kbd>/</kbd></form>
          <div class="menu-wrap"><button class="icon-btn bell-btn" data-action="notifications" aria-label="Thông báo">${icon('bell', 20)}<b></b></button>
          ${menu === 'notifications' ? `<div class="popover notification-pop"><strong>Hoạt động mới</strong><p>${state.attempts.length ? 'Bạn đã hoàn thành ' + state.attempts.length + ' bài ôn tập.' : 'Chưa có hoạt động. Hãy bắt đầu một bài ôn tập nhé.'}</p><button data-go="results">Xem kết quả ${icon('right', 15)}</button></div>` : ''}</div>
          <div class="top-divider"></div>
          <div class="menu-wrap"><button class="profile" data-action="profile"><span class="avatar">${esc(user ? user.name.slice(0, 1).toUpperCase() : 'K')}</span><span class="profile-text"><strong>${esc(user ? user.name : 'Khách')}</strong><small>${user ? 'Tài khoản cá nhân' : 'Đăng nhập'}</small></span>${icon('down', 16)}</button>
          ${menu === 'profile' ? `<div class="popover profile-pop">${user ? `<strong>${esc(user.name)}</strong><p>${esc(user.email)}</p><button data-action="logout">${icon('logout', 16)} Đăng xuất</button>` : `<strong>Chế độ khách</strong><p>Dữ liệu mẫu được lưu trên trình duyệt này.</p><button data-action="login">Đăng nhập</button><button data-action="register">Tạo tài khoản</button>`}</div>` : ''}</div>
        </div>
      </header>
      <main class="content">${content}</main>
    </div>
  </div>`;
}
function statCards() {
  const s = stats();
  return `<div class="stats-grid">
    ${[['layers', 'violet', 'Bộ bài tập', allQuizzes().length, 'Trong thư viện'],
      ['target', 'mint', 'Độ chính xác', s.accuracy + '%', 'Từ bài đã hoàn thành'],
      ['checks', 'peach', 'Câu đã làm', s.total, 'Trong bài đã hoàn thành']].map(([i, c, label, value, note]) => `
      <div class="stat-card"><span class="stat-icon ${c}">${icon(i, 24)}</span><div><span class="stat-label">${label}</span><strong class="stat-value">${value}</strong><small>${note}</small></div></div>`).join('')}
  </div>`;
}
function quizCard(q) {
  const answers = state.drafts[q.id] || [];
  const n = answers.filter(answered).length, total = q.questions.length;
  const color = colorClass(q);
  return `<article class="quiz-card">
    <div class="card-art ${color}"><span class="art-icon">${icon(subjectIcon(q.subject), 37)}</span><span class="art-pattern"></span><span class="art-caption">${esc(q.subject)}</span></div>
    <div class="card-body"><div class="card-meta">${esc(q.grade || 'Tự tạo')} <span>·</span> ${total} câu</div>
      <h3>${esc(q.title)}</h3><p class="card-description">${esc(q.description || 'Bộ câu hỏi tự tạo.')}</p>
      <div class="progress-label"><span>Tiến độ</span><strong>${n}/${total} câu</strong></div>
      <div class="progress-track"><span style="width:${100 * n / total}%"></span></div>
      <button class="card-open" data-quiz="${esc(q.id)}" aria-label="Mở ${esc(q.title)}">${n ? 'Tiếp tục ôn tập' : 'Bắt đầu ôn tập'} ${icon('right', 16)}</button>
    </div></article>`;
}
function activityRows(attempts, limit = 5) {
  if (!attempts.length) return `<div class="empty-state">${icon('book', 30)}<h3>Chưa có kết quả</h3><p>Hoàn thành một bài trắc nghiệm để xem tiến độ ở đây.</p><button class="secondary-btn" data-go="library">Khám phá kho bài tập</button></div>`;
  return `<div class="activity-list">${[...attempts].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, limit).map(a => {
    const q = findQuiz(a.quizId); if (!q) return '';
    return `<button class="activity-row" data-result="${esc(a.id)}"><span class="activity-icon ${colorClass(q)}">${icon(subjectIcon(q.subject), 20)}</span><span class="activity-info"><strong>${esc(q.title)}</strong><small>${esc(q.subject)} · ${dateText(a.date)}</small></span><span class="score-pill">${score(a)}/${q.questions.length} đúng</span>${icon('right', 17)}</button>`;
  }).join('')}</div>`;
}
function overview() {
  const quizzes = allQuizzes();
  const recommended = [...quizzes.filter(q => (state.drafts[q.id] || []).some(answered)), ...quizzes.filter(q => !(state.drafts[q.id] || []).some(answered))].slice(0, 3);
  const hasDraft = recommended.some(q => (state.drafts[q.id] || []).some(answered));
  return `<section class="hero"><div class="hero-copy"><div class="eyebrow">${icon('spark', 14)} KHÔNG GIAN ÔN TẬP</div>
      <h1>Ôn tập thông minh,<br>tiến bộ mỗi ngày.</h1>
      <p>Luyện trắc nghiệm, khám phá chủ đề và theo dõi tiến độ học tập.</p>
      <div class="hero-actions"><button class="primary-btn hero-btn" data-go="library">Khám phá bài tập ${icon('right', 18)}</button>
      <button class="upload-hero-btn" data-go="import">${icon('share', 18)} Tải file lên</button></div></div>
      <img class="hero-art" src="/hero.svg" alt="" aria-hidden="true"></section>
    ${statCards()}
    <section class="section-block"><div class="section-head"><div><h2>${hasDraft ? 'Tiếp tục ôn tập' : 'Bài tập gợi ý'}</h2><p>Chọn một chủ đề để bắt đầu luyện tập</p></div><button class="text-link" data-go="library">Xem tất cả ${icon('right', 17)}</button></div>
      <div class="quiz-grid">${recommended.map(quizCard).join('')}</div></section>
    <section class="section-block recent"><div class="section-head"><div><h2>Hoạt động gần đây</h2><p>Các bài bạn đã hoàn thành</p></div><button class="text-link" data-go="results">Xem kết quả ${icon('right', 17)}</button></div>
      ${activityRows(state.attempts, 3)}</section>`;
}
function libraryPage() {
  const subjects = ['Tất cả', ...new Set(allQuizzes().map(q => q.subject))];
  const needle = query.toLocaleLowerCase('vi').trim();
  const filtered = allQuizzes().filter(q => (subject === 'Tất cả' || q.subject === subject) && (!needle || [q.title, q.subject, q.description].join(' ').toLocaleLowerCase('vi').includes(needle)));
  return `<div class="page-heading"><div class="eyebrow">${icon('book', 15)} THƯ VIỆN</div><h1>Kho bài tập</h1><p>Chọn môn học và luyện tập theo chủ đề.</p></div>
    <div class="filter-row">${subjects.map(s => `<button class="filter-chip ${subject === s ? 'selected' : ''}" data-subject="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <div class="list-count">${filtered.length} bộ bài tập${needle ? ' cho “' + esc(query) + '”' : ''}</div>
    ${filtered.length ? `<div class="quiz-grid">${filtered.map(quizCard).join('')}</div>` : `<div class="empty-state"><h3>Không tìm thấy bài tập</h3><p>Thử từ khóa hoặc môn học khác.</p><button class="secondary-btn" data-action="clear-filter">Xóa bộ lọc</button></div>`}`;
}
function minePage() {
  return `<div class="page-heading heading-with-action"><div><div class="eyebrow">${icon('layers', 15)} CÁ NHÂN</div><h1>Đề của tôi</h1><p>Tạo đề, giao bằng mã và theo dõi bài nộp.</p></div><div class="heading-actions"><button class="secondary-btn" data-go="import">${icon('file', 18)} Nhập từ tệp</button><button class="primary-btn" data-action="new-quiz">${icon('plus', 18)} Tạo đề mới</button></div></div>
    ${state.custom.length ? `<div class="quiz-grid">${state.custom.map(q => {
      const pub = published.find(p => p.quizId === q.id);
      return `<div>${quizCard(q)}<div class="manage-actions">
        <button class="secondary-btn" data-publish="${esc(q.id)}">${icon('share', 16)} ${pub ? 'Chia sẻ mã' : 'Giao đề'}</button>
        <button class="mini-action" data-edit-quiz="${esc(q.id)}">${icon('edit', 16)} Sửa đề</button>
        <button class="mini-action" data-clone-quiz="${esc(q.id)}">Nhân bản</button>
        <button class="delete-link" data-delete="${esc(q.id)}" aria-label="Xóa đề">${icon('trash', 16)}</button>
      </div></div>`;
    }).join('')}</div>` : `<div class="empty-state large-empty"><span class="empty-icon">${icon('file', 30)}</span><h3>Bạn chưa có đề riêng</h3><p>Tạo đề trắc nghiệm, đúng sai hoặc trả lời ngắn rồi giao cho người khác.</p><button class="secondary-btn" data-action="new-quiz">${icon('plus', 17)} Tạo đề đầu tiên</button></div>`}
    ${published.length ? `<section class="section-block"><div class="section-head"><div><h2>Đề đã giao</h2><p>Mã tham gia và bài nộp của học viên</p></div></div>
      <div class="activity-list">${published.map(p => `<div class="published-row"><span class="activity-icon violet">${icon('file', 20)}</span><div class="activity-info"><strong>${esc(p.title || findQuiz(p.quizId)?.title || 'Đề đã giao')}</strong><small>Mã ${esc(p.code)} · ${p.count} bài nộp</small></div>
      <button class="mini-action" data-share="${esc(p.code)}">Chia sẻ</button><button class="secondary-btn" data-submissions="${esc(p.code)}">Bài nộp</button></div>`).join('')}</div></section>` : ''}`;
}
function resultsPage() {
  return `<div class="page-heading"><div class="eyebrow">${icon('chart', 15)} TIẾN ĐỘ</div><h1>Kết quả học tập</h1><p>Theo dõi các bài đã hoàn thành và xem lại đáp án.</p></div>
    ${statCards()}<section class="section-block"><div class="section-head"><div><h2>Lịch sử làm bài</h2><p>${state.attempts.length} bài đã hoàn thành</p></div></div>${activityRows(state.attempts, 1000)}</section>`;
}
function quizPage() {
  const q = findQuiz(routeId);
  if (!q) return `<div class="empty-state"><h2>Không tìm thấy bài tập</h2><button class="secondary-btn" data-go="library">Về kho bài tập</button></div>`;
  const answers = state.drafts[q.id] || [];
  const flags = state.quizFlags?.[q.id] || [];
  return examWorkspace(q, answers, flags, false);
}
function examWorkspace(q, answers, flags, assigned) {
  const count = answers.filter(answered).length;
  const visible = q.questions.map((x, i) => ({ x, i })).filter(({ i }) =>
    quizFilter === 'all' || (quizFilter === 'unanswered' ? !answered(answers[i]) : flags.includes(i)));
  return `<div class="exam-workspace">
    <header class="exam-header">
      <button class="exam-brand" data-go="${assigned ? 'join' : 'library'}"><img src="/mark.svg" alt=""><span><strong>DevAi Ôn Tập</strong><small>${esc(q.title)}</small></span></button>
      <div class="exam-header-actions"><span class="exam-count">Đã làm <strong id="quiz-count">${count}/${q.questions.length}</strong></span>
        ${assigned && activeRun.mode === 'practice' ? '' : `<span class="exam-clock">${icon('clock', 16)} <span id="${assigned ? 'time-left' : 'quiz-clock'}">00:00</span></span>`}
        <button class="exam-submit" data-action="${assigned ? 'ask-submit' : 'request-quiz-submit'}">Nộp bài</button></div>
    </header>
    <div class="exam-layout">
      <main class="exam-main">
        <div class="exam-filter-bar"><div><span class="mode-badge">${assigned && activeRun.mode !== 'practice' ? 'Thi thử' : 'Ôn tập'}</span><strong>${esc(q.subject)}</strong></div>
          <div class="exam-filters">${[['all','Tất cả'],['unanswered','Chưa làm'],['flagged','Đánh dấu']].map(([id, label]) => `<button class="${quizFilter === id ? 'selected' : ''}" data-quiz-filter="${id}">${label}</button>`).join('')}</div>
        </div>
        <div class="exam-cards">${visible.length ? visible.map(({ x, i }) => `<article class="exam-card" id="exam-question-${i}">
          <div class="exam-card-head"><div><strong>Câu ${i + 1}</strong><span>${esc(x.section || q.subject)}</span></div>
            <button class="flag-btn ${flags.includes(i) ? 'flagged' : ''}" data-flag="${i}" aria-pressed="${flags.includes(i)}">${icon('flag', 16)} Đánh dấu</button></div>
          <h2>${esc(x.text)}</h2>
          <div class="exam-options">${x.type === 'short' ? `<input class="short-answer" ${assigned ? 'data-run-short' : 'data-quiz-short'}="${i}" maxlength="250" placeholder="Nhập câu trả lời..." value="${esc(answers[i] || '')}">` :
            x.options.map((o, j) => `<button class="exam-choice ${answers[i] === j ? 'selected' : ''}" data-quiz-choice="${i}:${j}" aria-pressed="${answers[i] === j}"><span>${String.fromCharCode(65 + j)}</span><b>${esc(o)}</b></button>`).join('')}</div>
          ${assigned && activeRun.mode === 'practice' ? `<div class="practice-feedback" id="feedback-${i}">${practiceFeedbackHtml(runFeedback[i])}</div>${x.type === 'short' ? `<button class="mini-action" data-check-short="${i}">Kiểm tra đáp án</button>` : ''}` : ''}
        </article>`).join('') : '<div class="exam-card exam-empty">Không có câu hỏi phù hợp với bộ lọc.</div>'}</div>
        <div class="exam-bottom"><span>Đã làm <strong class="quiz-count-copy">${count}/${q.questions.length}</strong> câu</span><button class="exam-submit" data-action="${assigned ? 'ask-submit' : 'request-quiz-submit'}">Nộp bài ngay</button></div>
      </main>
      <aside class="quiz-sheet ${sheetOpen ? 'expanded' : ''}">
        <button class="sheet-toggle" data-action="toggle-sheet">${icon('grid', 17)} Phiếu trả lời <span class="quiz-count-copy">${count}/${q.questions.length}</span> ${icon('down', 16)}</button>
        <div class="sheet-content"><div class="sheet-heading"><strong>Phiếu trả lời</strong><small class="quiz-count-copy">${count}/${q.questions.length}</small></div>
          <div class="sheet-legend"><span><i></i> Chưa làm</span><span><i class="done"></i> Đã chọn</span><span><i class="marked"></i> Đánh dấu</span></div>
          <div class="sheet-grid">${q.questions.map((_, i) => `<button data-jump="${i}" class="sheet-number ${answered(answers[i]) ? 'done' : ''} ${flags.includes(i) ? 'marked' : ''}">${i + 1}</button>`).join('')}</div>
          <div class="sheet-stats"><div><strong id="sheet-done">${count}</strong><span>Đã làm</span></div><div><strong id="sheet-empty">${q.questions.length - count}</strong><span>Chưa làm</span></div><div><strong id="sheet-flag">${flags.length}</strong><span>Đánh dấu</span></div></div>
          <button class="exam-submit sheet-submit" data-action="${assigned ? 'ask-submit' : 'request-quiz-submit'}">Nộp bài</button>
          <button class="sheet-back" data-go="${assigned ? 'join' : 'library'}">${icon('left', 16)} Quay lại chọn đề</button>
        </div>
      </aside>
    </div>
  </div>`;
}
function resultPage() {
  const a = state.attempts.find(x => x.id === routeId), q = a && findQuiz(a.quizId);
  if (!a || !q) return `<div class="empty-state"><h2>Không tìm thấy kết quả</h2><button class="secondary-btn" data-go="results">Về lịch sử</button></div>`;
  const correct = score(a);
  return `<button class="back-link" data-go="results">${icon('left', 17)} Kết quả học tập</button>
    <div class="page-heading"><div class="eyebrow">${icon('checks', 15)} KẾT QUẢ</div><h1>${esc(q.title)}</h1><p>Hoàn thành ngày ${dateText(a.date)}</p></div>
    <div class="result-summary"><span class="stat-icon mint">${icon('target', 28)}</span><div><strong>${correct} / ${q.questions.length} câu đúng</strong><p>Độ chính xác ${Math.round(100 * correct / q.questions.length)}%</p></div></div>
    <section class="section-block"><div class="section-head"><div><h2>Xem lại đáp án</h2><p>Đối chiếu lựa chọn và lời giải.</p></div></div>
      <div class="review-list">${q.questions.map((x, i) => `<article class="work-panel review-item"><span class="review-status ${isCorrect(x, a.answers[i]) ? 'right' : 'wrong'}">${isCorrect(x, a.answers[i]) ? 'Đúng' : 'Sai'}</span><h3>Câu ${i + 1}. ${esc(x.text)}</h3><p>Bạn trả lời: ${esc(answerText(x, a.answers[i]))}</p><p>Đáp án: <strong>${esc(correctText(x))}</strong></p><p class="explanation">${esc(x.explanation || 'Đáp án đúng được đánh dấu ở trên.')}</p></article>`).join('')}</div></section>
    <button class="primary-btn" data-quiz="${esc(q.id)}">Làm lại bài ${icon('right', 17)}</button>`;
}
function newEditor() {
  return { title: '', subject: 'Toán học', description: '', minutes: 15, questions: [newQuestion()] };
}
function newQuestion() { return { type: 'single', text: '', options: ['', '', '', ''], correct: -1, answer: '', explanation: '' }; }
function editorIssue(q) {
  if (!String(q.text || '').trim()) return 'Thiếu nội dung câu hỏi';
  if (q.type === 'short') {
    if (!String(q.answer || '').trim()) return 'Thiếu đáp án mẫu';
  } else {
    const options = q.type === 'boolean' ? ['Đúng', 'Sai'] : (q.options || []);
    if (options.length < 2 || options.some(o => !String(o || '').trim())) return 'Thiếu nội dung lựa chọn';
    if (new Set(options.map(normalized)).size !== options.length) return 'Có lựa chọn bị trùng';
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= options.length) return 'Chưa chọn đáp án đúng';
  }
  if (q.source === 'suggested') return 'Cần xác nhận đáp án gợi ý';
  return '';
}
function editorIndexHtml() {
  const issues = editor.questions.map(editorIssue), ok = issues.filter(x => !x).length;
  return `<div class="editor-index-head"><strong>Kiểm tra câu hỏi</strong><span>${ok}/${issues.length} hoàn chỉnh</span></div>
    <div class="editor-index-filters">${[['all','Tất cả'],['issues','Cần sửa'],['ok','Đã ổn']].map(([id, label]) => `<button type="button" class="${editorFilter === id ? 'selected' : ''}" data-editor-filter="${id}">${label}</button>`).join('')}</div>
    <div class="editor-index-grid">${issues.map((issue, i) => {
      if ((editorFilter === 'issues' && !issue) || (editorFilter === 'ok' && issue)) return '';
      return `<button type="button" class="editor-index-number ${issue ? 'needs-review' : 'is-ok'}" data-editor-jump="${i}" title="${esc(issue || 'Đã hoàn chỉnh')}" aria-label="Câu ${i + 1}: ${esc(issue || 'Đã hoàn chỉnh')}">${i + 1}<b>${issue ? '!' : '✓'}</b></button>`;
    }).join('') || '<small>Không có câu phù hợp.</small>'}</div>
    <p class="editor-index-hint"><span>✓</span> Đã ổn <span>!</span> Cần kiểm tra</p>`;
}
function editorStatusHtml(q) {
  const issue = editorIssue(q);
  return `<span class="validation-dot">${issue ? '!' : '✓'}</span> ${esc(issue || 'Câu hỏi đã hoàn chỉnh')}
    ${q.source === 'suggested' ? '<button type="button" class="mini-action" data-confirm-suggestion>Đã kiểm tra đáp án</button>' : ''}`;
}
function updateEditorValidation() {
  if (!editor || route !== 'create') return;
  const index = $('.editor-index-body'); if (index) index.innerHTML = editorIndexHtml();
  document.querySelectorAll('[data-editor-status]').forEach(el => {
    const q = editor.questions[Number(el.dataset.editorStatus)]; if (!q) return;
    el.classList.toggle('needs-review', !!editorIssue(q)); el.innerHTML = editorStatusHtml(q);
  });
}
function editorPage() {
  return `<button class="back-link" data-action="cancel-editor">${icon('left', 17)} Đề của tôi</button>
    <div class="page-heading"><div class="eyebrow">${icon('file', 15)} ${editorId ? 'SỬA ĐỀ' : 'TẠO ĐỀ'}</div><h1>${editorId ? 'Sửa đề trắc nghiệm' : 'Tạo đề trắc nghiệm'}</h1><p>Nhập thông tin và chọn đáp án đúng cho từng câu hỏi.</p></div>
    ${editorId && published.some(p => p.quizId === editorId) ? '<p class="version-note">Đề này đã được giao. Bản sửa sẽ được lưu riêng, mã đề và kết quả cũ được giữ nguyên.</p>' : ''}
    <form id="editor-form" novalidate><div class="work-panel editor-details">
      <label>Tên đề<input required maxlength="100" data-edit="title" value="${esc(editor.title)}" placeholder="Ví dụ: Ôn tập chương 1"></label>
      <label>Môn học<select data-edit="subject">${['Toán học','Vật lý','Tiếng Anh','Hóa học','Sinh học','Ngữ văn','Khác'].map(s => `<option ${s === editor.subject ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>Thời gian làm bài (phút)<input type="number" min="1" max="180" required data-edit="minutes" value="${esc(editor.minutes || 15)}"></label>
      <label>Mô tả<textarea data-edit="description" maxlength="250" placeholder="Nội dung ôn tập...">${esc(editor.description)}</textarea></label>
    </div>
    <div class="editor-layout"><div class="editor-questions">${editor.questions.map((q, i) => `<div class="work-panel editor-question" id="edit-question-${i}">
      <div class="editor-q-head"><h2>Câu ${i + 1}</h2><button type="button" class="delete-link" data-remove-question="${i}" ${editor.questions.length === 1 ? 'disabled' : ''}>${icon('trash', 16)} Xóa</button></div>
      <div class="editor-validation ${editorIssue(q) ? 'needs-review' : ''}" data-editor-status="${i}">${editorStatusHtml(q)}</div>
      ${q.source ? `<p class="import-status ${q.source === 'missing' ? 'needs-review' : ''}">${({ key: 'Đã đọc từ bảng đáp án', marked: 'Đã nhận diện dấu đáp án', suggested: 'Đáp án được gợi ý tự động, hãy kiểm tra', missing: 'Chưa xác định đáp án, hãy chọn trước khi lưu', manual: 'Đã chọn đáp án' })[q.source] || ''}</p>` : ''}
      <label>Dạng câu hỏi<select data-type-q="${i}">${[['single','Trắc nghiệm một đáp án'],['boolean','Đúng / Sai'],['short','Trả lời ngắn']].map(([v, label]) => `<option value="${v}" ${(q.type || 'single') === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <label>Nội dung câu hỏi<input required maxlength="500" data-edit-q="${i}" data-field="text" value="${esc(q.text)}" placeholder="Nhập câu hỏi"></label>
      <label>Nhóm / bài học (tùy chọn)<input maxlength="100" data-edit-q="${i}" data-field="section" value="${esc(q.section)}" placeholder="Ví dụ: Bài 11"></label>
      ${q.type === 'short' ? `<label>Đáp án mẫu<input required maxlength="250" data-edit-q="${i}" data-field="answer" value="${esc(q.answer || '')}" placeholder="Nhập đáp án đúng"></label>` : `
      <p class="field-hint">Chọn vòng tròn bên cạnh đáp án đúng.</p>
      ${(q.type === 'boolean' ? ['Đúng', 'Sai'] : q.options).map((o, j) => `<div class="edit-option"><input type="radio" name="correct-${i}" aria-label="Đáp án ${j + 1} đúng" data-correct="${i}" value="${j}" ${q.correct === j ? 'checked' : ''}><span>${String.fromCharCode(65 + j)}.</span>${q.type === 'boolean' ? `<span>${o}</span>` : `<input required maxlength="250" aria-label="Nội dung đáp án ${j + 1}" data-edit-q="${i}" data-field="option" data-option="${j}" value="${esc(o)}" placeholder="Đáp án ${j + 1}">`}</div>`).join('')}`}
      <label>Giải thích (tùy chọn)<input maxlength="500" data-edit-q="${i}" data-field="explanation" value="${esc(q.explanation)}" placeholder="Vì sao đáp án này đúng?"></label>
      ${q.type === 'single' && q.options.length < 4 ? `<button type="button" class="mini-action" data-add-option="${i}">${icon('plus', 15)} Thêm lựa chọn</button>` : ''}
    </div>`).join('')}
    <div class="editor-actions"><button type="button" class="secondary-btn" data-action="add-question">${icon('plus', 17)} Thêm câu hỏi</button><button class="primary-btn" type="submit">${icon('check', 17)} ${editorId ? 'Lưu thay đổi' : 'Lưu đề'}</button></div></div>
    <aside class="editor-index"><div class="editor-index-body">${editorIndexHtml()}</div></aside></div></form>`;
}
function authPage() {
  const register = route === 'register';
  return `<div class="auth-page"><section class="auth-card">
    <div class="auth-brand"><img src="/mark.svg" alt=""><strong>Dev<span>Ai</span></strong></div>
    <h1>${register ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
    <p>${register ? 'Tạo tài khoản để lưu đề và giao bài cho học viên.' : 'Đăng nhập để quản lý đề và theo dõi bài nộp.'}</p>
    <div class="auth-tabs"><button class="${!register ? 'selected' : ''}" data-go="login">Đăng nhập</button><button class="${register ? 'selected' : ''}" data-go="register">Tạo tài khoản</button></div>
    <form id="auth-form" class="auth-form">
      ${register ? '<label>Tên hiển thị<input name="name" required minlength="2" maxlength="60" autocomplete="name" placeholder="Tên của bạn"></label>' : ''}
      <label>Email<input name="email" type="email" required autocomplete="email" placeholder="ban@example.com"></label>
      <label>Mật khẩu<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="Ít nhất 8 ký tự"></label>
      <p class="form-error" role="alert"></p><button type="submit" class="primary-btn">${register ? 'Tạo tài khoản' : 'Đăng nhập'} ${icon('right', 17)}</button>
    </form>
    ${pendingPublish ? '<p class="modal-note">Đề đang chọn sẽ được chép vào tài khoản để giao cho học viên.</p>' : '<p class="modal-note">Bạn vẫn có thể ôn tập ở chế độ khách.</p>'}
  </section></div>`;
}
function importPage() {
  const count = importText ? parseQuestions(importText, library).length : 0;
  return `<button class="back-link" data-go="mine">${icon('left', 17)} Đề của tôi</button>
    <div class="page-heading"><div class="eyebrow">${icon('file', 15)} NHẬP ĐỀ</div><h1>Tải file lên</h1><p>Tải đề lên để nhận dạng câu hỏi và đáp án, sau đó xem lại trước khi lưu.</p></div>
    <section class="work-panel import-panel">
      <div class="drop-zone" id="drop-zone"><span class="stat-icon violet">${icon('share', 24)}</span>
        <strong>${importBusy ? 'Đang đọc và nhận dạng tệp...' : 'Kéo thả file vào đây'}</strong>
        <span>Word (.docx), PDF, TXT, PNG, JPG, WebP · Tối đa 12 MB</span>
        <button class="primary-btn file-pick-btn" data-action="choose-file" ${importBusy ? 'disabled' : ''}>${icon('share', 18)} Chọn file từ máy</button>
        <input id="import-file" type="file" hidden accept=".docx,.pdf,.txt,.md,.png,.jpg,.jpeg,.webp" ${importBusy ? 'disabled' : ''}>
      </div>
      ${importBusy ? '<div class="import-wait"><span class="spinner"></span> OCR có thể mất một lúc với tệp ảnh.</div>' : ''}
      ${importError ? `<p class="form-error" role="alert">${esc(importError)}</p>` : ''}
      ${importNotes.map(n => `<p class="import-status needs-review">${esc(n)}</p>`).join('')}
      <label>Văn bản nhận dạng <small>${esc(importName || 'Bạn cũng có thể dán văn bản trực tiếp.')}</small>
        <textarea id="import-text" rows="12" maxlength="200000" placeholder="Câu 1. 2 + 3 bằng bao nhiêu?&#10;A. 4&#10;B. 5&#10;Đáp án: B">${esc(importText)}</textarea>
      </label>
        <div class="import-footer"><span>Nhận diện ${count} câu hỏi</span><button class="primary-btn" data-action="parse-import" ${!count || importBusy ? 'disabled' : ''}>Tách câu hỏi ${icon('right', 17)}</button></div>
    </section>
    <p class="import-hint">Định dạng dễ nhận diện gồm “Câu 1.”, các lựa chọn “A. / B. / C. / D.” và “Đáp án: B” hoặc bảng đáp án “1.B 2.C”. Câu chưa có đáp án sẽ được đánh dấu để bạn kiểm tra.</p>`;
}
function joinPage() {
  if (joinPreview) {
    const { code, exam } = joinPreview;
    return `<div class="setup-workspace"><header class="exam-header"><button class="exam-brand" data-action="change-code"><img src="/mark.svg" alt=""><span><strong>DevAi Ôn Tập</strong><small>Thiết lập bài làm</small></span></button></header>
      <div class="join-setup"><div class="join-hero"><span>${icon('file', 16)} Đề ${esc(code)}</span>
      <h1>${esc(exam.title)}</h1><p>${esc(exam.description || `${exam.total} câu hỏi · ${exam.subject}`)}</p></div>
      <form id="start-run-form" class="join-setup-form ${joinPreview.recovering ? 'recovering' : ''}">
        ${joinPreview.recovering ? '<p class="version-note">Hãy kiểm tra đúng tên đề. DevAi sẽ tạo lượt mới, bắt đầu lại thời gian và khôi phục đáp án theo thứ tự câu cũ.</p>' : ''}
        <label>Họ và tên thí sinh<input name="name" required minlength="2" maxlength="60" value="${esc(user?.name || '')}" placeholder="Nhập họ tên của bạn"></label>
        <fieldset><legend>Chọn phạm vi ôn tập</legend><div class="scope-options">
          ${[{ name: '', count: exam.total }, ...exam.sections].map((s, i) => `<label><input type="radio" name="scope" value="${esc(s.name)}" ${i === 0 ? 'checked' : ''}><strong>${esc(s.name || 'Tất cả')}</strong><small>${s.count} câu</small></label>`).join('')}
        </div></fieldset>
        <fieldset><legend>Chọn chế độ làm bài</legend><div class="mode-options">
          <label><input type="radio" name="mode" value="exam" checked><strong>Thi thử</strong><small>Đếm giờ, chấm điểm sau khi nộp.</small></label>
          <label><input type="radio" name="mode" value="practice"><strong>Luyện tập</strong><small>Kiểm tra đúng sai ngay, không giới hạn giờ.</small></label>
        </div></fieldset>
        <div class="setup-settings"><label><input type="checkbox" name="shuffleQuestions"> Đảo thứ tự câu hỏi</label>
          <label><input type="checkbox" name="shuffleOptions"> Đảo thứ tự đáp án</label>
          <label>Thời gian (phút)<select name="minutes">${[...new Set([exam.minutes, ...[5, 10, 15, 20, 30, 45, 60, 90, 120].filter(n => n < exam.minutes)])].sort((a,b) => a-b).map(n => `<option value="${n}" ${n === exam.minutes ? 'selected' : ''}>${n} phút</option>`).join('')}</select></label></div>
        <p class="form-error" role="alert"></p><div class="quiz-controls"><button class="primary-btn" type="submit">Bắt đầu làm bài ${icon('right', 17)}</button>
        <button class="secondary-btn" type="button" data-action="change-code">Đổi mã đề</button></div>
      </form></div></div>`;
  }
  return `<div class="page-heading"><div class="eyebrow">${icon('key', 15)} THAM GIA</div><h1>Vào làm bài</h1><p>Nhập mã được người giao đề gửi để bắt đầu.</p></div>
    <form id="join-form" class="work-panel join-panel">
      <span class="stat-icon violet">${icon('key', 24)}</span>
      <label>Mã đề<input name="code" required minlength="8" maxlength="8" pattern="[A-Za-z0-9]{8}" value="${esc(routeId.toUpperCase())}" placeholder="Ví dụ: A1B2C3D4" class="code-input"></label>
      <p class="form-error" role="alert"></p><button type="submit" class="primary-btn">Xem thông tin đề ${icon('right', 17)}</button>
    </form>`;
}
function takePage() {
  if (!activeRun || activeRun.id !== routeId) {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem('devai-run-' + routeId)); } catch {}
    if (detailMissing && Array.isArray(saved) && saved.some(answered)) return `<div class="page-heading"><h1>Khôi phục bài làm</h1>
      <p>Máy chủ không còn tìm thấy lượt cũ. Nhập lại mã đề và tên để tạo lượt mới, sau đó kiểm tra các đáp án đã khôi phục.</p></div>
      <form id="recover-run-form" class="work-panel join-panel"><label>Mã đề<input name="code" required minlength="8" maxlength="8" placeholder="Mã đề 8 ký tự"></label>
      <p class="form-error" role="alert"></p><button class="primary-btn" type="submit">Xem lại đề</button></form>`;
    return detailPlaceholder();
  }
  return examWorkspace(activeRun.exam, runAnswers, runFlags, true);
}
function practiceFeedbackHtml(feedback) {
  if (!feedback) return '';
  return `<p class="${feedback.correct ? 'feedback-correct' : 'feedback-wrong'}">${feedback.correct ? '✓ Chính xác' : 'Đáp án đúng'} · ${esc(feedback.answer)}${feedback.explanation ? ' · ' + esc(feedback.explanation) : ''}</p>`;
}
async function checkRunAnswer(i) {
  if (!activeRun || activeRun.mode !== 'practice' || !answered(runAnswers[i])) return;
  const answer = runAnswers[i];
  try {
    const feedback = await api('runs/' + activeRun.id + '/check', 'POST', { index: i, answer });
    if (runAnswers[i] !== answer) return;
    runFeedback[i] = feedback;
    const el = $('#feedback-' + i); if (el) el.innerHTML = practiceFeedbackHtml(feedback);
  } catch (e) { toast('Chưa kiểm tra được đáp án. ' + e.message); }
}
function receiptPage() {
  if (!activeReceipt || activeReceipt.id !== routeId) return detailPlaceholder();
  const r = activeReceipt, exam = r.exam;
  return `<div class="page-heading"><div class="eyebrow">${icon('checks', 15)} KẾT QUẢ BÀI NỘP</div><h1>${esc(exam.title)}</h1>
    <p>${esc(r.name)} · ${dateText(r.created)}</p></div>
    <div class="result-summary"><span class="stat-icon mint">${icon('target', 28)}</span><div><strong>${r.correct} / ${exam.questions.length} câu đúng</strong><p>Điểm ${(10 * r.correct / exam.questions.length).toFixed(1)} / 10</p></div></div>
    <section class="section-block"><div class="section-head"><h2>Chi tiết đáp án</h2></div><div class="review-list">
    ${exam.questions.map((q, i) => `<article class="work-panel review-item"><span class="review-status ${isCorrect(q, r.answers[i]) ? 'right' : 'wrong'}">${isCorrect(q, r.answers[i]) ? 'Đúng' : 'Sai'}</span>
      <h3>Câu ${i + 1}. ${esc(q.text)}</h3><p>Đã trả lời: ${esc(answerText(q, r.answers[i]))}</p><p>Đáp án: <strong>${esc(correctText(q))}</strong></p>
      ${q.explanation ? `<p class="explanation">${esc(q.explanation)}</p>` : ''}</article>`).join('')}</div></section>
    <button class="secondary-btn" data-go="join">Về trang vào làm bài</button>`;
}
function submissionsPage() {
  if (!submissionList || submissionList.code !== routeId) return detailPlaceholder();
  const s = submissionList;
  return `<button class="back-link" data-go="mine">${icon('left', 17)} Đề của tôi</button>
    <div class="page-heading"><div class="eyebrow">${icon('file', 15)} BÀI NỘP</div><h1>${esc(s.title)}</h1><p>Mã ${esc(s.code)} · ${s.submissions.length} bài nộp</p></div>
    <button class="secondary-btn" data-share="${esc(s.code)}">${icon('share', 16)} Chia sẻ mã</button>
    <button class="secondary-btn" data-action="refresh-submissions">Làm mới</button>
    <section class="section-block"><div class="activity-list">${s.submissions.length ? s.submissions.map(a => `<button class="activity-row" data-receipt="${esc(a.id)}">
      <span class="activity-icon violet">${icon('file', 20)}</span><span class="activity-info"><strong>${esc(a.name)}</strong><small>${dateText(a.created)}</small></span>
      <span class="score-pill">${a.correct}/${s.total} đúng</span>${icon('right', 17)}</button>`).join('') : '<div class="empty-state"><h3>Chưa có bài nộp</h3><p>Gửi mã đề để học viên tham gia.</p></div>'}</div></section>`;
}
function detailPlaceholder() {
  return detailError ? `<div class="empty-state"><h3>Không mở được nội dung</h3><p>${esc(detailError)}</p><button class="secondary-btn" data-go="mine">Về DevAi</button></div>` : '<div class="empty-state">Đang tải...</div>';
}
async function refreshPublished() {
  if (!user) { published = []; return; }
  try { published = (await api('exams')).exams; } catch { published = []; }
}
async function loadDetail(kind, id) {
  if (!id || (kind === 'take' && activeRun?.id === id) || (kind === 'receipt' && activeReceipt?.id === id) ||
      (kind === 'submissions' && submissionList?.code === id)) return;
  const key = kind + '/' + id;
  if (loadingDetail === key) return;
  loadingDetail = key; detailError = ''; detailMissing = false;
  try {
    if (kind === 'take') {
      const { run } = await api('runs/' + id);
      if (run.submissionId) { if (route === kind && routeId === id) goto('receipt', run.submissionId); return; }
      activeRun = run; runFeedback = {};
      try { runFlags = JSON.parse(sessionStorage.getItem('devai-flags-' + id)) || []; } catch { runFlags = []; }
      try { runAnswers = JSON.parse(sessionStorage.getItem('devai-run-' + id)) || run.answers || []; } catch { runAnswers = run.answers || []; }
    } else if (kind === 'receipt') activeReceipt = (await api('receipts/' + id)).receipt;
    else submissionList = { ...(await api('exams/' + id + '/submissions')), code: id };
  } catch (e) { detailError = e.message; detailMissing = e.status === 404; }
  finally { if (loadingDetail === key) loadingDetail = ''; if (route === kind && routeId === id) { render(); updateClock(); } }
}
function saveRun() {
  if (activeRun) {
    const id = activeRun.id, answers = [...runAnswers];
    sessionStorage.setItem('devai-run-' + id, JSON.stringify(answers));
    clearTimeout(runSaveTimer);
    runSaveTimer = setTimeout(() => queueRunSave(id, answers), 250);
  }
  refreshQuizUI();
  const p = $('#run-progress');
  if (p && activeRun) p.textContent = `${runAnswers.filter(answered).length}/${activeRun.exam.questions.length} câu đã trả lời`;
}
function queueRunSave(id, answers) {
  runSaveQueue = runSaveQueue.then(() => api('runs/' + id + '/answers', 'PUT', { answers })).catch(() => null);
}
let retryAt = 0;
function updateClock() {
  if (route !== 'take' || !activeRun || activeRun.id !== routeId || !activeRun.deadline) return;
  const remaining = Math.max(0, Math.ceil((activeRun.deadline - Date.now()) / 1000));
  const clock = $('#time-left');
  if (clock) clock.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  if (!remaining && !submitting && Date.now() > retryAt) submitRun();
}
async function submitRun() {
  if (!activeRun || submitting) return;
  submitting = true; closeModal();
  try {
    clearTimeout(runSaveTimer);
    queueRunSave(activeRun.id, [...runAnswers]);
    await runSaveQueue;
    const { receipt } = await api('runs/' + activeRun.id + '/submit', 'POST', { answers: runAnswers });
    sessionStorage.removeItem('devai-run-' + activeRun.id);
    sessionStorage.removeItem('devai-flags-' + activeRun.id);
    activeReceipt = receipt; goto('receipt', receipt.id); toast('Đã nộp bài.');
    await refreshPublished();
  } catch (e) {
    retryAt = Date.now() + 10000;
    if (e.status === 404) { activeRun = null; detailError = e.message; detailMissing = true; render(); }
    else toast('Chưa nộp được bài. ' + e.message);
  }
  finally { submitting = false; }
}
setInterval(updateClock, 1000);
async function publishQuiz(q) {
  const { code } = await api('exams', 'POST', { quiz: q });
  await refreshPublished(); shareCode = code; return code;
}
function render() {
  let page;
  switch (route) {
    case 'library': page = libraryPage(); break;
    case 'mine': page = minePage(); break;
    case 'results': page = resultsPage(); break;
    case 'quiz': page = quizPage(); break;
    case 'result': page = resultPage(); break;
    case 'create': page = editorPage(); break;
    case 'join': page = joinPage(); break;
    case 'take': page = takePage(); break;
    case 'receipt': page = receiptPage(); break;
    case 'submissions': page = submissionsPage(); break;
    case 'login': case 'register': page = authPage(); break;
    case 'import': page = importPage(); break;
    default: page = overview();
  }
  app.innerHTML = (route === 'quiz' && findQuiz(routeId)) || (route === 'take' && activeRun?.id === routeId) || (route === 'join' && joinPreview) ? page : shell(page);
  renderModal();
  updateQuizClock();
  updateClock();
}
function renderModal() {
  if (!modal) { overlay.innerHTML = ''; document.body.classList.remove('modal-open'); return; }
  let content = '';
  if (modal === 'auth') {
    const register = authMode === 'register';
    content = `<div class="modal-heading"><span class="modal-mark"><img src="/mark.svg" alt=""></span><h2>${register ? 'Tạo tài khoản DevAi' : 'Đăng nhập DevAi'}</h2><p>Lưu đề và tiến độ học tập vào tài khoản của bạn.</p></div>
      <div class="auth-tabs"><button class="${!register ? 'selected' : ''}" data-action="auth-login">Đăng nhập</button><button class="${register ? 'selected' : ''}" data-action="auth-register">Tạo tài khoản</button></div>
      <form id="auth-form" class="auth-form">
        ${register ? '<label>Tên hiển thị<input name="name" required minlength="2" maxlength="60" autocomplete="name" placeholder="Tên của bạn"></label>' : ''}
        <label>Email<input name="email" type="email" required autocomplete="email" placeholder="ban@example.com"></label>
        <label>Mật khẩu<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="Ít nhất 8 ký tự"></label>
        <p class="form-error" role="alert"></p><button type="submit" class="primary-btn">${register ? 'Tạo tài khoản' : 'Đăng nhập'} ${icon('right', 17)}</button>
      </form><p class="modal-note">${pendingPublish ? 'Đề bạn chọn sẽ được chép vào tài khoản để giao cho học viên.' : 'Tài khoản mới có tiến độ riêng. Dữ liệu mẫu của khách được giữ trên trình duyệt.'}</p>`;
  } else if (modal === 'help') {
    content = `<div class="modal-heading"><span class="stat-icon violet">${icon('help', 24)}</span><h2>Trung tâm trợ giúp</h2><p>Hướng dẫn nhanh cho DevAi</p></div>
      <div class="help-content"><p><strong>Ôn tập</strong> Mở Kho bài tập, chọn một chủ đề và trả lời từng câu hỏi. Tiến độ được lưu khi bạn chọn đáp án.</p>
      <p><strong>Tạo và giao đề</strong> Vào Đề của tôi, chọn Tạo đề mới, đặt thời gian và thêm câu hỏi. Đăng nhập rồi chọn Giao đề để lấy mã. Học viên nhập mã ở Vào làm bài. Xem điểm tại Bài nộp.</p>
      <p><strong>Tài khoản</strong> Đăng nhập để lưu tiến độ trên máy chủ DevAi. Chế độ khách lưu trên trình duyệt này.</p></div>
      <button class="primary-btn" data-action="close-modal">Đã hiểu</button>`;
  } else if (modal === 'delete') {
    content = `<div class="modal-heading"><h2>Xóa đề này?</h2><p>Đề và lịch sử ôn tập liên quan sẽ được xóa khỏi tài khoản hiện tại. Bản đã giao vẫn được giữ.</p></div>
      <div class="quiz-controls"><button class="secondary-btn" data-action="close-modal">Hủy</button><button class="danger-btn" data-action="confirm-delete">Xóa đề</button></div>`;
  } else if (modal === 'share') {
    content = `<div class="modal-heading"><span class="stat-icon violet">${icon('share', 24)}</span><h2>Chia sẻ đề</h2><p>Gửi mã hoặc liên kết này cho học viên.</p></div>
      <div class="share-code">${esc(shareCode)}</div><label>Liên kết tham gia<input readonly value="${esc(location.origin + '/#join/' + shareCode)}"></label>
      <div class="quiz-controls"><button class="secondary-btn" data-action="copy-code">Sao chép mã</button><button class="primary-btn" data-action="copy-link">Sao chép liên kết</button></div>`;
  } else if (modal === 'submit-run') {
    content = `<div class="modal-heading"><h2>Nộp bài?</h2><p>Bạn đã trả lời ${runAnswers.filter(answered).length}/${activeRun?.exam.questions.length || 0} câu. Sau khi nộp sẽ xem được kết quả.</p></div>
      <div class="quiz-controls"><button class="secondary-btn" data-action="close-modal">Làm tiếp</button><button class="primary-btn" data-action="confirm-submit">Nộp bài</button></div>`;
  } else if (modal === 'practice-submit') {
    const q = findQuiz(routeId), count = (state.drafts[routeId] || []).filter(answered).length;
    content = `<div class="modal-heading"><h2>Xác nhận nộp bài</h2><p>Bạn đã làm ${count}/${q?.questions.length || 0} câu.
      ${q && count < q.questions.length ? ' Các câu bỏ trống sẽ không được tính điểm.' : ' Bạn có thể xem điểm và đáp án sau khi nộp.'}</p></div>
      <div class="quiz-controls"><button class="secondary-btn" data-action="close-modal">Làm tiếp</button><button class="primary-btn" data-action="finish-quiz">Xác nhận nộp</button></div>`;
  }
  overlay.innerHTML = `<div class="modal-backdrop" data-action="backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="Hộp thoại DevAi"><button class="modal-close icon-btn" data-action="close-modal" aria-label="Đóng">${icon('close', 19)}</button>${content}</section></div>`;
  document.body.classList.add('modal-open');
}
let deleteId = '';
function openAuth(mode) { menu = ''; authMode = mode; goto(mode); }
function closeModal() { if (modal === 'auth') pendingPublish = null; modal = ''; renderModal(); }
function startQuiz(id) { goto('quiz', id); }
async function importFile(file) {
  if (!file || importBusy) return;
  importError = ''; importNotes = [];
  if (file.size > 12 * 1024 * 1024) { importError = 'Tệp vượt quá 12 MB.'; render(); return; }
  if (!/\.(docx|pdf|txt|md|png|jpe?g|webp)$/i.test(file.name)) {
    importError = 'Vui lòng chọn Word DOCX, PDF, TXT hoặc ảnh PNG, JPG, WebP.'; render(); return;
  }
  importBusy = true; importName = file.name; render();
  try {
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(new Error('Không đọc được tệp.'));
      reader.readAsDataURL(file);
    });
    const result = await api('import', 'POST', { name: file.name, base64 });
    importText = result.text; importNotes = result.notes;
    if (!importText.trim()) importError = 'Không tìm thấy chữ trong tệp. Hãy thử bản rõ hơn hoặc dán văn bản.';
    else if (!parseQuestions(importText, library).length) importNotes.push('Chưa tách được câu hỏi. Hãy chỉnh văn bản theo mẫu bên dưới.');
    saveImportDraft();
  } catch (err) { importError = err.message || 'Không đọc được tệp.'; }
  finally { importBusy = false; if (route === 'import') render(); }
}
function beginImportedEditor() {
  const questions = parseQuestions(importText, library);
  if (!questions.length) { toast('Chưa nhận diện được câu hỏi.'); return; }
  editor = { ...newEditor(), title: importName.replace(/\.[^.]+$/, '') || 'Đề nhập từ tệp', subject: 'Khác', questions };
  editorId = ''; editorFilter = 'all'; goto('create');
}
function finishQuiz() {
  const q = findQuiz(routeId), answers = state.drafts[routeId] || [];
  if (!q) return;
  const id = uid();
  state.attempts.push({ id, quizId: q.id, answers: q.questions.map((_, i) => answered(answers[i]) ? answers[i] : null), date: new Date().toISOString() });
  delete state.drafts[q.id]; if (state.quizFlags) delete state.quizFlags[q.id];
  sessionStorage.removeItem('devai-started-' + q.id);
  closeModal(); save(); goto('result', id); toast('Đã nộp bài và lưu kết quả.');
}
function updateQuizClock() {
  const el = $('#quiz-clock');
  if (!el || route !== 'quiz') return;
  const s = Math.max(0, Math.floor((Date.now() - quizStarted) / 1000));
  el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
setInterval(updateQuizClock, 1000);
function refreshQuizUI() {
  const assigned = route === 'take', q = assigned ? activeRun?.exam : findQuiz(routeId);
  if (!q || !['quiz', 'take'].includes(route)) return;
  const a = assigned ? runAnswers : state.drafts[q.id] || [], flags = assigned ? runFlags : state.quizFlags?.[q.id] || [];
  const count = a.filter(answered).length, total = q.questions.length;
  const top = $('#quiz-count'); if (top) top.textContent = count + '/' + total;
  document.querySelectorAll('.quiz-count-copy').forEach(el => el.textContent = count + '/' + total);
  if ($('#sheet-done')) $('#sheet-done').textContent = count;
  if ($('#sheet-empty')) $('#sheet-empty').textContent = total - count;
  if ($('#sheet-flag')) $('#sheet-flag').textContent = flags.length;
  document.querySelectorAll('[data-quiz-choice]').forEach(el => {
    const [i, j] = el.dataset.quizChoice.split(':').map(Number), selected = a[i] === j;
    el.classList.toggle('selected', selected); el.setAttribute('aria-pressed', String(selected));
  });
  document.querySelectorAll('[data-flag]').forEach(el => {
    const marked = flags.includes(Number(el.dataset.flag));
    el.classList.toggle('flagged', marked); el.setAttribute('aria-pressed', String(marked));
  });
  document.querySelectorAll('[data-jump]').forEach(el => {
    const i = Number(el.dataset.jump);
    el.classList.toggle('done', answered(a[i])); el.classList.toggle('marked', flags.includes(i));
  });
}
document.addEventListener('click', async e => {
  const el = e.target.closest('button, [data-action="backdrop"], [data-action="close-mobile"]');
  if (!el) {
    if (menu && !e.target.closest('.menu-wrap')) { menu = ''; render(); }
    return;
  }
  if (el.disabled) return;
  if (el.dataset.go) { query = ''; goto(el.dataset.go); return; }
  if (el.dataset.editorFilter) { editorFilter = el.dataset.editorFilter; updateEditorValidation(); return; }
  if (el.dataset.editorJump != null) {
    $('#edit-question-' + el.dataset.editorJump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
  }
  if (el.dataset.confirmSuggestion != null) {
    const i = Number(el.closest('[data-editor-status]').dataset.editorStatus);
    editor.questions[i].source = 'manual'; updateEditorValidation(); return;
  }
  if (el.dataset.addOption != null) {
    const q = editor.questions[Number(el.dataset.addOption)];
    if (q.options.length < 4) { q.options.push(''); render(); }
    return;
  }
  if (el.dataset.quizChoice != null && route === 'take' && activeRun) {
    const [i, j] = el.dataset.quizChoice.split(':').map(Number);
    runAnswers[i] = j; delete runFeedback[i];
    const feedback = $('#feedback-' + i); if (feedback) feedback.innerHTML = '';
    saveRun(); if (activeRun.mode === 'practice') await checkRunAnswer(i); return;
  }
  if (el.dataset.checkShort != null) { await checkRunAnswer(Number(el.dataset.checkShort)); return; }
  if (el.dataset.quizChoice != null && route === 'quiz') {
    const [i, j] = el.dataset.quizChoice.split(':').map(Number), q = findQuiz(routeId);
    const a = state.drafts[q.id] || Array(q.questions.length).fill(null);
    a[i] = j; state.drafts[q.id] = a; save(); refreshQuizUI(); return;
  }
  if (el.dataset.flag != null && route === 'take' && activeRun) {
    const i = Number(el.dataset.flag);
    if (runFlags.includes(i)) runFlags = runFlags.filter(n => n !== i); else runFlags.push(i);
    sessionStorage.setItem('devai-flags-' + activeRun.id, JSON.stringify(runFlags)); refreshQuizUI(); return;
  }
  if (el.dataset.flag != null && route === 'quiz') {
    state.quizFlags ||= {}; const flags = state.quizFlags[routeId] ||= [], i = Number(el.dataset.flag);
    if (flags.includes(i)) flags.splice(flags.indexOf(i), 1); else flags.push(i);
    save(); refreshQuizUI(); return;
  }
  if (el.dataset.quizFilter) { quizFilter = el.dataset.quizFilter; render(); window.scrollTo(0, 0); return; }
  if (el.dataset.jump != null) {
    const i = Number(el.dataset.jump);
    if (!$('#exam-question-' + i)) { quizFilter = 'all'; render(); }
    $('.quiz-sheet')?.classList.remove('expanded'); sheetOpen = false;
    $('#exam-question-' + i)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
  }
  if (el.dataset.quiz) { startQuiz(el.dataset.quiz); return; }
  if (el.dataset.publish) {
    const q = findQuiz(el.dataset.publish), pub = published.find(p => p.quizId === q?.id);
    if (!q) return;
    if (pub) { shareCode = pub.code; modal = 'share'; renderModal(); return; }
    if (!user) { pendingPublish = structuredClone(q); openAuth('login'); return; }
    try { await publishQuiz(q); modal = 'share'; render(); } catch (err) { toast(err.message); }
    return;
  }
  if (el.dataset.share) { shareCode = el.dataset.share; modal = 'share'; renderModal(); return; }
  if (el.dataset.submissions) { goto('submissions', el.dataset.submissions); return; }
  if (el.dataset.receipt) { goto('receipt', el.dataset.receipt); return; }
  if (el.dataset.editQuiz) {
    const q = findQuiz(el.dataset.editQuiz); if (!q) return;
    editor = structuredClone(q); editorId = q.id; editorFilter = 'all';
    goto('create', q.id); return;
  }
  if (el.dataset.cloneQuiz) {
    const q = findQuiz(el.dataset.cloneQuiz); if (!q) return;
    editor = structuredClone(q); editor.title += ' (bản sao)'; editorId = ''; editorFilter = 'all';
    goto('create'); return;
  }
  if (el.dataset.result) { goto('result', el.dataset.result); return; }
  if (el.dataset.subject) { subject = el.dataset.subject; render(); return; }
  if (el.dataset.question != null) { quizIndex = Number(el.dataset.question); render(); return; }
  if (el.dataset.answer != null) {
    const q = findQuiz(routeId);
    const answers = state.drafts[routeId] || Array(q.questions.length).fill(null);
    answers[quizIndex] = Number(el.dataset.answer); state.drafts[routeId] = answers; save(); render(); return;
  }
  if (el.dataset.delete) { deleteId = el.dataset.delete; modal = 'delete'; renderModal(); return; }
  if (el.dataset.removeQuestion != null) { editor.questions.splice(Number(el.dataset.removeQuestion), 1); render(); return; }
  switch (el.dataset.action) {
    case 'profile': if (!user) { pendingPublish = null; openAuth('login'); } else { menu = menu === 'profile' ? '' : 'profile'; render(); } break;
    case 'notifications': menu = menu === 'notifications' ? '' : 'notifications'; render(); break;
    case 'login': openAuth('login'); break;
    case 'register': openAuth('register'); break;
    case 'auth-login': authMode = 'login'; renderModal(); break;
    case 'auth-register': authMode = 'register'; renderModal(); break;
    case 'logout':
      try { await saveQueue; await api('logout', 'POST', {}); user = null; state = guestState(); published = []; submissionList = null; menu = ''; goto('overview'); toast('Đã đăng xuất.'); }
      catch (err) { toast(err.message); } break;
    case 'help': modal = 'help'; menu = ''; render(); break;
    case 'close-modal': closeModal(); break;
    case 'backdrop': if (e.target === el) closeModal(); break;
    case 'open-mobile': mobileOpen = true; render(); break;
    case 'close-mobile': mobileOpen = false; render(); break;
    case 'clear-filter': query = ''; subject = 'Tất cả'; render(); break;
    case 'prev-question': quizIndex = Math.max(0, quizIndex - 1); render(); break;
    case 'next-question': {
      const q = findQuiz(routeId), a = state.drafts[routeId] || [];
      quizIndex = quizIndex < q.questions.length - 1 ? quizIndex + 1 : Math.max(0, q.questions.findIndex((_, i) => !answered(a[i])));
      render(); break;
    }
    case 'finish-quiz': finishQuiz(); break;
    case 'request-quiz-submit': modal = 'practice-submit'; renderModal(); break;
    case 'toggle-sheet': sheetOpen = !sheetOpen; $('.quiz-sheet')?.classList.toggle('expanded', sheetOpen); break;
    case 'new-quiz': editor = newEditor(); editorId = ''; editorFilter = 'all'; goto('create'); break;
    case 'parse-import': beginImportedEditor(); break;
    case 'choose-file': $('#import-file')?.click(); break;
    case 'cancel-editor': editor = null; editorId = ''; goto('mine'); break;
    case 'add-question':
      if (editor.questions.length < 100) {
        editor.questions.push(newQuestion()); editorFilter = 'all'; render();
        $('#edit-question-' + (editor.questions.length - 1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } break;
    case 'ask-submit': modal = 'submit-run'; renderModal(); break;
    case 'change-code': joinPreview = null; render(); break;
    case 'confirm-submit': await submitRun(); break;
    case 'refresh-submissions': submissionList = null; await loadDetail('submissions', routeId); break;
    case 'copy-code':
    case 'copy-link':
      try {
        await navigator.clipboard.writeText(el.dataset.action === 'copy-code' ? shareCode : location.origin + '/#join/' + shareCode);
        toast('Đã sao chép.');
      } catch { toast('Hãy chọn và sao chép liên kết trong ô.'); }
      break;
    case 'confirm-delete':
      state.custom = state.custom.filter(q => q.id !== deleteId);
      state.attempts = state.attempts.filter(a => a.quizId !== deleteId);
      delete state.drafts[deleteId]; deleteId = ''; save(); closeModal(); render(); toast('Đã xóa đề.'); break;
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.quizShort != null && route === 'quiz') {
    const q = findQuiz(routeId), a = state.drafts[routeId] || Array(q.questions.length).fill(null);
    a[Number(el.dataset.quizShort)] = el.value; state.drafts[routeId] = a; save(); refreshQuizUI();
  }
  if (el.id === 'import-text') {
    importText = el.value;
    saveImportDraft();
    const count = parseQuestions(importText, library).length;
    const footer = $('.import-footer span'), button = $('.import-footer button');
    if (footer) footer.textContent = 'Nhận diện ' + count + ' câu hỏi';
    if (button) button.disabled = !count || importBusy;
  }
  if (el.dataset.runShort != null && activeRun) {
    const i = Number(el.dataset.runShort); runAnswers[i] = el.value; delete runFeedback[i];
    const feedback = $('#feedback-' + i); if (feedback) feedback.innerHTML = '';
    saveRun();
  }
  if (el.dataset.shortAnswer && route === 'quiz') {
    const q = findQuiz(routeId), a = state.drafts[routeId] || Array(q.questions.length).fill(null);
    a[quizIndex] = el.value; state.drafts[routeId] = a; save();
    const n = a.filter(answered).length, complete = n === q.questions.length;
    $('.quiz-progress-top span').textContent = 'Đã trả lời ' + n + ' câu';
    $('.quiz-panel .progress-track span').style.width = 100 * n / q.questions.length + '%';
    const next = $('.quiz-controls .primary-btn');
    if (next) {
      next.dataset.action = complete ? 'finish-quiz' : 'next-question';
      next.disabled = !answered(a[quizIndex]);
      next.innerHTML = complete ? icon('check', 18) + ' Nộp bài' : 'Câu tiếp ' + icon('right', 17);
    }
    const number = $('.question-number.current'); if (number) number.classList.toggle('answered', answered(a[quizIndex]));
  }
  if (el.dataset.edit) editor[el.dataset.edit] = el.value;
  if (el.dataset.editQ != null) {
    const q = editor.questions[Number(el.dataset.editQ)];
    if (el.dataset.field === 'option') q.options[Number(el.dataset.option)] = el.value;
    else { q[el.dataset.field] = el.value; if (el.dataset.field === 'answer' && q.source) q.source = 'manual'; }
  }
  if (el.dataset.correct != null && el.checked) {
    const q = editor.questions[Number(el.dataset.correct)]; q.correct = Number(el.value);
    if (q.source) { q.source = 'manual'; const status = el.closest('.editor-question')?.querySelector('.import-status'); if (status) { status.textContent = 'Đã chọn đáp án'; status.classList.remove('needs-review'); } }
  }
  if (el.dataset.editQ != null || el.dataset.correct != null) updateEditorValidation();
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'import-file') { importFile(el.files[0]); return; }
  if (el.dataset.edit) editor[el.dataset.edit] = el.value;
  if (el.dataset.typeQ != null) {
    const q = editor.questions[Number(el.dataset.typeQ)]; q.type = el.value;
    if (q.type === 'boolean' && q.correct > 1) q.correct = 0;
    if (q.type === 'single') { q.options ||= []; while (q.options.length < 4) q.options.push(''); }
    render();
  }
  if (el.dataset.correct != null) updateEditorValidation();
  if (el.dataset.runAnswer != null && activeRun) {
    runAnswers[Number(el.dataset.runAnswer)] = Number(el.value); saveRun();
  }
});
document.addEventListener('dragover', e => {
  const zone = e.target.closest('#drop-zone');
  if (zone) { e.preventDefault(); zone.classList.add('dragging'); }
});
document.addEventListener('dragleave', e => {
  const zone = e.target.closest('#drop-zone');
  if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove('dragging');
});
document.addEventListener('drop', e => {
  const zone = e.target.closest('#drop-zone');
  if (zone) { e.preventDefault(); zone.classList.remove('dragging'); importFile(e.dataTransfer.files[0]); }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  if (form.id === 'search-form') {
    query = $('#global-search').value.trim(); goto('library'); return;
  }
  if (form.id === 'join-form') {
    const fields = Object.fromEntries(new FormData(form)), code = fields.code.trim().toUpperCase();
    const submit = form.querySelector('[type=submit]'); submit.disabled = true;
    try {
      const { exam } = await api('exams/' + code + '/info');
      joinPreview = { code, exam }; render();
    } catch (err) { form.querySelector('.form-error').textContent = err.message; submit.disabled = false; }
    return;
  }
  if (form.id === 'recover-run-form') {
    const code = new FormData(form).get('code').trim().toUpperCase();
    try {
      const { exam } = await api('exams/' + code + '/info');
      const saved = JSON.parse(sessionStorage.getItem('devai-run-' + routeId));
      if (!Array.isArray(saved) || saved.length !== exam.total) throw new Error('Số câu không khớp với bài đã lưu.');
      recoveryAnswers = saved; joinPreview = { code, exam, recovering: true }; goto('join');
    } catch (err) { form.querySelector('.form-error').textContent = err.message; }
    return;
  }
  if (form.id === 'start-run-form' && joinPreview) {
    const fields = Object.fromEntries(new FormData(form)), submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      const recovering = joinPreview.recovering;
      const { run } = await api('exams/' + joinPreview.code + '/start', 'POST', {
        name: fields.name, scope: recovering ? '' : fields.scope, mode: recovering ? 'exam' : fields.mode, minutes: Number(fields.minutes),
        shuffleQuestions: !recovering && !!fields.shuffleQuestions, shuffleOptions: !recovering && !!fields.shuffleOptions
      });
      activeRun = run; runAnswers = recovering && recoveryAnswers ? [...recoveryAnswers] : Array(run.exam.questions.length).fill(null);
      recoveryAnswers = null; runFlags = []; runFeedback = {};
      saveRun(); goto('take', run.id);
    } catch (err) { form.querySelector('.form-error').textContent = err.message; submit.disabled = false; }
    return;
  }
  if (form.id === 'auth-form') {
    const fields = Object.fromEntries(new FormData(form));
    const submit = form.querySelector('[type=submit]'); submit.disabled = true;
    try {
      const result = await api(authMode === 'register' ? 'register' : 'login', 'POST', fields);
      const toPublish = pendingPublish; pendingPublish = null;
      user = result.user; state = user.state; menu = ''; modal = ''; editor = null;
      await refreshPublished();
      if (toPublish) {
        if (!state.custom.some(q => q.id === toPublish.id)) { state.custom.push(toPublish); save(); await saveQueue; }
        try { const code = await publishQuiz(toPublish); goto('mine'); toast('Đã giao đề. Mã: ' + code); }
        catch (err) { goto('mine'); toast('Chưa giao được đề. ' + err.message); }
      } else { goto('overview'); toast('Đã đăng nhập vào DevAi.'); }
    } catch (err) { form.querySelector('.form-error').textContent = err.message; submit.disabled = false; }
    return;
  }
  if (form.id === 'editor-form') {
    if (!editor.title.trim()) { toast('Hãy nhập tên đề.'); $('[data-edit="title"]')?.focus(); return; }
    if (!Number.isFinite(Number(editor.minutes)) || Number(editor.minutes) < 1 || Number(editor.minutes) > 180) {
      toast('Thời gian cần từ 1 đến 180 phút.'); $('[data-edit="minutes"]')?.focus(); return;
    }
    const issueIndex = editor.questions.findIndex(q => !!editorIssue(q));
    if (issueIndex >= 0) {
      editorFilter = 'issues'; updateEditorValidation();
      $('#edit-question-' + issueIndex)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('Câu ' + (issueIndex + 1) + ': ' + editorIssue(editor.questions[issueIndex])); return;
    }
    const clean = structuredClone(editor);
    clean.title = clean.title.trim(); clean.description = clean.description.trim();
    clean.minutes = Number(clean.minutes) || 15;
    clean.questions.forEach(q => {
      q.text = q.text.trim(); q.type ||= 'single';
      if (q.type === 'boolean') q.options = ['Đúng', 'Sai'];
      else if (q.type === 'short') q.answer = (q.answer || '').trim();
      else q.options = q.options.map(o => o.trim());
    });
    if (!clean.title || clean.questions.some(q => !q.text || (q.type === 'short' ? !q.answer :
      q.options.some(o => !o) || !Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length))) {
      toast('Vui lòng điền đủ câu hỏi và chọn đáp án đúng cho từng câu.'); return;
    }
    clean.id = editorId || 'custom-' + uid(); clean.grade = 'Tự tạo'; clean.color ||= 'blue';
    if (editorId) {
      const old = state.custom.find(q => q.id === editorId);
      const preserve = old && (published.some(p => p.quizId === editorId) ||
        state.attempts.some(a => a.quizId === editorId) || (state.drafts[editorId] || []).some(answered));
      if (preserve) {
        state.archived ||= []; state.archived.push(old); clean.id = 'custom-' + uid();
      }
      state.custom = state.custom.map(q => q.id === editorId ? clean : q);
    } else state.custom.push(clean);
    save(); editor = null; editorId = ''; goto('mine'); toast('Đã lưu đề.');
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (modal) closeModal();
    else if (menu || mobileOpen) { menu = ''; mobileOpen = false; render(); }
  }
  if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !modal) {
    e.preventDefault(); $('#global-search')?.focus();
  }
});
window.addEventListener('hashchange', () => { readRoute(); render(); });
async function init() {
  state = guestState();
  try { const result = await api('me'); if (result.user) { user = result.user; state = user.state; await refreshPublished(); } }
  catch { toast('Không kết nối được máy chủ. Chế độ khách vẫn dùng được.'); }
  readRoute(); render();
}
init();
