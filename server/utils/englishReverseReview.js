// Hand-reviewed contexts with explicitly plausible alternatives. Target by
// exact source gloss; never run an old prompt against edited content.
// The remaining English collisions are not yet reviewed and need separate QA.
import { phase2Rows } from './englishReversePhase2.js';
const rows=[
 ['to reject','отклонять','отклонять заявку или предложение',['turn down','decline','refuse'],'reject-offer'],
 ['to turn down','отклонять; убавлять','отказаться от предложенной работы или приглашения (разг.)',['decline','reject','refuse'],'reject-offer'],
 ['sister','сестра','родная сестра',[],'sister'],
 ['cousin','двоюродный брат, сестра','двоюродный брат или двоюродная сестра',[],'cousin'],
 ['map','карта','карта местности, географическая карта',[],'map'],
 ['card','карта, открытка','пластиковая или бумажная карточка (например, банковская)',[],'card'],
 ['simple','простой','несложный, простой (о задаче)',['easy','straightforward'],'simple'],
 ['downtime','простой, недоступность сервиса','время недоступности системы, технический простой',[],'downtime'],
 ['a bottleneck','узкое место, то, что тормозит процесс','узкое место, ограничивающее скорость всего процесса',['bottleneck'],'bottleneck'],
 ['stakes','ставки, то, что на кону (можно выиграть или потерять)','то, что поставлено на кон: риски или возможный выигрыш',['what is at stake'],'stakes'],
 ['person','человек','человек как отдельное лицо (в общем смысле)',['individual','human being'],'person'],
 ['gatekeeper','человек, ограничивающий доступ к ЛПР','посредник, контролирующий доступ к принимающему решение',[],'gatekeeper'],
 ['One','один','числительное «один»',[],'one-number'],
 ['alone','один, в одиночестве','в одиночестве, без других людей',['on my own','by myself'],'alone'],
 ['what','что, какой','вопросительное «что?»',[],'what-question'],
 ['given that','учитывая, что','учитывая то обстоятельство, что…',['considering that','seeing that'],'given-that'],
 ['bye','пока','пока! (прощание)',['goodbye','see you'],'bye'],
 ['while','пока, в то время как','в то время как, пока длится другое действие',['as','whilst'],'while'],
 ['to approve','одобрять, утверждать','одобрить, дать официальное разрешение (на бюджет или план)',['authorize','sanction'],'approve'],
 ['to claim','утверждать; заявлять права','заявлять, утверждать что-то (без гарантии доказанности)',['assert','state'],'claim'],
 ['to learn','учить, узнавать','научиться чему-либо, усвоить новое знание или навык',[],'learn'],
 ['to teach','учить (кого-то)','учить другого человека, передавать знания',['instruct'],'teach'],
 ['to look','смотреть','направить взгляд, смотреть в сторону чего-либо',[],'look'],
 ['to watch','смотреть (фильм, видео)','смотреть на происходящее (фильм, игру, действие)',['observe'],'watch'],
 ['an accountability partner','человек, который помогает держать ответственность','партнёр, с которым взаимно контролируешь выполнение своих целей',[],'accountability-partner'],
 ['to do business','вести дела, бизнес','вести коммерческие дела, заниматься бизнесом',['conduct business'],'do-business'],
 ['business','бизнес, дело','предпринимательство или коммерческая деятельность',[],'business-noun'],
 ['decision-maker','лицо, принимающее решение','человек с полномочием принять окончательное решение',[],'decision-maker'],
 ['face','лицо','лицо человека (часть тела)',[],'face'],
 ['opposite','напротив','напротив, с другой стороны (пространственно)',['across from'],'opposite-place'],
 ['on the contrary','напротив','напротив, наоборот (возражение против предыдущего утверждения)',['quite the opposite'],'opposite-argument'],
 ['language','язык','язык общения (например русский или английский)',[],'language'],
 ['tongue','язык (орган)','язык как орган во рту',[],'tongue'],
 ['sick','больной','больной, нездоровый человек',['ill','unwell'],'sick'],
 ['sore','больной, ноющий','ноющий, болезненный (об участке тела)',[],'sore'],
];
const index=new Map([...rows,...phase2Rows].map(([term,gloss,prompt,aliases,group])=>[term.toLowerCase()+'\0'+gloss,{prompt,aliases,group}]));
export function reviewedEnglishReverse(card){
 return card.language==='en'?index.get(card.term.toLowerCase()+'\0'+card.translation_ru)??null:null;
}
