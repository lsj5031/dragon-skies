// Same real-game lifecycle and GPU gates, with the opaque canvas boundary isolated.
process.env.ALPHA_COVERAGE_TRIAL = '1';
process.env.ALPHA_COMPOSITE_TRIAL = '1';
await import('./jacaranda-alpha-trial.mjs');
