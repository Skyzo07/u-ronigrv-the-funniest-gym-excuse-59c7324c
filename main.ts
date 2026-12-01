// The Funniest Gym Excuse — entry program.
//
// The program writes one line to /output/entry.txt: the funniest excuse
// for skipping the gym today. It holds the line as a single constant,
// checks it against the grader's gate (UTF-8 text, 1 to 200 characters
// by code point, one line, not only whitespace, no leading or trailing
// whitespace), writes it with no trailing newline, and reads the file
// back to prove the bytes on disk are exactly the line it validated.
//
// The line: the dog sat on the gym shoes — and the dog, unlike the
// owner, has never looked that committed to anything. The excuse is
// stated up front ("Skipping the gym today"), the specific detail is
// the dog on the shoes, and the payoff lands on the last few words.
// It was picked from 16 drafted candidates, scored against the judge's
// brief in order (see candidates.md, kept outside this repo). The
// three-model CrowLLM panel was unusable that day (503/429 on every
// model, twice), so the pick is the honest internal winner; the failure
// is recorded in panel-results.json with no scores faked. One
// improvement round tried three tighter cuts of the winner; each one
// bought tightness by spending a point on an earlier, higher-ranked
// criterion, so the original ships unchanged.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// The excuse, exactly as it will be judged.
const LINE =
  "Skipping the gym today \u2014 my dog sat on my gym shoes and honestly, " +
  "he's never looked that committed to anything before.";

const OUT_PATH = "/output/entry.txt";
const GATE_MIN = 1;
const GATE_MAX = 200;

function reject(why: string): never {
  throw new Error(`local gate rejected the entry: ${why}`);
}

// The gate, the way the sealed scorer applies it: count code points,
// not bytes; one line; real content; clean edges; real UTF-8.
function checkGate(text: string): void {
  const length = [...text].length;
  if (length < GATE_MIN || length > GATE_MAX) {
    reject(`length ${length} is outside the ${GATE_MIN}-${GATE_MAX} range`);
  }
  if (/[\r\n]/.test(text)) {
    reject("the entry must be a single line");
  }
  if (text.trim().length === 0) {
    reject("the entry must not be only whitespace");
  }
  if (text.trim() !== text) {
    reject("the entry must not start or end with whitespace");
  }
  // No control characters anywhere: the entry is plain readable text.
  for (const ch of text) {
    if (ch.codePointAt(0)! < 0x20) {
      reject(`the entry contains a control character (U+${ch
        .codePointAt(0)!
        .toString(16)
        .padStart(4, "0")})`);
    }
  }
  const encoded = new TextEncoder().encode(text);
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(encoded);
  if (decoded !== text) {
    reject("the entry is not valid UTF-8");
  }
}

checkGate(LINE);

mkdirSync("/output", { recursive: true });
writeFileSync(OUT_PATH, LINE, "utf8");

// Prove the write: read it back as raw bytes, decode them strictly,
// and compare byte for byte, including the byte length and the absence
// of a trailing newline.
const raw = readFileSync(OUT_PATH);
const written = new TextDecoder("utf-8", { fatal: true }).decode(raw);
if (written !== LINE) {
  reject("entry.txt does not match the validated line");
}
if (Buffer.byteLength(written, "utf8") !== Buffer.byteLength(LINE, "utf8")) {
  reject("entry.txt byte length does not match the validated line");
}
if (written.endsWith("\n")) {
  reject("entry.txt must not end with a newline");
}

console.log(
  `wrote ${[...LINE].length} chars (${Buffer.byteLength(LINE, "utf8")} bytes) to ${OUT_PATH}`,
);
