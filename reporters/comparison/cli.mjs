import { argv } from 'node:process';
import { log } from 'node:console';
import { build } from './build.mjs';

const sauce = argv[2] === 'sauce';
const roots = sauce ? ['sauce-results/visual', 'sauce-results/experiments'] : ['visual-results'];
const output = sauce ? 'sauce-reports/compare' : 'visual-results/comparison';
const count = await build(roots, output);
log(`Found ${count} image comparisons. Open ${output}/index.html`);
