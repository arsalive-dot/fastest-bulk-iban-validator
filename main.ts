import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Fastest Bulk IBAN Checksum Validator.
//
// One pass over the raw input bytes. Spaces are skipped and a-z is
// upper-cased as bytes arrive, so no per-line string is ever built.
// The mod-97 remainder is accumulated over the part after the first
// four characters while the first four are kept as a small integer;
// at the end of a line the two are combined, because the rearranged
// IBAN is (rest)(first four) and the first four expand to exactly
// six decimal digits (two letters worth two digits each, then the two
// check digits), and 10^6 mod 97 = 27. The running remainder is only
// reduced when it grows past 10^13 (one more letter step stays under
// 10^15, far inside exact-integer range; measured faster than 10^11),
// so most characters cost one multiply-add and one comparison.
// As soon as a line is known to be invalid and its country code (or
// the lack of one) is settled, the rest of the line is skipped with a
// bare scan for the newline. Answers are written byte by byte into a
// preallocated buffer that grows only if a test is mostly empty lines.

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

let out = Buffer.allocUnsafe(n + 64);
let op = 0;
let i = 0;

while (i < n) {
  if (op + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 64);
    out.copy(bigger, 0, 0, op);
    out = bigger;
  }

  let pos = 0; // non-space characters seen on this line
  let c0 = 0; // first character, upper-cased
  let c1 = 0; // second character, upper-cased
  let prefix = 0; // first four characters as a six-digit number
  let rem = 0; // running value of the rest, mod 97 once reduced
  let bad = 0; // pattern or length already broken

  while (i < n) {
    let b = buf[i++];
    if (b === 10) break; // LF ends the line
    if (b === 32) continue; // spaces are stripped
    if (b >= 97 && b <= 122) b -= 32; // a-z only; '{' stays '{'

    if (pos < 2) {
      if (pos === 0) c0 = b;
      else c1 = b;
      if (b < 65 || b > 90) {
        // Fewer than two leading ASCII letters: XX INVALID whatever
        // follows, so skip straight to the newline.
        bad = 2;
        while (i < n && buf[i] !== 10) i++;
        if (i < n) i++;
        break;
      }
      prefix = prefix * 100 + (b - 55); // A=10 .. Z=35
    } else if (pos < 4) {
      if (b < 48 || b > 57) {
        bad = 1; // a letter or worse in the check digits
        while (i < n && buf[i] !== 10) i++;
        if (i < n) i++;
        break;
      }
      prefix = prefix * 10 + (b - 48);
    } else if (pos === 34) {
      bad = 1; // 35th character: too long whatever follows
      while (i < n && buf[i] !== 10) i++;
      if (i < n) i++;
      break;
    } else if (b >= 48 && b <= 57) {
      rem = rem * 10 + (b - 48);
      if (rem > 10000000000000) rem %= 97;
    } else if (b >= 65 && b <= 90) {
      rem = rem * 100 + (b - 55);
      if (rem > 10000000000000) rem %= 97;
    } else {
      bad = 1; // punctuation or a letter outside A-Z
      while (i < n && buf[i] !== 10) i++;
      if (i < n) i++;
      break;
    }
    pos++;
  }

  if (bad === 2 || pos < 2) {
    // XX INVALID
    out[op] = 88; out[op + 1] = 88; out[op + 2] = 32;
    out[op + 3] = 73; out[op + 4] = 78; out[op + 5] = 86;
    out[op + 6] = 65; out[op + 7] = 76; out[op + 8] = 73;
    out[op + 9] = 68; out[op + 10] = 10;
    op += 11;
  } else if (
    bad === 0 &&
    pos >= 15 &&
    ((rem % 97) * 27 + prefix) % 97 === 1
  ) {
    // CC VALID
    out[op] = c0; out[op + 1] = c1; out[op + 2] = 32;
    out[op + 3] = 86; out[op + 4] = 65; out[op + 5] = 76;
    out[op + 6] = 73; out[op + 7] = 68; out[op + 8] = 10;
    op += 9;
  } else {
    // CC INVALID
    out[op] = c0; out[op + 1] = c1; out[op + 2] = 32;
    out[op + 3] = 73; out[op + 4] = 78; out[op + 5] = 86;
    out[op + 6] = 65; out[op + 7] = 76; out[op + 8] = 73;
    out[op + 9] = 68; out[op + 10] = 10;
    op += 11;
  }
}

writeFileSync(
  outDir + '/' + name.replace(/\.in$/, '.out'),
  out.subarray(0, op),
);
