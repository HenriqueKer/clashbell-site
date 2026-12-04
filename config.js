// Public config (safe to expose: the publishable key can only insert trial sign-ups and call token RPCs).
window.CONFIG = {
  supabaseUrl: 'https://wgxqweltpvypxolzoxvr.supabase.co',
  anonKey: 'sb_publishable_IrfVZkW2aebndhx3cGnToQ_CpJ4nKoi',
  indexUrl: 'https://wgxqweltpvypxolzoxvr.supabase.co/storage/v1/object/public/clashbell/index.json',
  // illustrative data only for local/preview hosts (never on the real domain)
  // Paddle client-side token (public by design; Paddle → Developer tools → Authentication → Client-side tokens).
  // Needed only to open checkouts: Paddle sends payers to https://clashbell.com/?_ptxn=txn_…
  paddleToken: 'live_bb6e8c20a2bfd592ea6d27188fb',
  paddleEnv: 'production',
  // Yearly plans are bought on manage.html through the Paddle.js overlay (custom_data.manage_token links the subscription).
  yearlyPrices: { starter: 'pri_01m919pqfc27rd34e0j4c35rk9', pro: 'pri_01m919pqpzextepz72d085mc60', agency: 'pri_01m919pqy5p85w7n20mjamh4fe' },
  demoIndexUrl: /^(file:|http:\/\/localhost|http:\/\/127\.|https:\/\/[a-z0-9-]+\.github\.io)/i.test(location.href) ? 'data/demo-index.json' : null,
};
