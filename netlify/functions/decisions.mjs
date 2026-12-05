import { getUser, verifyRequestOrigin } from '@netlify/identity';
import { getDatabase } from '@netlify/database';

const keys = ['discovered', 'implemented', 'sources', 'people', 'functions', 'meetings', 'repealed', 'timezone'];
export function validateInputs(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const clean = {};
  for (const key of keys) {
    const value = input[key] ?? '';
    if (typeof value !== 'string' || value.length > 100) return null;
    clean[key] = value;
  }
  for (const key of ['sources', 'people', 'functions', 'meetings']) {
    if (clean[key] !== '' && (!/^\d{1,9}$/.test(clean[key]) || Number(clean[key]) > 100000000)) return null;
  }
  for (const key of ['discovered', 'implemented']) {
    if (clean[key] && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(clean[key]) || !Number.isFinite(Date.parse(clean[key])))) return null;
  }
  if (!['', 'Yes', 'No'].includes(clean.repealed)) return null;
  if (clean.discovered && clean.implemented && clean.implemented < clean.discovered) return null;
  return clean;
}
export default async (request) => {
  const user = await getUser();
  if (!user) return new Response('Please sign in.', {status: 401});
  const db = getDatabase();
  if (request.method === 'GET') {
    const rows = user.roles?.includes('admin')
      ? await db.sql`SELECT id, owner_email, inputs, created_at FROM decision_records ORDER BY created_at DESC LIMIT 500`
      : await db.sql`SELECT id, owner_email, inputs, created_at FROM decision_records WHERE owner_id = ${user.id} ORDER BY created_at DESC LIMIT 500`;
    return Response.json({records: rows, admin: user.roles?.includes('admin') === true}, {headers:{'Cache-Control':'no-store'}});
  }
  if (request.method !== 'POST') return new Response('Method not allowed', {status: 405});
  try { verifyRequestOrigin(request); } catch { return new Response('Forbidden', {status: 403}); }
  let payload;
  try { payload = await request.json(); } catch { return new Response('Invalid request', {status: 400}); }
  const inputs = validateInputs(payload);
  if (!inputs || !user.email) return new Response('Invalid inputs', {status: 400});
  await db.sql`INSERT INTO decision_records (owner_id, owner_email, inputs) VALUES (${user.id}, ${user.email}, ${JSON.stringify(inputs)}::jsonb)`;
  return Response.json({saved:true}, {headers:{'Cache-Control':'no-store'}});
};
