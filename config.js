// Public config (safe to expose: the publishable key can only insert trial sign-ups and call token RPCs).
window.CONFIG = {
  supabaseUrl: 'https://wgxqweltpvypxolzoxvr.supabase.co',
  anonKey: 'sb_publishable_IrfVZkW2aebndhx3cGnToQ_CpJ4nKoi',
  indexUrl: 'https://wgxqweltpvypxolzoxvr.supabase.co/storage/v1/object/public/clashbell/index.json',
  // illustrative data only for local/preview hosts (never on the real domain)
  demoIndexUrl: /^(file:|http:\/\/localhost|http:\/\/127\.|https:\/\/[a-z0-9-]+\.github\.io)/i.test(location.href) ? 'data/demo-index.json' : null,
};
