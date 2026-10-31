// Reuse the real-game alpha lifecycle, geometry, capture and serialized GPU checks.
process.env.ALPHA_COVERAGE_TRIAL = '1';
await import('./jacaranda-alpha-trial.mjs');
