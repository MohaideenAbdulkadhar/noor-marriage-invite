// node --test   (a tiny in-memory Redis stands in for Upstash)
const test = require('node:test'), assert = require('node:assert');
const handler = require('../api/duas.js');
const KEY = 'a-long-private-key';
let hash, counts;
const run = ([c, k, a, v]) => ({
  HSET: () => (hash.set(a, v), 1), HLEN: () => hash.size, HDEL: () => +hash.delete(a),
  HGETALL: () => [...hash].flat(), INCR: () => (counts[k] = (counts[k] || 0) + 1), EXPIRE: () => 1
}[c]());
global.fetch = async (url, o) => {
  assert.equal(url, 'https://redis.test/pipeline'); assert.equal(o.headers.Authorization, 'Bearer tok');
  return {ok: true, json: async () => JSON.parse(o.body).map(c => ({result: run(c)}))};
};
const call = async (method, {body, query = {}, headers = {}} = {}) => {
  const res = {headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; }};
  await handler({method, body, query, headers}, res); return res;
};
test.beforeEach(() => { hash = new Map(); counts = {}; Object.assign(process.env, {KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 'tok', ADMIN_KEY: KEY}); });

test('a dua is saved with its name and read back, newest first', async () => {
  assert.equal((await call('POST', {body: {name: ' Aisha ', text: 'Barakallahu\n lakuma'}})).code, 201);
  await new Promise(r => setTimeout(r, 3));
  await call('POST', {body: {name: 'Yusuf', text: 'Ameen'}});
  const {data} = await call('GET');
  assert.deepEqual(data.map(d => [d.name, d.text]), [['Yusuf', 'Ameen'], ['Aisha', 'Barakallahu lakuma']]);
});
test('empty, missing and oversized input', async () => {
  for (const body of [undefined, null, 'x', {}, {name: 'A'}, {name: '  ', text: 'hi'}, {name: {}, text: []}]) assert.equal((await call('POST', {body})).code, 400);
  const {data} = await call('POST', {body: {name: 'n'.repeat(99), text: '🤲'.repeat(999)}});
  assert.equal(data.name.length, 40); assert.equal([...data.text].length, 240);
});
test('only the private key can list as admin or delete', async () => {
  const {data: {id}} = await call('POST', {body: {name: 'A', text: 'B'}});
  for (const k of [undefined, '', 'wrong']) {
    assert.equal((await call('DELETE', {query: {id}, headers: {'x-key': k}})).code, 401);
    assert.equal((await call('GET', {query: {admin: '1'}, headers: {'x-key': k}})).code, 401);
  }
  assert.equal(hash.size, 1);
  assert.equal((await call('DELETE', {query: {id}, headers: {'x-key': KEY}})).code, 200);
  assert.equal(hash.size, 0);
  delete process.env.ADMIN_KEY;
  assert.equal((await call('DELETE', {query: {id}, headers: {'x-key': ''}})).code, 401);
  assert.equal((await call('DELETE', {query: {id}, headers: {'x-key': 'undefined'}})).code, 401);
});
test('one address cannot flood it', async () => {
  const codes = []; for (let i = 0; i < 32; i++) codes.push((await call('POST', {body: {name: 'A', text: 'B'}, headers: {'x-forwarded-for': '1.2.3.4'}})).code);
  assert.deepEqual(codes.slice(29), [201, 429, 429]);
  assert.equal((await call('POST', {body: {name: 'A', text: 'B'}, headers: {'x-forwarded-for': '5.6.7.8'}})).code, 201);
});
test('before storage is connected it says so', async () => {
  delete process.env.KV_REST_API_URL;
  assert.equal((await call('GET')).code, 503);
  process.env.STORAGE_KV_REST_API_URL = 'https://redis.test'; // Vercel can add a prefix
  assert.equal((await call('GET')).code, 200);
  delete process.env.STORAGE_KV_REST_API_URL;
});
