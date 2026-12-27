// A start is a cost of the chosen hex, never a mode. For Linked Zeros only
// the first hex determines the cost, even while changing the second one.
export function placementChoices(flow,first=null){
  const normal=new Set(flow.targets);
  const distant=new Set(flow.startTargets);
  for(const [a,b] of flow.pairs)if(!first||a===first)normal.add(first?b:a);
  for(const [a,b] of flow.startPairs)if(!first||a===first)distant.add(first?b:a);
  for(const id of normal)distant.delete(id);
  return {ids:[...normal,...distant],paid:distant};
}

export function placementHint(choices,starts,first,useStart){
  if(first)return useStart?'Adjacent hex · 1 New start':'Choose an adjacent hex';
  if(!choices.ids.length)return 'No available hexes';
  if(!choices.paid.size)return 'Tap a cyan hex · Free';
  if(choices.paid.size===choices.ids.length)return '1 New start · '+starts+' left';
  return 'Cyan free · Amber −1 · '+starts+' left';
}
