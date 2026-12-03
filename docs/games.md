# Games mode (smartboard mini-games)

Sixth card on the mode menu, «الألعاب». Alrashed walks to the left edge of the classroom smartboard, the camera
faces the board (CameraRig `games` mode) and the board shows a live 2D canvas: a grid of 4 real-time **pixel-art**
games, all about safety **outside** school. Each game draws on a 320 x 186 canvas scaled 4x with nearest-neighbour
sampling (crisp pixels). Controls: arrows / WASD to move, space / Enter = A (jump / action); on touch screens (or
after tapping the board in a game) an on-screen D-pad (bottom left) and A button (bottom right) appear. Every game
has 3 lives, a score, and 3 stages that get harder; the result card gives 0-3 stars and the safety rule.

| # | id | Game | Play | Lesson |
| --- | --- | --- | --- | --- |
| 1 | street | إلى المدرسة بأمان | top-down: walk to school across 1/2/3 roads; cars stop at the line on the green man; off-zebra or on-red = a life | zebra + green man only |
| 2 | busStop | قائد الموقف | you are the captain in the vest: touch pupils drifting to the road to send them behind the yellow line, catch kicked balls; 3 buses per stage | wait behind the line, never chase a ball into the street |
| 3 | rainRun | إلى البيت في المطر | side-scrolling runner: jump puddles, drains, cones; stop (left/down) when a car shows white reversing lights; umbrella = shield | keep away from water and drains, white lights = car backing out |
| 4 | safeWay | الطريق الآمن للبيت | neighbourhood maze: collect 3 stars then go home; strangers follow you offering sweets; they cannot enter the green zone around the police officer / teacher | never go near strangers, go to a safe adult |

Code: `src/games/runtime.ts` (screens, top bar, stars, Alrashed's reactions), `src/games/draw.ts` (shared
drawing), `src/games/list/*.ts` (one file per game, `GameDef`), `src/games/list.ts` (order). The board hook-up is
`GamesScreen` in `src/world/inside/core/Classroom.tsx`. Pixel art: `src/games/pixel.ts` (string sprites, cars, bus, tiles, Input). Preview without 3D: `?dev=Games[&game=<id>&play=1&t=4&keys=1]`.
Real-app check: `node tools/shot.mjs --wait=3000 --script=tools/steps/games/run.mjs "name=games"`.

Add a game: write `src/games/list/<id>.ts` exporting a `GameDef` (update(dt, input), draw on the low-res canvas,
optional drawHi for Arabic labels), add it to `GAMES` (the grid shows 4; add a row if you go beyond).
