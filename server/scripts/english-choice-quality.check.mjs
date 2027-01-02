import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEnglishChoice, prepareEnglishChoiceDictionary,conservativeGlossKeys } from '../utils/englishChoiceQuality.js';
const cards=[
 {id:1,language:'en',term:'to reject',translation_ru:'отклонять',theme:'глаголы',level:'B1'},
 {id:2,language:'en',term:'to turn down',translation_ru:'отклонять; убавлять',theme:'глаголы',level:'B1'},
 {id:3,language:'en',term:'to decline',translation_ru:'отказываться; отклонять',theme:'глаголы',level:'B1'},
 {id:4,language:'en',term:'to approve',translation_ru:'одобрять, утверждать',theme:'глаголы',level:'B1'},
 {id:5,language:'en',term:'to consider',translation_ru:'рассматривать, обдумывать',theme:'глаголы',level:'B1'},
 {id:6,language:'en',term:'to deny',translation_ru:'отрицать',theme:'глаголы',level:'B1'},
 {id:7,language:'en',term:'table',translation_ru:'стол',theme:'дом',level:'A1'},
 {id:8,language:'kz',term:'келу',translation_ru:'приходить',theme:'глаголы',level:'B1'},
];
const d=prepareEnglishChoiceDictionary(cards), identity=x=>[...x];
test('reviewed target uses standalone meaningful context and no synonyms treated as incorrect',()=>{
 const q=makeEnglishChoice(cards[0],d,true,identity);
 assert.equal(q.quality_kind,'reviewed_context'); assert.equal(q.correct_answer,'отклонить, не принять');
 assert.ok(q.context_sentence.includes('rejected'));assert.ok(q.options.includes('одобрить, дать разрешение'));
 assert.ok(!q.options.includes('отказаться от предложения (разг.)'));
});
test('unreviewed fallback excludes semicolon overlap, different language, unrelated noun',()=>{
 const q=makeEnglishChoice(cards[2],d,true,identity);
 assert.equal(q.quality_kind,'theme_fallback');assert.equal(q.options.length,4);
 assert.ok(!q.options.includes(cards[0].translation_ru));assert.ok(!q.options.includes(cards[1].translation_ru));
 assert.ok(!q.options.includes(cards[6].translation_ru));assert.ok(!q.options.includes(cards[7].translation_ru));
});
test('edited source gloss never silently uses stale reviewed meaning',()=>{
 const q=makeEnglishChoice({...cards[0],translation_ru:'отвергать'},d,true,identity);
 assert.equal(q.quality_kind,'theme_fallback');assert.equal(q.correct_answer,'отвергать');assert.ok(!q.context_sentence);
});
test('no random padding in tiny unrelated dictionary',()=>{
 const q=makeEnglishChoice(cards[2],prepareEnglishChoiceDictionary([cards[2],cards[6],cards[7]]),true,identity);
 assert.equal(q.options.length,1); // route filters this out rather than rating a trick question
});
test('semicolon is split for exclusion, parentheses do not count as standalone meaning',()=>{
 assert.deepEqual(conservativeGlossKeys('отклонять; убавлять (громкость)'),['отклонять','убавлять']);
});
