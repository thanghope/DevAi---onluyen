const normalize = s => String(s || '').toLocaleLowerCase('vi').normalize('NFC').replace(/\s+/g, ' ').trim();
const marker = /\[\[CORRECT\]\]|\[x\]|[✓✔✅]|\(\s*(?:đúng|correct)\s*\)|\*\*/giu;
const hasMarker = s => { marker.lastIndex = 0; return marker.test(s); };
const unmark = s => s.replace(marker, '').replace(/^\s*\*\s*|\s*\*\s*$/g, '').trim();
function arithmetic(expression) {
  const tokens = expression.match(/\d+(?:[.,]\d+)?|[()+\-*/^]/g) || [];
  if (tokens.join('') !== expression.replace(/\s/g, '') || tokens.length > 40) return null;
  let i = 0;
  function atom() {
    if (tokens[i] === '-') { i++; return -atom(); }
    if (tokens[i] === '(') { i++; const n = sum(); if (tokens[i++] !== ')') throw Error(); return n; }
    const t = tokens[i++]; if (!t || !/^\d/.test(t)) throw Error(); return Number(t.replace(',', '.'));
  }
  function power() { let n = atom(); if (tokens[i] === '^') { i++; const p = atom(); if (Math.abs(p) > 10) throw Error(); n **= p; } return n; }
  function product() { let n = power(); while (tokens[i] === '*' || tokens[i] === '/') { const op = tokens[i++], b = power(); n = op === '*' ? n * b : n / b; } return n; }
  function sum() { let n = product(); while (tokens[i] === '+' || tokens[i] === '-') { const op = tokens[i++], b = product(); n = op === '+' ? n + b : n - b; } return n; }
  try { const n = sum(); return i === tokens.length && Number.isFinite(n) ? n : null; } catch { return null; }
}
function suggest(q, library) {
  const match = library.flatMap(x => x.questions).find(x => normalize(x.text) === normalize(q.text));
  if (match && q.options) {
    const answer = normalize(match.options[match.correct]);
    const at = q.options.findIndex(x => normalize(x) === answer);
    if (at >= 0) return at;
  }
  const m = q.text.match(/^(?:Tính|Calculate|Compute|What is)\s+([\d\s.,()+\-×÷*/^−]+)\s*[?=]?\s*$/iu);
  if (!m || !q.options) return -1;
  const result = arithmetic(m[1].trim().replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'));
  if (result === null) return -1;
  const matches = q.options.map((s, i) => /^[-+]?\d+(?:[.,]\d+)?$/.test(s.trim()) && Math.abs(Number(s.trim().replace(',', '.')) - result) < 1e-9 ? i : -1).filter(i => i >= 0);
  return matches.length === 1 ? matches[0] : -1;
}
export function parseQuestions(text, library = []) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').flatMap(line => {
    const s = line.trim();
    if (/^(?:\[\[CORRECT\]\]|\[x\]|[✓✔✅])\s*[A-D][.)]\s/u.test(s)) return [s];
    return s.split(/(?<!\S)(?=[A-D][.)]\s)/u);
  }).map(x => x.trim()).filter(Boolean);
  const questions = [], keys = new Map(); let current = null, keyMode = false, lastOption = -1, section = '';
  const keyPairs = line => {
    for (const m of line.matchAll(/(?:Câu\s*)?(\d+)\s*[.)\-:：]\s*([A-D])(?=\s|[,;.]|$)/giu))
      keys.set(Number(m[1]), m[2].toUpperCase());
  };
  for (const line of lines) {
    const lesson = line.match(/^Bài\s+(\d+)\s*[:.\-–]?\s*(.*)$/iu);
    if (lesson) {
      section = ('Bài ' + lesson[1] + (lesson[2] ? ' · ' + lesson[2] : '')).slice(0, 100);
      current = null; lastOption = -1; keyMode = false; continue;
    }
    if (/^PHẦN\s+[IVX\d]+[.\s:]/iu.test(line)) continue;
    const keyHeader = line.match(/^(?:(?:Đáp án|Dap an)(?:\s+(?:đúng|tham khảo|trắc nghiệm))?|Answer key|Correct answer|Answers?)\s*[:：]?\s*(.*)$/iu);
    if (keyHeader) {
      const tail = keyHeader[1].trim();
      if (current && /^(?:[A-D]|Đúng|Sai)$/iu.test(tail)) { current.key = tail; continue; }
      if (current && tail && !/\d+\s*[.)\-:：]/u.test(tail)) { current.key = tail; continue; }
      keyMode = true; keyPairs(tail); continue;
    }
    if (keyMode) { keyPairs(line); continue; }
    const heading = line.match(/^(?:Câu(?:\s*hỏi)?|Cau|Question)\s*(\d+)\s*[.:)\-]?\s*(.*)$/iu) ||
      line.match(/^(\d+)[.)]\s+(.+)$/u);
    if (heading) {
      current = { number: Number(heading[1]), text: heading[2].trim(), options: [], letters: [], marked: [], key: '', section };
      questions.push(current); lastOption = -1; continue;
    }
    if (!current) continue;
    const clean = unmark(line).replace(/^\s*\*\s*/, '');
    const option = clean.match(/^([A-D])[.)]\s*(.*)$/iu);
    if (option) {
      const idx = current.options.length;
      current.options.push(unmark(option[2])); current.letters.push(option[1].toUpperCase());
      if (hasMarker(line) || /^\s*\*/.test(line) || /\*\s*$/.test(line)) current.marked.push(idx);
      lastOption = idx; continue;
    }
    if (lastOption >= 0) current.options[lastOption] += ' ' + clean;
    else current.text += ' ' + clean;
  }
  return questions.slice(0, 100).filter(q => q.text.trim()).map(q => {
    const key = keys.get(q.number) || q.key;
    if (!q.options.length) return { type: 'short', text: q.text.trim(), answer: key || '', explanation: '', section: q.section, source: key ? 'key' : 'missing' };
    const options = q.options.slice(0, 4);
    while (options.length < 2) options.push('');
    let correct = -1, source = 'missing';
    if (key) {
      correct = q.letters.indexOf(key.toUpperCase());
      if (correct < 0 && /^(Đúng|Sai)$/iu.test(key)) correct = options.findIndex(o => normalize(o) === normalize(key));
      if (correct >= 0 && correct < options.length) source = 'key'; else correct = -1;
    }
    if (correct < 0 && q.marked.length === 1 && q.marked[0] < options.length) { correct = q.marked[0]; source = 'marked'; }
    if (correct < 0) { correct = suggest({ text: q.text, options }, library); if (correct >= 0) source = 'suggested'; }
    const type = options.length === 2 && normalize(options[0]) === 'đúng' && normalize(options[1]) === 'sai' ? 'boolean' : 'single';
    return { type, text: q.text.trim(), options, correct, answer: '', explanation: '', section: q.section, source };
  });
}
