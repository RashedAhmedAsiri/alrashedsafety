# Games mode (smartboard mini-games)

Sixth card on the mode menu, «الألعاب». Alrashed walks to the left edge of the classroom smartboard, the camera
faces the board (CameraRig `games` mode) and the board shows a live 2D canvas: a grid of 12 games, all about
safety **outside** school. Tap / click the board (UV → canvas pixels) or use the keyboard (arrows, space, Enter,
Esc, 1-3). The bottom-left button returns to the grid; the status pill resets to the grid; back returns to the menu.

| # | id | Game | Lesson |
| --- | --- | --- | --- |
| 1 | crossing | عبور آمن: tap «اعبر» on a gap in both lanes | cross at the zebra when the road is clear |
| 2 | pedLight | إشارة المشاة: walk only on the steady green man | wait when red or blinking |
| 3 | busStop | خلف الخط الأصفر: tap pupils back behind the line before the bus comes | wait behind the line |
| 4 | bus | داخل الحافلة: fix unbuckled belts, arms out of windows, pupils standing | stay seated and belted |
| 5 | driveways | سيارة تخرج: hold to stop when a car shows white reversing lights | white lights = car backing out |
| 6 | stranger | الغريب عند البوابة: pick the safe answer to a stranger | never go with or take from strangers |
| 7 | sort | آمن أم خطر؟ sort cards into baskets | think before acting |
| 8 | spot | اكتشف الخطر: find 6 dangers in a street scene | drains, wires, reversing cars... |
| 9 | route | الطريق إلى المدرسة: grid map, cross only on zebras at green | the safest way, not the shortest |
| 10 | weather | البس حسب الطقس: pick the 2 items for dust/rain/sun/cold | dress for the weather |
| 11 | rain | في المطر: 3-lane runner avoiding drains, flood water, wires | keep away from water and wires |
| 12 | memory | ذاكرة الإشارات: memory pairs of road signs | know the signs |

Code: `src/games/runtime.ts` (screens, top bar, stars, Alrashed's reactions), `src/games/draw.ts` (shared
drawing), `src/games/list/*.ts` (one file per game, `GameDef`), `src/games/list.ts` (order). The board hook-up is
`GamesScreen` in `src/world/inside/core/Classroom.tsx`. Preview without 3D: `?dev=Games[&game=<id>&play=1&t=4]`.
Real-app check: `node tools/shot.mjs --wait=3000 --script=tools/steps/games/run.mjs "name=games"`.

Add a game: write `src/games/list/<id>.ts` exporting a `GameDef`, add it to `GAMES` (the grid shows 12; add a
page or a 4th row if you go beyond).
