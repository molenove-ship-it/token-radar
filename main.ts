// Token-radar-01, rewritten from scratch: a Node 22 entrypoint that turns the sealed snapshot
// into a ranked board, a dashboard and a dossier, using only the standard library. It scores
// every pre-token protocol with the model in lib/model.ts, writes the ranked board to board.json,
// the dashboard's data to data.js, copies this repo's dashboard/ and screenshots/ into the
// output, and finishes with dossier.json, the summary the judge reads, built by the vendored
// make.fun library. The dashboard itself is a static page with no framework and no network: its
// index.html, app.css and app.js read the data.js this program writes from the same board.
// The gate's shape is fixed: the watchlist must be covered, the model must be stated and every
// protocol needs a farm plan. Change the model, the page or the plan; keep the shape.
// When you run it outside the grader's container, MAKEFUN_OUTPUT_DIR takes the place of /output:
//   mkdir -p out && node main.ts --input ../input/snapshot.json --output out

import fs from 'node:fs';
import path from 'node:path';
import { buildRadar, boardIssue, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier as makeDossier } from './vendor/makefun-board.ts';

const repoRoot = import.meta.dirname;

// The scorer's own limits (reference/gate.json): the text cap shapes the bytes, the rest refuse.
const MAX_TEXT_BYTES = 65_536;
const SHOT_LIMITS = { max: 4, max_bytes: 524_288 };
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

// The value after --name, or after --name=, or the fallback when neither is given.
function flag(name: string, fallback: string): string {
  const wanted = `--${name}`;
  for (let i = 2; i < process.argv.length; i += 1) {
    const token = process.argv[i];
    if (token === undefined) continue;
    if (token === wanted && i + 1 < process.argv.length) return process.argv[i + 1] as string;
    if (token.startsWith(`${wanted}=`)) return token.slice(wanted.length + 1);
  }
  return fallback;
}

const inputGiven = flag('input', '/input');
const snapshotPath = inputGiven.endsWith('.json') ? inputGiven : path.join(inputGiven, 'snapshot.json');
if (!fs.existsSync(snapshotPath)) {
  process.stderr.write(`token radar: no snapshot found at ${snapshotPath}; pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2); // the snapshot is missing
}
const outDir = flag('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const data = parseSnapshot(fs.readFileSync(snapshotPath, 'utf8'));
const { board, radar } = buildRadar(data);
const problem = boardIssue(board, data);
if (problem !== null) {
  process.stderr.write(`token radar: the model produced a board the gate rejects: ${problem}\n`);
  process.exit(1); // the gate refused the board
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
fs.writeFileSync(path.join(outDir, 'data.js'), dataScript(radar));

// Copy a directory's regular files into `dest`, skipping names that start with a dot.
function copyDir(src: string, dest: string): string[] {
  const moved: string[] = [];
  if (!fs.existsSync(src)) return moved;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src)) {
    if (entry[0] === '.') continue;
    const origin = path.join(src, entry);
    if (!fs.statSync(origin).isFile()) continue;
    fs.copyFileSync(origin, path.join(dest, entry));
    moved.push(entry);
  }
  return moved;
}

copyDir(path.join(repoRoot, 'dashboard'), path.join(outDir, 'dashboard'));
const images = copyDir(path.join(repoRoot, 'screenshots'), path.join(outDir, 'screenshots'));
if (images.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds only ${images.length} image${images.length === 1 ? '' : 's'}; hand in 3 — the board, a detail view and a filtered view\n`);
  process.exit(1); // fewer than three screenshots
}
for (const name of images) {
  if (!SHOT_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: names use letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1); // a screenshot name is invalid
  }
}

// The dossier goes last: the scorer rebuilds it from this output and compares bytes.
const dossier = makeDossier(outDir, {
  text_max_bytes: MAX_TEXT_BYTES,
  screenshots: SHOT_LIMITS,
  dashboard: { max_files: 400, max_bytes: 4_194_304 },
});
fs.writeFileSync(path.join(outDir, 'dossier.json'), dossier);

const report =
  `token radar: read ${data.protocols.length} protocols (${data.watchlist.length} on the watchlist); scored ${board.length} rows, ${radar.early_size} of them early, ${radar.live_size} live set aside\n` +
  `token radar: files written — ${path.join(outDir, 'board.json')}, ${path.join(outDir, 'data.js')}, ${path.join(outDir, 'dashboard')} (3 files), ${path.join(outDir, 'screenshots')} (${images.length} images), ${path.join(outDir, 'dossier.json')}\n`;
process.stdout.write(report);
