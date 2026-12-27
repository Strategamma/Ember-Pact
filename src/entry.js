// Keep room and local name comparisons consistent without changing display names.
export function sameClan(a,b){
  const key=value=>value.trim().replace(/\s+/g,' ').normalize('NFKC').toLowerCase();
  return key(a)===key(b);
}
export function roomWord(raw){
  return raw.trim().replace(/[a-z]/g,c=>c.toUpperCase());
}

// A third selection must never silently replace a player's first mark.
export function toggleReward(selected,id){
  if(selected.includes(id))return selected.filter(value=>value!==id);
  return selected.length<2?[...selected,id]:selected;
}
