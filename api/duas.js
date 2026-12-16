// Guests' duas, kept in the Upstash Redis store connected in Vercel.
// GET = everyone's duas · POST {name, text} = add one · DELETE ?id= = remove one (needs ADMIN_KEY)
const {createHash, randomUUID, timingSafeEqual} = require('node:crypto');

const env = re => process.env[Object.keys(process.env).find(k => re.test(k))]; // Vercel may put a prefix on these names
async function redis(...commands) {
  const r = await fetch(env(/(KV_REST_API|REDIS_REST)_URL$/) + '/pipeline', {
    method: 'POST', body: JSON.stringify(commands),
    headers: {Authorization: 'Bearer ' + env(/(KV_REST_API|REDIS_REST)_TOKEN$/)}});
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error(x.error); return x.result; });
}
const clean = (s, max) => typeof s === 'string' ? [...s.replace(/[\s\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim()].slice(0, max).join('') : '';
const sha = s => createHash('sha256').update(s).digest();
const isCouple = req => !!process.env.ADMIN_KEY && timingSafeEqual(sha(String(req.headers['x-key'] ?? '')), sha(process.env.ADMIN_KEY));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!env(/(KV_REST_API|REDIS_REST)_URL$/)) return res.status(503).json({error: 'Storage is not connected yet'});
  try {
    if (req.method === 'GET') {
      if (req.query.admin && !isCouple(req)) return res.status(401).json({error: 'Wrong key'});
      const [flat] = await redis(['HGETALL', 'duas']), out = [];
      for (let i = 0; i < flat.length; i += 2) out.push({id: flat[i], ...JSON.parse(flat[i + 1])});
      if (!req.query.admin) res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=30');
      return res.status(200).json(out.sort((a, b) => b.t - a.t).slice(0, req.query.admin ? undefined : 300));
    }
    if (req.method === 'POST') {
      let b; try { b = req.body; } catch {} // Vercel throws here on broken JSON
      const name = clean(b?.name, 40), text = clean(b?.text, 240);
      if (!name || !text) return res.status(400).json({error: 'Name and dua are both needed'});
      // many guests share one mobile or hall Wi-Fi address, so the limit is generous
      const rl = 'duas:ip:' + String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
      const [hits, , total] = await redis(['INCR', rl], ['EXPIRE', rl, 600], ['HLEN', 'duas']);
      if (hits > 30 || total >= 3000) return res.status(429).json({error: 'Too many duas just now'});
      const id = randomUUID(), dua = {name, text, t: Date.now()};
      await redis(['HSET', 'duas', id, JSON.stringify(dua)]);
      return res.status(201).json({id, ...dua});
    }
    if (req.method === 'DELETE') {
      if (!isCouple(req)) return res.status(401).json({error: 'Wrong key'});
      await redis(['HDEL', 'duas', String(req.query.id)]);
      return res.status(200).json({ok: true});
    }
    return res.status(405).json({error: 'Not allowed'});
  } catch (e) {
    console.error(e);
    return res.status(500).json({error: 'Could not reach the storage'});
  }
};
