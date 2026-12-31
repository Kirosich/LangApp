import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSentenceOrder } from '../src/utils/sentenceOrder.js';

const sentence = 'I tried to persuade him to stay.';
const tiles = sentence.split(' ').map((text, id) => ({ text, id }));
const order = (...ids) => ids.map(id => tiles[id]);

test('both orders of identical to tiles are fully correct', () => {
  for (const answer of [order(0, 1, 2, 3, 4, 5, 6), order(0, 1, 5, 3, 4, 2, 6)]) {
    assert.deepEqual(checkSentenceOrder(answer, sentence), { matches: Array(7).fill(true), correct: true });
  }
});
test('different words in the wrong positions remain incorrect', () => {
  assert.deepEqual(checkSentenceOrder(order(0, 1, 5, 4, 3, 2, 6), sentence), {
    matches: [true, true, true, false, false, true, true], correct: false
  });
});
test('incomplete and extra answers are not correct', () => {
  assert.equal(checkSentenceOrder(tiles.slice(0, -1), sentence).correct, false);
  assert.equal(checkSentenceOrder([...tiles, tiles[0]], sentence).correct, false);
});
test('whitespace is tokenized like the server; case and punctuation remain distinct', () => {
  assert.equal(checkSentenceOrder(tiles, '  I tried\tto persuade him\n to stay.  ').correct, true);
  assert.equal(checkSentenceOrder([...tiles.slice(0, -1), {text:'stay'}], sentence).correct, false);
  assert.equal(checkSentenceOrder([{text:'i'}, ...tiles.slice(1)], sentence).correct, false);
});
test('identical words in Kazakh are interchangeable too', () => {
  const words = [{id:2,text:'де'},{id:1,text:'мен'},{id:0,text:'де'}];
  assert.deepEqual(checkSentenceOrder(words, 'де мен де'), {matches:[true,true,true],correct:true});
});
