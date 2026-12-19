export function visualConfig(env = process.env) {
  const provider = env.VISUAL_PROVIDER || 'playwright';
  if (provider !== 'playwright' && provider !== 'applitools')
    throw new Error('Unknown VISUAL_PROVIDER');
  const ratio = Number(env.VISUAL_MAX_DIFF_PIXEL_RATIO || '0');
  if (!Number.isFinite(ratio) || ratio < 0 || ratio >= 1)
    throw new Error('Visual difference ratio must be in [0, 1).');
  const fullPage = env.VISUAL_FULL_PAGE ?? 'false';
  if (!['true', 'false'].includes(fullPage)) throw new Error('Invalid VISUAL_FULL_PAGE');
  if (
    provider === 'applitools' &&
    (env.APPLITOOLS_ALLOW_UPLOAD !== 'true' || !env.APPLITOOLS_API_KEY?.trim())
  )
    throw new Error('Applitools requires explicit APPLITOOLS_ALLOW_UPLOAD=true and an API key.');
  return { provider, fullPage: fullPage === 'true', ratio };
}
