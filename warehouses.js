export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return res.status(503).json({ error: 'Warehouse database is not configured yet. Add Supabase environment variables.' });
  try {
    const response = await fetch(`${url}/rest/v1/warehouses?select=id,name,state,district,address,storage_type,crops,capacity_quintals,rent_per_quintal_week,contact,verified,updated_at&verified=eq.true&order=updated_at.desc`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    if (!response.ok) return res.status(502).json({ error: 'Could not load verified warehouse records.' });
    return res.status(200).json({ source: 'KisanSetu verified warehouse database', records: await response.json() });
  } catch {
    return res.status(502).json({ error: 'Unable to reach the warehouse database.' });
  }
}
