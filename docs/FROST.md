# Frost · solo opponent

Choose Play → Challenge Frost. You are Red. Frost takes Blue. The game randomly picks who splits first. A new solo game shares the existing local duel save slot, with a replacement warning. Room seats use separate storage. Leaving for Home pauses Frost and the next visit resumes the position. Opening a reference sheet or camera pauses move playback.

## How Frost decides

- The worker receives the visible state without the deck, log or prior action history. Rolls use the same random source as shared-device matches. Frost has no information about future rolls.
- For a split, Frost scores the seven items for each player independently and ranks all 63 distinct partitions. It plays through both choices on eight offers, retests the two finalists and prefers the best worst-case outcome against the simulated response.
- When choosing, it compares both piles with the rival's reply. For actual moves it explores alternative orders, legal new starts, connected land, shapes, blocking, Echo, treasure projects and their chained effects. It retains promising alternatives with beam search, increasing its search width after the end trigger.
- The evaluation considers score difference, strength, reward marks, resources nearby, access to different regions, remaining starts, relic progress and project completion. Once the final round is triggered it emphasises the actual score. Completed positions use the game's winner, including its tiebreaks.
- Plans are executed one action at a time through the usual turn validator. A Web Worker handles the search where available. A synchronous fallback is available where workers are blocked. It can briefly pause the UI on slower devices.

Frost uses a bounded search. It can miss sacrifices, hidden threats and tactics beyond its search horizon. No claim of optimal play.

## Repeatable checks

Run npm test for command legality, all split combinations, a winning region versus a relic, a final scoring project and a full match with mid-effect recovery.

Run node scripts/dragon-match.mjs 5 to repeat ten matches with five deterministic seeds and both seats. The simple comparison player balances face values, chooses the heavier pile and prefers resources. Frost won ten of ten in the local run. This measures performance against that strategy only. No human ranking or physical phone benchmark has been established.

## Phase 5 · Local comparison

Frost checks the rival's last route and searches small endings through the handoff with a 4,000-position budget. Unfinished searches fall back to beam search. The revised evaluation won 14/16 against the prior bot on tuning seeds 1–8 and 14/16 on fresh seeds 9–16. For the latter, run node scripts/dragon-match.mjs 8 src/phase4-opponent.js 9 with the old module restored alongside dragon.js. The fresh set had 21 ms median and 163 ms p95 over 462 local Node decisions. The separate greedy benchmark had one 1,589 ms decision. Phone latency remains unmeasured.
