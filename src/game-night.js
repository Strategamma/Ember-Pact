// Only these signals cross the wire. They never alter a match revision.
export const signals = Object.freeze({
  flame:'On fire!', shield:'Nice block!', spark:'Clever move!', crown:'Good game!'
});
export const seriesOver=wins=>wins?.some(n=>n>=2);

export function invitedWord(hash){
  const word=new URLSearchParams(hash.replace(/^#/,'')).get('join')??'';
  return /^[a-z]{5}$/i.test(word)?word.toUpperCase():'';
}
export function inviteLink(href,word){
  const url=new URL(href);
  if(!/^https?:$/.test(url.protocol)||!/^[A-Z]{5}$/.test(word))return '';
  return url.origin+url.pathname+'#join='+word;
}
