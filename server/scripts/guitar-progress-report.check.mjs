import test from 'node:test';
import assert from 'node:assert/strict';
import {reportGuitarProgress} from './guitar-progress-report.js';
test('completed calendar periods, tempo logs and due counts are separate self-reported facts',()=>{
 const row={updated_at:'2026-12-29 12:00:00',statuses:JSON.stringify({'pos-g':'done','x':'prog','sng-1':'done','sng-1~1':'done'}),days:JSON.stringify(['2026-12-22','2026-12-23','2026-12-23','2026-12-29','2026-12-30','2026-12-17']),hist:JSON.stringify([{id:'x',b:80,d:'2026-12-20'},{id:'x',b:95,d:'2026-12-29'},{id:'x',b:100,d:'2026-12-30'},{id:'x',b:999,d:'2026-12-29'}]),rv:JSON.stringify({x:{due:'2026-12-30',c:2},y:{due:'2027-01-01',c:1},z:{due:'2026-12-28',off:1,c:3}}),notes:'PRIVATE_SENTINEL'};
 const report=reportGuitarProgress(row,'2026-12-30');assert.equal(report.recorded_days_7,2);assert.equal(report.previous_recorded_days_7,2);assert.equal(report.today_recorded,true);assert.equal(report.tempo_logs_7,1);assert.equal(report.previous_tempo_logs_7,1);assert.equal(report.tempo_by_exercise[0].recent_best_bpm,95);assert.equal(report.tempo_by_exercise[0].prior_best_bpm,80);assert.deepEqual(report.review_schedule,{scheduled:2,due:1,all_time_recorded_reviews:6});assert.equal(report.marked_status.exercises.done,1);assert.equal(JSON.stringify(report).includes('PRIVATE_SENTINEL'),false);assert.equal(reportGuitarProgress(null,'2026-12-30').available,false);
});
test('unexpected document shape is safe and does not invent activity',()=>{
 const r=reportGuitarProgress({statuses:'[]',days:'{}',hist:'{"x":2}',rv:'null'},'2026-12-30');
 assert.equal(r.recorded_days_7,0);assert.equal(r.tempo_logs_7,0);assert.equal(r.review_schedule.due,0);
});
