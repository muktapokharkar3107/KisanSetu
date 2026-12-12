export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const apiKey = process.env.DATA_GOV_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Mandi data is not configured yet. Add DATA_GOV_API_KEY in your hosting environment variables.' });
  const { state, district, commodity, limit = '50' } = req.query;
  const params = new URLSearchParams({ 'api-key': apiKey, format: 'json', limit: String(Math.min(Number(limit) || 50, 100)) });
  if (state) params.set('filters[state]', state);
  if (district) params.set('filters[district]', district);
  if (commodity) params.set('filters[commodity]', commodity);
  try {
    const upstream = await fetch(`https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?${params}`);
    if (!upstream.ok) return res.status(502).json({ error: `Government data service returned ${upstream.status}` });
    const data = await upstream.json();
    return res.status(200).json({ source: 'data.gov.in', fetchedAt: new Date().toISOString(), total: data.total ?? null, records: data.records ?? [] });
  } catch (error) {
    return res.status(502).json({ error: 'Unable to reach the government mandi data service.' });
  }
}
