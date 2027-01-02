// Conservative exclusion of plausible shared meanings for contextless choice.
// This does NOT declare the listed terms interchangeable in all senses, nor
// does it authorize treating them as valid typed answers. Contextual pilot
// questions use their own explicit sense-level reviews.
const clusters=[
 ['to reject','to decline','to refuse','to turn down'],['to return','to come back'],
 ['to persuade','to convince'],['to encourage','to foster'],['to offer','to suggest','to recommend'],
 ['to ask','to request','to demand'],['to allow','to let','to permit'],['to admit','to acknowledge','to recognize'],
 ['to claim','to state','to assert'],['to agree','to approve'],['to confirm','to validate','to substantiate','to corroborate'],
 ['to see','to look','to watch'],['to stare','to gaze','to peer'],['to glance','to glimpse'],
 ['to mutter','to murmur'],['to stroll','to wander','to saunter'],['to gobble','to devour'],
 ['to skim','to peruse'],['to examine','to scrutinize','to check'],
 ['to get','to receive','to obtain','to gain'],['to reach','to achieve'],['to handle','to manage','to deal with','to cope with'],
 ['to happen','to occur','to go on'],['to start','to begin'],['to finish','to complete'],['to stop','to cease'],
 ['to carry on','to continue','to go on'],['to select','to choose'],['to keep','to hold'],['to look after','to take care of'],
 ['to learn','to study','to practise'],['to teach','to train'],['to hire','to employ'],['to grow','to increase','to develop'],
 ['to fall','to drop','to reduce'],['to harm','to do harm'],['to support','to maintain'],['to like','to love','to enjoy'],
 ['big','large','huge'],['small','little','tiny'],['high','tall'],['short','little'],['fast','quick','rapid'],
 ['good','great','fine','excellent','wonderful','marvelous','glorious','perfect','divine','amazing','impressive','decent'],
 ['bad','terrible','awful','horrible'],['beautiful','pretty','cute','handsome'],['nice','pleasant','kind'],
 ['clever','smart','intelligent','bright'],['happy','glad','satisfied','cheerful','thrilled'],
 ['sad','unhappy','upset','disappointed'],['angry','annoyed'],['afraid','frightened','anxious','worried','apprehensive'],
 ['ashamed','embarrassed','guilty'],['sensible','reasonable'],['reliable','robust'],['accurate','exact','precise'],
 ['comfortable','convenient','suitable','appropriate'],['effective','efficient'],['usual','normal','ordinary','typical','common'],
 ['hard','difficult','tough','challenging','complicated'],['easy','simple'],['necessary','essential','important','critical'],
 ['significant','major','important'],['minor','slight'],['actual','real','genuine'],['formal','official'],
 ['whole','entire','all'],['familiar','known'],['free','available'],['calm','relaxed','quiet'],['dead','deceased'],
 ['mother','mom'],['father','dad'],['child','kid'],['people','person','individual'],['house','home'],['flat','apartment'],
 ['friend','acquaintance'],['colleague','peer'],['guest','visitor'],['shop','store'],['road','street'],
 ['trip','journey','tour'],['route','itinerary'],['landscape','view','vista'],
 ['ill','sick','sore'],['illness','disease'],['medicine','cure','treatment'],['pain','ache'],
 ['meal','dish','food'],['cup','glass'],['wood','forest'],['stone','rock'],['sea','ocean'],['heat','warmth'],
 ['job','work'],['salary','wage','income'],['fee','price','cost'],['loan','debt'],['value','worth'],
 ['lead','prospect'],['proposal','quote','pitch'],['subscriber','a follower'],['rollout','deployment'],
 ['hello','hi'],['goodbye','bye','see you'],['thank you','thanks'],['maybe','perhaps','possibly','probably'],
 ['also','as well','too'],['always','every time'],['usually','normally','often','more often than not'],
 ['sometimes','occasionally'],['almost','nearly'],['quite','fairly','rather'],['totally','completely','entirely'],
 ['actually','in fact','basically'],['however','nevertheless','nonetheless'],['although','though','even though','albeit'],
 ['therefore','consequently','hence','as a result'],['besides','in addition','furthermore','moreover'],
 ['except','apart from','besides'],['while','whereas','as long as'],['because','since','given that','because of'],
 ['until','by'],['in front of','before'],['under','below'],['over','above'],['through','across'],
 ['opposite','on the contrary'],['eventually','at the end of the day','finally'],['approximately','roughly','give or take'],
 ['a gray area','ambiguous'],['in a manner of speaking','loosely speaking'],['to some extent','to a degree'],
 ['to bloom','to blossom','to flourish'],['epiphany','revelation'],['significance','implication'],['lack (of)','absence'],
 ['perception','notion'],['implication','undercurrent'],['anxiety','apprehension'],
];
const byTerm=new Map();
const norm=t=>String(t??'').trim().toLowerCase().replace(/[’]/g,"'");
for(const cluster of clusters)for(const term of cluster){
 const x=norm(term),set=byTerm.get(x)??new Set();for(const v of cluster)set.add(norm(v));byTerm.set(x,set);
}
export const unsafeBarePair=(left,right)=>byTerm.get(norm(left))?.has(norm(right))??false;
