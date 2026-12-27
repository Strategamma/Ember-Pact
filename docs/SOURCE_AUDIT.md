# Starting-face source audit

Retrieved2026-11-27: [publisher print-and-play board sheets](https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/11/MAR_PNP_Board_A4.pdf), SHA256 `28d2637485fa2071afa9004193bd9f77f804a753d23e6a15310720c118ed7804`. Rendered all4 pages locally; inspected territory front(page2) and enlarged personal front(page1). PDF is not bundled. [English rules](https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/11/SCRD01EN_Rules.pdf) remains authority.

`src/data.js` transcribes84 hexes,14 per region,12 relics and6 crates. Rows north→south, columns west→east; even rows offset half a cell right. Axial q=column−ceil(row/2). Printed gaps between three map pieces do not break connections. Codes W white,G green,O orange,Y yellow,B blue,P pink.

|Row|First column|Regions west→east|
|---|---|---|
|0|0|WWWW|
|1|1|WWWWG|
|2|0|OWWWGG|
|3|1|OWWGGG|
|4|0|OOWGGG|
|5|1|OOOGG|
|6|0|OOOGGG|
|7|0|OOOYYYY|
|8|0|OBYYYY|
|9|0|BBBYYY|
|10|0|BBPPYY|
|11|0|BBPPPY|
|12|0|BBPPPP|
|13|1|BBPPP|
|14|1|BBPP|

Relics row:column:0:3,2:2,3:6,5:1,5:5,7:0,8:4,10:0,10:5,12:0,12:3,13:5. Crates:0:0,1:5,3:1,7:6,14:1,14:3. Each region has2 relics/1 crate. Tests check counts, unique coordinates and one connected map. Secondary coarse pixel-color sampling agreed81/84;3 shaded yellow cells classified orange and were checked visually. This heuristic is not independent human certification.

Personal front: relic rewards0,0,0,1,1,1,2,2,3,3,3,3,3,3. Two starts. Seven project costs/effects:2→Wild1,3→Wild2,4→two relic-track spaces,3→Free0,5→Free3,3→earned2,4→earned3. Score25 is not a cap. Region reward:2red/2blue fixed +6shared blanks.

Practice is exactly one round. Guided results0,crest,1,3,crate,2 match design fixture; random mode rolls six faces once. Both use Wild1 as teaching tile, not a shuffled deck. Other7 tiles, alternate faces, full match/endgame and O02–O05 exhaustion/repeat/multi-placement questions remain outside this slice. A latched trigger never bypasses finishing both pools. Round review separates earned and projected without claiming match winner. Source-linked first-face transcription and local checks are not a claim of complete G0/G2 resolution.

2026-11-28 gameplay extension: publisher rules rechecked for the eight tile effects, seven-tile opening/recurring removal, alternating splitter and final tiebreak. D28 explicitly selects whole-shape commit before ordered resources as a digital convention. Front-duel implementation is separate from unchanged one-round practice. Alternate personal/map faces remain outside this selected content.

D29 recheck2026-11-28: publisher rules printed4–11 reviewed for action order, every decree/front project, relic bonuses and final scoring. ACTION_ENGINE.md maps them to commands/UI. Front reward sequence remains the audited14-space sequence; prior practice-only exclusions above are historical, superseded by D27/D29 local front-duel implementation.
