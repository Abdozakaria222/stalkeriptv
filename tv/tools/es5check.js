/* Strict ES5 gate for the Tizen build.
 * 1. every file must parse as ECMAScript 5 (acorn, ecmaVersion 5): no let/const, arrows, classes, template strings, for-of ...
 * 2. warns about runtime APIs that do not exist on the oldest supported TV engine (Tizen 4.0 = Chromium 56)
 * usage: node es5check.js file.js [file2.js ...]   (exit code 1 on a syntax error) */
'use strict';
var fs = require('fs'), path = require('path');
function findAcorn() {
  var c = [process.env.ACORN, 'acorn', '/opt/npm-tools/node_modules/acorn'];
  for (var i = 0; i < c.length; i++) { if (!c[i]) continue; try { return require(c[i]); } catch (e) {} }
  return null;
}
var acorn = findAcorn(), bad = 0;
/* APIs newer than Chromium 56 (or unreliable on Tizen): keep them out of the TV code */
var RISKY = [
  [/\bAbortController\b/, 'AbortController (Chrome 66+)'], [/\brequestIdleCallback\b/, 'requestIdleCallback'],
  [/\.includes\(/, 'Array/String.prototype.includes (ES2016)'], [/\bObject\.(assign|entries|values)\(/, 'Object.assign/entries/values (ES2015+)'],
  [/\.padStart\(|\.padEnd\(/, 'padStart/padEnd (ES2017)'], [/\.flat\(|\.flatMap\(/, 'flat/flatMap (ES2019)'], [/\bArray\.from\(/, 'Array.from (ES2015)'],
  [/\bIntersectionObserver\b/, 'IntersectionObserver (Chrome 58+)'], [/\bResizeObserver\b/, 'ResizeObserver (Chrome 64+)'], [/\bstructuredClone\b/, 'structuredClone'],
  [/['"]\\u206[6-9]/, 'U+2066-2069 bidi isolates (Chromium 69 does not know them and writes the letters backwards: use U+202A/202B ... U+202C)'],
  [/\.finally\(/, 'Promise.prototype.finally (Chrome 63+)'], [/\bnew\s+(Map|Set|WeakMap|Symbol)\b/, 'Map/Set/WeakMap/Symbol (fine on 56, but keep the code ES5-style)']
];
process.argv.slice(2).forEach(function (f) {
  var src = fs.readFileSync(f, 'utf8');
  if (!acorn) { console.log('es5check: acorn not found - syntax check skipped for ' + path.basename(f)); return; }
  try { acorn.parse(src, { ecmaVersion: 5, sourceType: 'script' }); }
  catch (e) { bad++; console.error('ES5 SYNTAX ERROR ' + f + ': ' + e.message); return; }
  if (/all\.js$/.test(f)) { console.log('es5check: ' + path.basename(f) + ' OK'); return; }
  var warn = [];
  src.split('\n').forEach(function (line, i) { RISKY.forEach(function (r) { if (r[0].test(line) && !/es5-ok/.test(line)) warn.push('  line ' + (i + 1) + ': ' + r[1]); }); });
  console.log('es5check: ' + path.basename(f) + ' OK' + (warn.length ? ' (API warnings)\n' + warn.join('\n') : ''));
});
if (bad) process.exit(1);
