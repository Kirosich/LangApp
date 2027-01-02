import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReverseQuestions} from '../utils/quizSenses.js';
import {evaluateTypingAnswer} from '../../client/src/utils/typingAnswer.js';
const bank=[
['to reject','отклонять'],['to turn down','отклонять; убавлять'],['sister','сестра'],['cousin','двоюродный брат, сестра'],
['map','карта'],['card','карта, открытка'],['simple','простой'],['downtime','простой, недоступность сервиса'],
['a bottleneck','узкое место, то, что тормозит процесс'],['stakes','ставки, то, что на кону (можно выиграть или потерять)'],
['person','человек'],['gatekeeper','человек, ограничивающий доступ к ЛПР'],['to return','возвращать(ся)'],['to come back','возвращаться']
].map(([term,translation_ru],i)=>({id:i+1,term,translation_ru,language:'en'}));
const question=term=>buildReverseQuestions([bank.find(c=>c.term===term)],bank)[0];
test('reject/turn down/decline ambiguity is not a false error; no repeating same offer sense',()=>{
 for(const [term,value] of [['to reject','turn down'],['to reject','decline'],['to turn down','reject']])assert.equal(evaluateTypingAnswer(question(term),value,true).outcome,'alternate');
 assert.equal(buildReverseQuestions(bank.slice(0,2),bank).length,1);
});
test('verified homonyms and misleading fragments never get synonym credit',()=>{
 for(const [term,value] of [['sister','cousin'],['map','card'],['simple','downtime'],['a bottleneck','stakes'],['person','gatekeeper']]){
 const q=question(term);assert.equal(evaluateTypingAnswer(q,value,true).correct,false);
 }
});
test('previous return/come back behavior retained',()=>{
 assert.equal(buildReverseQuestions(bank.slice(-2),bank).length,1);
 assert.equal(evaluateTypingAnswer(question('to return'),'come back',true).outcome,'alternate');
});
