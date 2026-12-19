import { Category, Diagnostic } from './provider';

const rules: [RegExp, Category][] = [
  [
    /executable doesn't exist|missing dependencies|browserType\.launch|ENOENT|EACCES|out of memory/i,
    'environment issue',
  ],
  [/toHaveScreenshot\(|toMatchSnapshot\(/i, 'visual regression'],
  [/net::|ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|fetch failed|socket hang up/i, 'network failure'],
  [
    /strict mode violation|waiting for (?:locator|getBy)|element\(s\) not found|resolved to \d+ elements|no element found/i,
    'locator issue',
  ],
  [
    /possible application defect|internal server error|(?:HTTP|status(?: code)?|received:)\s*5\d\d\b|uncaught (?:type|reference)?error/i,
    'possible application defect',
  ],
  [/timeout|timed out/i, 'timeout'],
  [/expect\(|assertion|expected:/i, 'assertion failure'],
];

// Only constants cross this boundary, including when a message contains arbitrary test data.
export function diagnose(status: Diagnostic['status'], message: string): Diagnostic {
  const category =
    rules.find(([pattern]) => pattern.test(message))?.[1] ??
    (status === 'timedOut' ? 'timeout' : 'unknown');
  const operation = /\.goto(?:\(|:)/i.test(message)
    ? 'navigation'
    : /\.click(?:\(|:)/i.test(message)
      ? 'click'
      : /\.fill(?:\(|:)/i.test(message)
        ? 'fill'
        : /expect\(/i.test(message)
          ? 'assertion'
          : /request\./i.test(message)
            ? 'request'
            : 'unknown';
  return { category, status, operation };
}
