# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=fastest-bulk-iban-validator)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/arsalive-dot/fastest-bulk-iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=fastest-bulk-iban-validator)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/arsalive-dot/fastest-bulk-iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=fastest-bulk-iban-validator)

An entry for the make.fun bounty "Fastest Bulk IBAN Checksum Validator
in Node": validate roughly a hundred thousand candidate IBANs per test
by the ISO 13616 mod-97 rule, with the least CPU time winning.

`main.ts` (plain JavaScript, run as `node main.ts` on Node 22) reads the
one file in `/input` (or `$MAKEFUN_INPUT_DIR`) and writes one answer per
input line to `/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`): `CC VALID`,
`CC INVALID`, or `XX INVALID` when the line has fewer than two leading
ASCII letters once spaces are stripped and the rest upper-cased. A line
is valid when it is 15–34 characters, matches
`/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the rearranged number is 1 mod 97.

## How it is fast

- One pass over the raw input bytes: spaces are skipped and `a-z` is
  upper-cased as bytes arrive, so no per-line string is ever built and
  no regular expression or `BigInt` is used.
- The mod-97 remainder accumulates over the part after the first four
  characters while those four are kept as a small integer; the two are
  combined at the end of the line (the first four expand to exactly
  six decimal digits, and 10^6 mod 97 = 27).
- The running remainder is reduced only when it passes 10^13, so most
  characters cost one multiply-add and one comparison.
- Once a line is known invalid and its country code (or lack of one)
  is settled — a non-letter among the first two characters, a letter
  in the check digits, a 35th character, punctuation — the rest of
  the line is skipped with a bare scan for the newline.
- Answers are written byte by byte into a preallocated buffer.

Verified against the kit's public examples (brief, edges, and the
~95,000-line practice test), byte-identical across repeated runs, and
against an independent oracle on thousands of generated edge cases.
