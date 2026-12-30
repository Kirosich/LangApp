import { primaryDb, currentUsername } from '../db/index.js';
import { BADGE_DEFINITIONS } from '../gamification/badgeDefinitions.js';
const KINDS=new Set(['duel','duel_result','badge','level','friend','comment','general']);

// App events belong in the private in-app inbox, independent of Telegram.
// Scheduled study reminders/recaps are still handled by the existing bot.
export function notifyUser(username,text,path=null,{kind='general'}={}) {
  if (!username || typeof text!=='string' || !text.trim()) return null;
  const safePath=typeof path==='string'&&path.startsWith('/')&&!path.startsWith('//')?path:null;
  try {
    return primaryDb.prepare('INSERT INTO app_notifications(username,text,path,kind) VALUES(?,?,?,?)')
      .run(username,text,safePath,KINDS.has(kind)?kind:'general').lastInsertRowid;
  } catch(error) {
    console.error('[notify] in-app insert failed:',error.message);
    return null;
  }
}
export function notifyLevelUp(level) {
  if (Number.isInteger(level)&&level>0) notifyUser(currentUsername(),`🎉 Новый уровень: ${level}!`,'/progress',{kind:'level'});
}
export function notifyBadges(codes) {
  if (!Array.isArray(codes)||!codes.length) return;
  const username=currentUsername();
  for (const code of new Set(codes)) {
    const badge=BADGE_DEFINITIONS.find(b=>b.code===code);
    if(badge) notifyUser(username,`${badge.icon} Новый бейдж: ${badge.title} — ${badge.description}`,'/progress',{kind:'badge'});
  }
}
