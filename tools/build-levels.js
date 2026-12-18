// Build web/data/levels.js from LEVEL_CURVE (web/engine/levels.js).
//   npm run levels
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVEL_CURVE, buildLevel } from '../web/engine/levels.js';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'data', 'levels.js');
const levels = LEVEL_CURVE.map((_, i) => buildLevel(i + 1));
const body = levels.map((l) => `  ${JSON.stringify(l)},`).join('\n');
writeFileSync(
  out,
  `// Built by \`npm run levels\` from LEVEL_CURVE in engine/levels.js. Don't edit by hand.\nexport const LEVELS = [\n${body}\n];\n`,
);
for (const l of levels) console.log(`level ${l.n}: ${l.size}x${l.size}, hardest step ${l.tech}`);
console.log(`wrote ${levels.length} levels`);
