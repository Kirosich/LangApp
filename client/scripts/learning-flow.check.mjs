import {test} from 'node:test';
import assert from 'node:assert/strict';
import {focusCardIds,excludedCardIds,phraseCandidate,summarize} from '../src/utils/learningFlow.js';
test('prioritize weak cards and keep recognition, unassisted recall, hints, and production distinct',()=>{
 const ev=[
  {kind:'study',cardId:1,term:'trip',direction:'recognize',hintUsed:false,quality:4},
  {kind:'study',cardId:2,term:'walk',direction:'recall',hintUsed:false,quality:5},
  {kind:'study',cardId:3,term:'work',direction:'recall',hintUsed:true,quality:4},
  {kind:'study',cardId:4,term:'rain',direction:'recall',hintUsed:false,quality:1},
  {kind:'choice',cardId:3,term:'work',correct:false},
  {kind:'typing',cardId:2,term:'walk',correct:true},
  {kind:'phrase',cardId:2,term:'walk'},
  {kind:'context',outcome:'alternate'},{kind:'context',outcome:'target'},{kind:'context',outcome:'skipped'}
 ];
 assert.deepEqual(focusCardIds(ev).slice(0,2),[3,4]);
 assert.deepEqual(excludedCardIds(ev,'choice'),[3]);
 assert.notEqual(phraseCandidate(ev).cardId,2);
 const s=summarize(ev);
 assert.deepEqual([s.reviewed,s.recall,s.recognized,s.hinted,s.phrases],[4,1,1,1,1]);
 assert.deepEqual(s.contexts,{correct:1,total:2});
 assert.deepEqual(s.quiz.choice,{correct:0,total:1});
 assert.equal(s.total,9);
});
