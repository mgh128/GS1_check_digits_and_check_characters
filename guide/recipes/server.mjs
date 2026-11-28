// server.mjs
// node server.mjs
// GET http://localhost:8081/verify?key=SSCC&value=376104250021234569
import { createServer } from 'node:http';
import { Gs1CheckError } from '../../js/gs1-check.js';
import { splitKey, keyCheck } from '../../js/gs1-keys.js';

export const server = createServer((request, response) => {
  const send = (status, body) => {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(body));
  };
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname !== '/verify') return send(404, { error: 'NOT_FOUND' });
  const key = url.searchParams.get('key') ?? '';
  const value = url.searchParams.get('value') ?? '';
  try {
    const parts = splitKey(key, value);
    const expected = keyCheck(key, parts.data);
    return send(200, { key, value, valid: parts.checkValue === expected, expected, serial: parts.serial });
  } catch (e) {
    // Bad input is the caller's error (400). Anything else is ours (500).
    if (e instanceof Gs1CheckError) return send(400, { error: e.code, position: e.position, message: e.message });
    return send(500, { error: 'INTERNAL' });
  }
});

if (process.argv[1] === new URL(import.meta.url).pathname) server.listen(8081);
