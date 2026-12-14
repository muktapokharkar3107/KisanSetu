export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.DATA_GOV_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Mandi data is not configured. Check DATA_GOV_API_KEY in the hosting environment.'
    });
  }

  const { state, district, commodity, limit = '50' } = req.query;
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const params = new URLSearchParams({
    'api-key': apiKey,
    format: 'json',
    limit: String(safeLimit)
  });

  if (state) params.set('filters[state]', String(state));
  if (district) params.set('filters[district]', String(district));
  if (commodity) params.set('filters[commodity]', String(commodity));

  try {
    const upstream = await fetch(
      `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?${params}`,
      { signal: AbortSignal.timeout(15000) }
    );

    if (!upstream.ok) {
      const rawMessage = (await upstream.text()).slice(0, 500);
      const safeMessage = rawMessage
        .replaceAll(apiKey, '[hidden]')
        .replace(/https?:\/\/[^\s"'<>]+/g, '[upstream link]')
        .slice(0, 240);

      console.error('Mandi provider response:', {
        status: upstream.status,
        message: safeMessage
      });

      return res.status(502).json({
        error: 'The government mandi service rejected the request.',
        upstreamStatus: upstream.status,
        providerMessage: safeMessage || 'No error message was provided.'
      });
    }

    const data = await upstream.json();

    return res.status(200).json({
      source: 'data.gov.in',
      fetchedAt: new Date().toISOString(),
      total: data.total ?? null,
      records: Array.isArray(data.records) ? data.records : []
    });
  } catch (error) {
    const cause = error?.cause || {};
    const safeMessage = String(error?.message || 'Unknown request error')
      .replaceAll(apiKey, '[hidden]')
      .slice(0, 200);
    const causeMessage = String(cause?.message || '')
      .replaceAll(apiKey, '[hidden]')
      .slice(0, 200);
    const causeCode = String(cause?.code || cause?.errno || '')
      .replaceAll(apiKey, '[hidden]')
      .slice(0, 80);

    console.error('Mandi request failed:', {
      name: error?.name || 'Error',
      message: safeMessage,
      causeCode,
      causeMessage
    });

    return res.status(502).json({
      error: 'Could not complete the request to the government mandi service.',
      diagnostic: safeMessage,
      causeCode: causeCode || null,
      causeMessage: causeMessage || null
    });
  }
}
