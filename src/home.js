// Home owns navigation affordances only; the live practice stays in main's session.
export function mountHome({play,newPractice,learn,settings,about}) {
  const byId=id=>document.getElementById(id);
  byId('home-play').onclick=play;
  byId('home-new').onclick=newPractice;
  byId('home-learn').onclick=learn;
  byId('home-settings').onclick=settings;
  byId('home-about').onclick=about;
  return ({inProgress,ready,nickname,duel,hasResult,saveWarning,failed})=>{
    byId('home-play').disabled=!ready;
    byId('home-play').querySelector('b').textContent=failed?'MAP UNAVAILABLE':!ready?'PREPARING ISLAND…':hasResult?'VIEW RESULTS':inProgress?duel?'RESUME DUEL':'RESUME PRACTICE':'PLAY';
    byId('home-play-caption').textContent=hasResult?'Review the final score':inProgress?duel?'Continue your saved duel':'Continue this tab’s unfinished round':'Choose how to play';
    byId('home-new').hidden=!inProgress&&!hasResult;
    byId('home-note').textContent=saveWarning|| (duel?'Duels save in this browser · Share a device':inProgress?'Your round is kept in this tab. Reloading starts fresh.':'Solo · Shared device · Room duel · Practice');
    byId('home-greeting').textContent=nickname==='Red'?'':`Welcome, ${nickname}`;
  };
}
