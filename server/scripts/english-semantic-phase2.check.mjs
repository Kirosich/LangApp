import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReverseQuestions} from '../utils/quizSenses.js';
import {reviewedEnglishReverse} from '../utils/englishReverseReview.js';
import {phase2Rows} from '../utils/englishReversePhase2.js';
import {evaluateTypingAnswer} from '../../client/src/utils/typingAnswer.js';
const extra = [["house", "дом (здание)"], ["to say", "сказать"], ["ship", "корабль"], ["suitcase", "чемодан"], ["clock", "часы (настенные)"], ["watch", "часы (наручные)"], ["on time", "вовремя (точно)"], ["in time", "вовремя (успеть)"], ["to look", "смотреть"], ["to return", "возвращать(ся)"], ["to come back", "возвращаться"], ["shop", "магазин"], ["suite", "комплект комнат, люкс"]];
const cards=[...phase2Rows.map(([term,gloss])=>[term,gloss]),...extra].map(([term,translation_ru],i)=>({id:i+1,term,translation_ru,language:'en'}));
const normalize=t=>t.toLowerCase().replace(/^to /,'');
const byTerm=new Map(cards.map(c=>[normalize(c.term),c]));
const q=c=>buildReverseQuestions([c],cards)[0];
test('each edited prompt matches its source; exact target remains correct; alternatives distinct',()=>{
 for(const [term,gloss,prompt,aliases,group] of phase2Rows){
  const c=cards.find(c=>c.term===term&&c.translation_ru===gloss);
  assert.ok(c,term);assert.ok(reviewedEnglishReverse(c),term);
  assert.equal(reviewedEnglishReverse({...c,translation_ru:gloss+' [updated]'}),null);
  const ques=q(c);
  assert.equal(ques.term,prompt,term);
  assert.equal(evaluateTypingAnswer(ques,term,true).outcome,'correct',term);
  for(const a of aliases) assert.equal(evaluateTypingAnswer(ques,a,true).correct,true,term+' '+a);
 }
});
test('separate common meanings no longer accepted, even as typos',()=>{
 const pairs=[['tree','wood'],['house','girlfriend'],['sister','cousin'],['hand','arm'],['day','afternoon'],['simple','downtime'],['easy','light'],['many','much'],['recipe','prescription'],['clock','watch'],['bill','score'],['bill','account'],['language','tongue'],['go','rain'],['rain','snow'],['say','learn'],['learn','teach'],['what','given that'],['while','bye'],['exactly','definitely'],['efficient','effective'],['on time','in time'],['ship','shop'],['person','gatekeeper'],['card','map'],['face','decision-maker'],['suitcase','suite']];
 for(const [a,b] of pairs){
  const x=byTerm.get(a),y=byTerm.get(b);assert.ok(x&&y,a+' '+b);
  assert.equal(evaluateTypingAnswer(q(x),y.term,false).correct,false,a+' <- '+b);
  assert.equal(evaluateTypingAnswer(q(y),x.term,false).correct,false,b+' <- '+a);
 }
});
test('true aliases accepted, repeated prompt suppressed',()=>{
 for(const [a,b] of [['child','kid'],['flat','apartment'],['father','dad'],['start','begin'],['almost','nearly'],['cry','weep'],['thank you','thanks'],['film','movie'],['continue','carry on'],['bloom','blossom'],['sick','ill']]){
  const x=byTerm.get(a),y=byTerm.get(b);assert.ok(x&&y,a+' '+b);
  assert.equal(evaluateTypingAnswer(q(x),y.term,true).correct,true,a);
  assert.equal(evaluateTypingAnswer(q(y),x.term,true).correct,true,b);
  assert.equal(buildReverseQuestions([x,y],cards).length,1,a+' '+b);
 }
});
test('English typos do not count toward correct score; actual different word is incorrect',()=>{
 const ship=byTerm.get('ship');assert.ok(ship);
 assert.equal(evaluateTypingAnswer(q(ship),'shop',false).outcome,'incorrect');
 const result=evaluateTypingAnswer({language:'en',prompt_language:'ru',expected_answer:'ship'},'shipp',false);
 assert.deepEqual(result,{outcome:'typo',correct:false});
 const kz={language:'kz',prompt_language:'ru',expected_answer:'салам'};
 assert.equal(evaluateTypingAnswer(kz,'сала',false).correct,true);
});
