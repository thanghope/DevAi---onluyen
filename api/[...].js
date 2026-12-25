import { handler } from '../server.js';

export default function api(req, res) {
  const parts = req.query?.path;
  if (parts) req.url = '/api/' + (Array.isArray(parts) ? parts.join('/') : parts);
  return handler(req, res);
}
