import { DatabaseSync } from 'node:sqlite';

// A small adapter for the SQLite API used by the application.
export function openDatabase(file) {
  const url = process.env.TURSO_DATABASE_URL;
  const token = process.env.TURSO_AUTH_TOKEN;
  if (!url) {
    if (process.env.VERCEL) throw new Error('Cần cấu hình TURSO_DATABASE_URL và TURSO_AUTH_TOKEN để lưu dữ liệu trên Vercel.');
    return new DatabaseSync(file);
  }
  if (!token) throw new Error('Thiếu TURSO_AUTH_TOKEN.');
  const endpoint = url.replace(/^libsql:/, 'https:').replace(/\/$/, '');
  const encode = value => value == null ? { type: 'null' } : typeof value === 'number' && !Number.isInteger(value)
    ? { type: 'float', value } : typeof value === 'number' || typeof value === 'bigint'
      ? { type: 'integer', value: String(value) } : { type: 'text', value: String(value) };
  const decode = value => value.type === 'null' ? null : value.type === 'integer' ? Number(value.value)
    : value.type === 'float' ? Number(value.value) : value.value;
  async function execute(sql, args = [], sequence = false) {
    const request = sequence ? { type: 'sequence', sql } : { type: 'execute', stmt: { sql, args: args.map(encode) } };
    const response = await fetch(endpoint + '/v2/pipeline', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ baton: null, requests: [request, { type: 'close' }] })
    });
    if (!response.ok) throw new Error('Không kết nối được cơ sở dữ liệu (' + response.status + ').');
    const data = await response.json(), result = data.results?.[0];
    if (!result || result.type !== 'ok') throw new Error(result?.error?.message || 'Không đọc được dữ liệu.');
    return result.response.result;
  }
  return {
    exec: sql => execute(sql, [], true),
    prepare(sql) {
      const all = async (...args) => {
        const result = await execute(sql, args);
        return result.rows.map(row => Object.fromEntries(result.cols.map((col, i) => [col.name, decode(row[i])])));
      };
      return {
        all,
        get: async (...args) => (await all(...args))[0],
        run: async (...args) => {
          const result = await execute(sql, args);
          return { lastInsertRowid: Number(result.last_insert_rowid), changes: result.affected_row_count };
        }
      };
    }
  };
}
