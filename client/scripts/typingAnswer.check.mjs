import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTypingAnswer } from '../src/utils/typingAnswer.js';
import { phraseCandidate,summarize } from '../src/utils/learningFlow.js';
const target = {expected_answer:'to come back',prompt_language:'ru',accepted_answers:[{term:'to return',card_id:2}]};
test('return is a valid alternate, not recall of the exact target',()=>{
 for (const strict of [true,false]) {
  assert.equal(evaluateTypingAnswer(target,'return',strict).outcome,'alternate');
  assert.equal(evaluateTypingAnswer(target,'To RETURN!',strict).correct,true);
  assert.equal(evaluateTypingAnswer(target,'come back',strict).outcome,'correct');
  assert.equal(evaluateTypingAnswer(target,'returning',strict).correct,false);
  assert.equal(evaluateTypingAnswer(target,'retrun',strict).correct,false);
 }
 assert.equal(evaluateTypingAnswer({expected_answer:'to return',prompt_language:'ru',accepted_answers:[{term:'to come back'}]},'come back',true).outcome,'alternate');
 assert.equal(evaluateTypingAnswer({expected_answer:'возвращать(ся)',prompt_language:'en'},'возвращаться',false).correct,true);
});
test('valid synonyms are counted separately, not offered as an exact recalled phrase',()=>{
 const ev=[{kind:'typing',cardId:1,term:'to come back',correct:true,answerKind:'alternate'}];
 assert.equal(summarize(ev).quiz.typing.correct,1);
 assert.equal(summarize(ev).typingAlternates,1);
 assert.equal(phraseCandidate(ev),null);
});
