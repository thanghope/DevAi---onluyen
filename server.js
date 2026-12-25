import { createServer } from 'node:http';
import { openDatabase } from './database.js';
import { randomBytes, randomUUID, scrypt as derive, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { networkInterfaces } from 'node:os';
import { extractDocument } from './importer.js';

const root = dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DEVAI_DATA_DIR || (process.env.VERCEL ? '/tmp/devai-data' : join(root, 'data'));
mkdirSync(dataDir, { recursive: true });
const db = openDatabase(join(dataDir, 'devai.sqlite'));
await db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    salt TEXT NOT NULL, password TEXT NOT NULL, state TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS exams (
    code TEXT PRIMARY KEY, owner_id INTEGER NOT NULL, quiz_id TEXT NOT NULL,
    content TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(owner_id, quiz_id)
  );
  CREATE TABLE IF NOT EXISTS exam_runs (
    id TEXT PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL, started INTEGER NOT NULL,
    deadline INTEGER NOT NULL, submission_id TEXT, answers TEXT NOT NULL DEFAULT '[]'
  );
  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL, answers TEXT NOT NULL,
    correct INTEGER NOT NULL, created INTEGER NOT NULL
  );
`);
if (!(await db.prepare('PRAGMA table_info(exam_runs)').all()).some(c => c.name === 'answers'))
  await db.exec("ALTER TABLE exam_runs ADD COLUMN answers TEXT NOT NULL DEFAULT '[]'");
if (!(await db.prepare('PRAGMA table_info(exam_runs)').all()).some(c => c.name === 'snapshot'))
  await db.exec('ALTER TABLE exam_runs ADD COLUMN snapshot TEXT');
const scrypt = promisify(derive);
const emptyState = () => ({ custom: [], attempts: [], drafts: {} });
const sessionDuration = 30 * 24 * 60 * 60 * 1000;
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/data.js', ['data.js', 'text/javascript; charset=utf-8']],
  ['/import-parser.js', ['import-parser.js', 'text/javascript; charset=utf-8']],
  ['/mark.svg', ['mark.svg', 'image/svg+xml']],
  ['/hero.svg', ['hero.svg', 'image/svg+xml']]
]);
function json(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(value));
}
async function body(req, limit = 2_000_000) {
  if (req.body != null) {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (raw.length > limit) throw new Error('Dữ liệu quá lớn.');
    try { return JSON.parse(raw || '{}'); } catch { throw new Error('Dữ liệu không hợp lệ.'); }
  }
  let input = '';
  for await (const chunk of req) {
    input += chunk;
    if (input.length > limit) throw new Error('Dữ liệu quá lớn.');
  }
  try { return JSON.parse(input || '{}'); }
  catch { throw new Error('Dữ liệu không hợp lệ.'); }
}
function tokenFrom(req) {
  return (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('devai_session='))?.slice(14) || '';
}
async function currentUser(req) {
  return await db.prepare('SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ? AND sessions.expires > ?').get(tokenFrom(req), Date.now());
}
function publicUser(user) {
  return { name: user.name, email: user.email, state: JSON.parse(user.state) };
}
async function sessionCookie(userId) {
  const token = randomBytes(32).toString('hex');
  await db.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').run(token, userId, Date.now() + sessionDuration);
  return `devai_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`;
}
function normalizedAnswer(value) {
  return String(value ?? '').trim().toLocaleLowerCase('vi').replace(/\s+/g, ' ');
}
function cleanExam(input) {
  if (!input || typeof input.id !== 'string' || !String(input.title || '').trim() ||
      !Array.isArray(input.questions) || !input.questions.length || input.questions.length > 100)
    throw new Error('Đề cần có tên và từ 1 đến 100 câu hỏi.');
  const questions = input.questions.map(q => {
    const type = ['single', 'boolean', 'short'].includes(q.type) ? q.type : 'single';
    const text = String(q.text || '').trim().slice(0, 500);
    const explanation = String(q.explanation || '').trim().slice(0, 500);
    if (!text) throw new Error('Thiếu nội dung câu hỏi.');
    if (type === 'short') {
      const answer = String(q.answer || '').trim().slice(0, 250);
      if (!answer) throw new Error('Thiếu đáp án ngắn.');
      return { type, text, answer, explanation, section: String(q.section || '').slice(0, 100) };
    }
    const options = type === 'boolean' ? ['Đúng', 'Sai'] : (q.options || []).map(o => String(o).trim().slice(0, 250));
    if (options.length < 2 || options.length > 4 || options.some(o => !o) ||
        !Number.isInteger(q.correct) || q.correct < 0 || q.correct >= options.length)
      throw new Error('Đáp án trắc nghiệm chưa hợp lệ.');
    return { type, text, options, correct: q.correct, explanation, section: String(q.section || '').slice(0, 100) };
  });
  return { id: input.id.slice(0, 100), title: String(input.title).trim().slice(0, 100),
    subject: String(input.subject || 'Khác').slice(0, 40), description: String(input.description || '').slice(0, 250),
    minutes: Math.max(1, Math.min(180, Number(input.minutes) || 15)), questions };
}
function participantExam(exam) {
  return { title: exam.title, subject: exam.subject, description: exam.description, minutes: exam.minutes,
    questions: exam.questions.map(({ type, text, options, section }) => ({ type, text, options, section })) };
}
function grade(exam, answers) {
  return exam.questions.reduce((n, q, i) => n + (q.type === 'short'
    ? normalizedAnswer(answers[i]) === normalizedAnswer(q.answer) && normalizedAnswer(q.answer) !== ''
    : answers[i] === q.correct ? true : false), 0);
}
function cleanAnswers(exam, answers) {
  return exam.questions.map((q, i) => q.type === 'short'
    ? String(answers[i] ?? '').slice(0, 250)
    : Number.isInteger(answers[i]) && answers[i] >= 0 && answers[i] < q.options.length ? answers[i] : null);
}
function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function prepareRunExam(exam, input) {
  const sections = [...new Set(exam.questions.map(q => q.section).filter(Boolean))];
  let questions = exam.questions.filter(q => !input.scope || !sections.includes(input.scope) || q.section === input.scope);
  if (input.shuffleQuestions) questions = shuffled(questions);
  if (input.shuffleOptions) questions = questions.map(q => {
    if (q.type === 'short' || q.type === 'boolean') return q;
    const order = shuffled(q.options.map((_, i) => i));
    return { ...q, options: order.map(i => q.options[i]), correct: order.indexOf(q.correct) };
  });
  const mode = input.mode === 'practice' ? 'practice' : 'exam';
  const minutes = Math.max(1, Math.min(exam.minutes, Number(input.minutes) || exam.minutes));
  return { ...exam, questions, mode, minutes };
}
async function receipt(id) {
  const row = await db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
  if (!row) return null;
  const run = await db.prepare('SELECT snapshot FROM exam_runs WHERE submission_id = ?').get(id);
  const exam = run?.snapshot ? JSON.parse(run.snapshot) : JSON.parse((await db.prepare('SELECT content FROM exams WHERE code = ?').get(row.code)).content);
  return { id: row.id, code: row.code, name: row.name, answers: JSON.parse(row.answers),
    correct: row.correct, created: row.created, exam };
}
export async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'POST' && url.pathname === '/api/import') {
        const input = await body(req, 17_000_000);
        if (typeof input.name !== 'string' || typeof input.base64 !== 'string') return json(res, 400, { error: 'Chưa chọn tệp.' });
        const buffer = Buffer.from(input.base64, 'base64');
        if (!buffer.length || buffer.length > 12 * 1024 * 1024) return json(res, 400, { error: 'Tệp cần có dung lượng từ 1 byte đến 12 MB.' });
        const result = await extractDocument(input.name, buffer, dataDir);
        return json(res, 200, { text: result.text.slice(0, 200000), notes: result.notes });
      }
      if (req.method === 'GET' && url.pathname === '/api/exams') {
        const user = await currentUser(req);
        if (!user) return json(res, 401, { error: 'Vui lòng đăng nhập.' });
        const exams = await db.prepare(`SELECT code, quiz_id AS quizId, content, created,
          (SELECT COUNT(*) FROM submissions WHERE submissions.code = exams.code) AS count
          FROM exams WHERE owner_id = ? ORDER BY created DESC`).all(user.id);
        return json(res, 200, { exams: exams.map(({ content, ...row }) => ({ ...row, title: JSON.parse(content).title })) });
      }
      if (req.method === 'POST' && url.pathname === '/api/exams') {
        const user = await currentUser(req);
        if (!user) return json(res, 401, { error: 'Vui lòng đăng nhập để giao đề.' });
        const input = await body(req), exam = cleanExam(input.quiz);
        const old = await db.prepare('SELECT code FROM exams WHERE owner_id = ? AND quiz_id = ?').get(user.id, exam.id);
        if (old) return json(res, 200, { code: old.code });
        let code;
        do { code = randomBytes(5).toString('hex').slice(0, 8).toUpperCase(); }
        while (await db.prepare('SELECT code FROM exams WHERE code = ?').get(code));
        await db.prepare('INSERT INTO exams (code, owner_id, quiz_id, content, created) VALUES (?, ?, ?, ?, ?)')
          .run(code, user.id, exam.id, JSON.stringify(exam), Date.now());
        return json(res, 200, { code });
      }
      const examMatch = url.pathname.match(/^\/api\/exams\/([A-Z0-9]{8})\/(start|submissions|info)$/);
      if (examMatch) {
        const [, code, action] = examMatch;
        const row = await db.prepare('SELECT * FROM exams WHERE code = ?').get(code);
        if (!row) return json(res, 404, { error: 'Không tìm thấy mã đề.' });
        const exam = JSON.parse(row.content);
        if (action === 'info' && req.method === 'GET') {
          const sections = [...new Set(exam.questions.map(q => q.section).filter(Boolean))];
          return json(res, 200, { exam: { title: exam.title, subject: exam.subject, description: exam.description,
            minutes: exam.minutes, total: exam.questions.length,
            sections: sections.map(name => ({ name, count: exam.questions.filter(q => q.section === name).length })) } });
        }
        if (action === 'submissions' && req.method === 'GET') {
          const user = await currentUser(req);
          if (!user || user.id !== row.owner_id) return json(res, 403, { error: 'Bạn không có quyền xem bài nộp.' });
          const submissions = await db.prepare('SELECT id, name, correct, created FROM submissions WHERE code = ? ORDER BY created DESC').all(code);
          return json(res, 200, { title: exam.title, total: exam.questions.length, submissions });
        }
        if (action === 'start' && req.method === 'POST') {
          const input = await body(req), name = String(input.name || '').trim().slice(0, 60);
          if (name.length < 2) return json(res, 400, { error: 'Nhập tên từ 2 ký tự.' });
          const selected = prepareRunExam(exam, input);
          const id = randomUUID(), started = Date.now(), deadline = selected.mode === 'practice' ? 0 : started + selected.minutes * 60000;
          await db.prepare('INSERT INTO exam_runs (id, code, name, started, deadline, snapshot) VALUES (?, ?, ?, ?, ?, ?)')
            .run(id, code, name, started, deadline, JSON.stringify(selected));
          return json(res, 200, { run: { id, code, name, deadline, mode: selected.mode, exam: participantExam(selected) } });
        }
      }
      const runMatch = url.pathname.match(/^\/api\/runs\/([a-f0-9-]+)(\/submit|\/answers|\/check)?$/);
      if (runMatch) {
        const run = await db.prepare('SELECT * FROM exam_runs WHERE id = ?').get(runMatch[1]);
        if (!run) return json(res, 404, { error: 'Không tìm thấy lượt làm bài.' });
        const exam = run.snapshot ? JSON.parse(run.snapshot) : JSON.parse((await db.prepare('SELECT content FROM exams WHERE code = ?').get(run.code)).content);
        if (req.method === 'GET' && !runMatch[2])
          return json(res, 200, { run: { id: run.id, code: run.code, name: run.name, deadline: run.deadline, mode: exam.mode || 'exam', submissionId: run.submission_id,
            answers: JSON.parse(run.answers), exam: participantExam(exam) } });
        if (req.method === 'POST' && runMatch[2] === '/check' && exam.mode === 'practice') {
          const input = await body(req), i = Number(input.index), q = exam.questions[i];
          if (!Number.isInteger(i) || !q) return json(res, 400, { error: 'Câu hỏi không hợp lệ.' });
          const answer = cleanAnswers(exam, [])[i];
          const correct = q.type === 'short' ? normalizedAnswer(input.answer) === normalizedAnswer(q.answer) : input.answer === q.correct;
          return json(res, 200, { correct, answer: q.type === 'short' ? q.answer : q.options[q.correct], explanation: q.explanation });
        }
        if (req.method === 'PUT' && runMatch[2] === '/answers') {
          if (run.submission_id || (run.deadline && Date.now() > run.deadline)) return json(res, 200, { saved: false });
          const input = await body(req);
          if (!Array.isArray(input.answers)) return json(res, 400, { error: 'Bài làm chưa hợp lệ.' });
          await db.prepare('UPDATE exam_runs SET answers = ? WHERE id = ?').run(JSON.stringify(cleanAnswers(exam, input.answers)), run.id);
          return json(res, 200, { saved: true });
        }
        if (req.method === 'POST' && runMatch[2] === '/submit') {
          if (run.submission_id) return json(res, 200, { receipt: await receipt(run.submission_id) });
          const input = await body(req);
          if (!Array.isArray(input.answers)) return json(res, 400, { error: 'Bài làm chưa hợp lệ.' });
          const answers = cleanAnswers(exam, run.deadline && Date.now() > run.deadline ? JSON.parse(run.answers) : input.answers);
          const id = randomUUID(), correct = grade(exam, answers);
          await db.prepare('INSERT INTO submissions (id, code, name, answers, correct, created) VALUES (?, ?, ?, ?, ?, ?)')
            .run(id, run.code, run.name, JSON.stringify(answers), correct, Date.now());
          await db.prepare('UPDATE exam_runs SET submission_id = ? WHERE id = ?').run(id, run.id);
          return json(res, 200, { receipt: await receipt(id) });
        }
      }
      const receiptMatch = url.pathname.match(/^\/api\/receipts\/([a-f0-9-]+)$/);
      if (req.method === 'GET' && receiptMatch) {
        const result = await receipt(receiptMatch[1]);
        return json(res, result ? 200 : 404, result ? { receipt: result } : { error: 'Không tìm thấy kết quả.' });
      }
      if (req.method === 'GET' && url.pathname === '/api/me') {
        const user = await currentUser(req);
        return json(res, 200, { user: user ? publicUser(user) : null });
      }
      if (req.method === 'POST' && ['/api/register', '/api/login'].includes(url.pathname)) {
        const input = await body(req);
        const email = String(input.email || '').trim().toLowerCase();
        const password = String(input.password || '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128)
          return json(res, 400, { error: 'Nhập email hợp lệ và mật khẩu từ 8 đến 128 ký tự.' });
        let user = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (url.pathname === '/api/register') {
          const name = String(input.name || '').trim();
          if (name.length < 2 || name.length > 60) return json(res, 400, { error: 'Tên cần từ 2 đến 60 ký tự.' });
          if (user) return json(res, 409, { error: 'Email này đã có tài khoản.' });
          const salt = randomBytes(16).toString('hex');
          const passwordHash = (await scrypt(password, salt, 64)).toString('hex');
          const result = await db.prepare('INSERT INTO users (name, email, salt, password, state) VALUES (?, ?, ?, ?, ?)').run(name, email, salt, passwordHash, JSON.stringify(emptyState()));
          user = await db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
        } else {
          if (!user) return json(res, 401, { error: 'Email hoặc mật khẩu chưa đúng.' });
          const candidate = await scrypt(password, user.salt, 64);
          if (!timingSafeEqual(candidate, Buffer.from(user.password, 'hex')))
            return json(res, 401, { error: 'Email hoặc mật khẩu chưa đúng.' });
        }
        return json(res, 200, { user: publicUser(user) }, { 'Set-Cookie': await sessionCookie(user.id) });
      }
      if (req.method === 'POST' && url.pathname === '/api/logout') {
        await db.prepare('DELETE FROM sessions WHERE token = ?').run(tokenFrom(req));
        return json(res, 200, { ok: true }, { 'Set-Cookie': 'devai_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
      }
      if (req.method === 'PUT' && url.pathname === '/api/state') {
        const user = await currentUser(req);
        if (!user) return json(res, 401, { error: 'Vui lòng đăng nhập lại.' });
        const state = await body(req);
        if (!Array.isArray(state.custom) || !Array.isArray(state.attempts) || !state.drafts || typeof state.drafts !== 'object')
          return json(res, 400, { error: 'Dữ liệu học tập không hợp lệ.' });
        await db.prepare('UPDATE users SET state = ? WHERE id = ?').run(JSON.stringify(state), user.id);
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { error: 'Không tìm thấy.' });
    }
    const file = files.get(url.pathname);
    if (req.method !== 'GET' || !file) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': file[1] });
    res.end(readFileSync(join(root, 'public', file[0])));
  } catch (error) {
    if (!res.headersSent) json(res, 400, { error: error.message || 'Có lỗi xảy ra.' });
    else res.end();
  }
}
const server = createServer(handler);
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
if (!process.env.VERCEL) server.listen(port, host, () => {
  console.log(`DevAi đang chạy tại http://localhost:${port}`);
  if (host === '0.0.0.0') {
    for (const addresses of Object.values(networkInterfaces()))
      for (const a of addresses || []) if (a.family === 'IPv4' && !a.internal)
        console.log(`Địa chỉ trong mạng LAN: http://${a.address}:${port}`);
  }
});
