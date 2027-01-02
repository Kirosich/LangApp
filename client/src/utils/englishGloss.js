// EN→RU only: preserve dependent definitions, split actual list delimiters.
// This is not a general thesaurus or a synonym equivalence algorithm.
const dependent = /^(?:что(?:\s|$)|чтобы(?:\s|$)|котор[а-яё]+(?:\s|$)|кто(?:\s|$)|где(?:\s|$)|куда(?:\s|$)|когда(?:\s|$)|если(?:\s|$)|[а-яё]+(?:ющ|ущ|ащ|ящ|вш)(?:ий|ая|ее|ие|его|ую|их)\s)/i;
export function englishForwardAnswers(expected) {
 const input=String(expected??'').replace(/([а-яё]+)\((ся|сь)\)/gi,'$1 / $1$2').replace(/\([^)]*\)/g,'');
 const output=[];
 // Each semicolon separates meanings. A comma before a dependent clause
 // belongs to the preceding phrase, not to an independent translation.
 for(const sense of input.split(';')){
   const items=[];
   for(const word of sense.split(/[,/]/).map(x=>x.trim()).filter(Boolean)){
     const prev=items.at(-1)??'';
     const clause = dependent.test(word) && (word.includes(' ') || (/^(?:что|чтобы)$/i.test(word) && (prev.includes(' ') || /^(?:то|так|тем)$/i.test(prev))));
     if(items.length&&clause) items[items.length-1]+=', '+word;
     else items.push(word);
   }
   output.push(...items);
 }
 return [...new Set(output)];
}
