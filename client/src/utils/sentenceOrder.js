// Match the same whitespace-delimited text the server uses to build tiles.
// IDs are selection identities only: swapping indistinguishable occurrences
// must not change the answer, feedback, score or recorded progress.
export function checkSentenceOrder(placed, sentence) {
  const expected = sentence.trim().split(/\s+/);
  const matches = placed.map((token, i) => token.text === expected[i]);
  return { matches, correct: placed.length === expected.length && matches.every(Boolean) };
}
