import test from 'node:test';
import assert from 'node:assert/strict';
import {englishForwardAnswers} from '../src/utils/englishGloss.js';
import {englishForwardAnswers as server} from '../../server/utils/englishGloss.js';
import {evaluateTypingAnswer} from '../src/utils/typingAnswer.js';
test('each independently listed English→Russian meaning works; server/client consistent',()=>{
 for(const expected_answer of ['отклонять; убавлять','апельсин; оранжевый','время; раз','опоздать на; скучать','пахнуть; нюхать']){
  const q={expected_answer,language:'en',prompt_language:'en'};
  assert.deepEqual(englishForwardAnswers(expected_answer),server(expected_answer));
  for(const v of expected_answer.split(';').map(x=>x.trim()))assert.equal(evaluateTypingAnswer(q,v,false).outcome,'correct');
 }
});
test('explanatory clause is not accepted as bare unrelated word',()=>{
 assert.deepEqual(englishForwardAnswers('можно поспорить, что; пожалуй'),['можно поспорить, что','пожалуй']);
 assert.deepEqual(englishForwardAnswers('человек, ограничивающий доступ к ЛПР'),['человек, ограничивающий доступ к ЛПР']);
 assert.equal(evaluateTypingAnswer({expected_answer:'можно поспорить, что; пожалуй',language:'en',prompt_language:'en'},'что',false).correct,false);
 assert.deepEqual(englishForwardAnswers('как много (число; вопрос)'),['как много']);
 assert.deepEqual(englishForwardAnswers('где, куда'),['где','куда']);
 assert.deepEqual(englishForwardAnswers('кто, что'),['кто','что']);
});
test('unchanged Kazakh path remains old behavior',()=>{
 const q={expected_answer:'слово; другой смысл',language:'kz',prompt_language:'kz'};
 assert.equal(evaluateTypingAnswer(q,'слово',false).correct,false);
});
