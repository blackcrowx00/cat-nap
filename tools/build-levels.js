// Build web/data/levels.js from LEVEL_CURVE (web/engine/levels.js).
//   npm run levels              (about 3 minutes for 500 levels)
//   npm run levels -- --check   (rebuild in memory and fail if the file differs; CI runs this)
import { writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVEL_CURVE, buildLevel } from '../web/engine/levels.js';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'data', 'levels.js');
const levels = LEVEL_CURVE.map((_, i) => buildLevel(i + 1));
const body = levels.map((l) => `  ${JSON.stringify(l)},`).join('\n');
const text = `// Built by \`npm run levels\` from LEVEL_CURVE in engine/levels.js. Don't edit by hand.\nexport const LEVELS = [\n${body}\n];\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== text) {
    console.log('web/data/levels.js does not match a fresh build. Run npm run levels and commit the result.');
    process.exit(1);
  }
  console.log(`all ${levels.length} levels match a fresh build`);
} else {
  writeFileSync(out, text);
  for (const l of levels) console.log(`level ${l.n}: ${l.size}x${l.size}, hardest step ${l.tech}`);
  console.log(`wrote ${levels.length} levels`);
}
