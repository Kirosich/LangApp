import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReverseQuestions,russianSenseKeys,overlaps} from '../utils/quizSenses.js';
const cards=[
 {id:1,language:'en',term:'to return',translation_ru:'возвращать(ся)',theme:'v'},
 {id:2,language:'en',term:'to come back',translation_ru:'возвращаться',theme:'v'},
 {id:3,language:'kz',term:'қайту',translation_ru:'возвращаться',theme:'v'},
 {id:4,language:'en',term:'to return something',translation_ru:'возвращать вещь',theme:'v'},
 {id:5,language:'en',term:'key',translation_ru:'ключ (от двери)',theme:'n'},
 {id:6,language:'en',term:'spring',translation_ru:'ключ (источник)',theme:'n'}
];
test('reflexive notation and qualifiers keep explicit senses distinct',()=>{
 assert.deepEqual(russianSenseKeys('возвращать(ся)'),['возвращать','возвращаться']);
 assert.ok(overlaps(russianSenseKeys('возвращаться'),russianSenseKeys('возвращать(ся)')));
 assert.equal(overlaps(russianSenseKeys('ключ (от двери)'),russianSenseKeys('ключ (источник)')),false);
});
test('return and come back are accepted in either order but not both asked in one round',()=>{
 for(const selected of [[cards[0],cards[1]],[cards[1],cards[0]]]){
  const questions=buildReverseQuestions(selected,cards);
  assert.equal(questions.length,1);
  assert.equal(questions[0].card_id,selected[0].id);
  assert.deepEqual(questions[0].accepted_answers,[{term:selected[1].term,card_id:selected[1].id}]);
  assert.ok(!questions[0].term.includes('return')&&!questions[0].term.includes('come back'));
 }
 assert.equal(buildReverseQuestions([cards[4],cards[5]],cards).length,2);
 assert.deepEqual(buildReverseQuestions([cards[4]],cards)[0].accepted_answers,[]);
});
test('a gloss containing a Latin answer note does not reveal a target or alternate',()=>{
 const card={id:7,language:'en',term:'to come back',translation_ru:'возвращаться (return)',theme:'v'};
 const q=buildReverseQuestions([card],[card,...cards])[0];
 assert.equal(q.term,'возвращаться');
 assert.ok(q.accepted_answers.some(a=>a.term==='to return'));
});
