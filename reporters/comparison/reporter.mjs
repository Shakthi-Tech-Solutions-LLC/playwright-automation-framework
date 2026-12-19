import { build } from './build.mjs';
import { warn } from 'node:console';
import { join } from 'node:path';

export default class ComparisonReporter {
  printsToStdio() {
    return false;
  }
  onBegin(config) {
    this.root = config.projects[0]?.outputDir;
  }
  onTestEnd() {
    this.ran = true;
  }
  async onEnd() {
    if (!this.root || !this.ran) return;
    try {
      await build([this.root], join(this.root, 'comparison'));
    } catch {
      warn('Could not generate the local comparison viewer. See the original Playwright report.');
    }
  }
}
