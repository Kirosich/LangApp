// Splits two similar words into a shared prefix, a shared suffix, and
// the differing middle part — used to highlight exactly which letters
// changed between a wrong answer and the correct one (e.g. балаың vs
// балаң: same "бала", differing "ың" vs "ң").
export function diffForms(wrong, correct) {
  const a = wrong ?? '';
  const b = correct ?? '';
  let prefix = 0;
  const maxPrefix = Math.min(a.length, b.length);
  while (prefix < maxPrefix && a[prefix] === b[prefix]) prefix += 1;

  let suffix = 0;
  const maxSuffix = Math.min(a.length, b.length) - prefix;
  while (suffix < maxSuffix && a[a.length - 1 - suffix] === b[b.length - 1 - suffix]) suffix += 1;

  return {
    prefix: a.slice(0, prefix),
    wrongMid: a.slice(prefix, a.length - suffix),
    correctMid: b.slice(prefix, b.length - suffix),
    suffix: a.slice(a.length - suffix)
  };
}
