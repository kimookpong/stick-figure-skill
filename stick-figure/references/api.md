# Drawing API

Canvas 1080 x 1920. Feet, buildings and `[b]` props stand on `GY` (1190). Read the four pictures first: `outfits.jpg` (every ready-made person), `actors.jpg` (every pose, stance, mood, held thing, hair), `scenes.jpg` (every backdrop), `props.jpg` (every prop). Everything takes `ctx` first. Size or alpha at 0 or below draws nothing, so pop-ins never glitch.

## Time (seconds of the voice)
| call | gives |
|---|---|
| `LS(i)` `LE(i)` | line i starts / ends |
| `PH(i, k)` | phrase k of line i starts (phrases as split in `captions_th.json`) |
| `WD(i, 'คำ')` | the moment that word is spoken in line i |
| `B(i)` | cut point before line i. `END` = end of the reel |

## Motion
| call | use | sound it adds by itself |
|---|---|---|
| `pop(t, t0, d=.35, s='pop')` | 0 to 1 with overshoot, for a size | `s`, any name below, or `''` |
| `slam(t, t0)` | big to 1, for stamps and X marks | thud |
| `ap(t, t0, d=.25)` | 0 to 1, for alpha. Give it to `title`, `tag`, `label` | none |
| `go(t, t0, d=.6)` | smooth 0 to 1, for moves, arrows, charts | none |
| `count(t, t0, d, from, to)` | number that counts up | ticks |
| `snd('name', t0, gain=1)` | only the sound, call it inside `draw` | that one |

Sounds: `pop thud whoosh sparkle boing tick step scribble riser buzz ding chime coin`. Transitions, `actor` entrances, `confetti` and zooms bring their own. `riser` ends at t0. Never edit an audio file by hand; extras can go in `reel.json` as `"extra_sfx": [["boing", 12.3]]`.

## Backdrop: always the first call in a shot
`scene(ctx, t, lt, name, {cam, zoom:[t0, x, y, z], jolt:[t0, amp], hills:false, clouds:false, sun:false, plants:false, window:false, floor:false, rays:false})`
- Outdoors: `day sunset night` (countryside) `village ricefield market temple city citynight forest storm beach snow desert sea underwater`. Other times and worlds: `cave` (prehistoric camp) `rome` `moon` `space`.
- Rooms: `room bedroom kitchen classroom office lab hospital gym shop library cafe`.
- Drawn on a sheet: `blueprint` (plans, how it works, inventions) `paper` (old maps, history).
- Studio colours, only for words, charts and one big object: `cream sky mint pink lilac coral`, dark: `navy plum`.
- `plants:false` takes away the things standing at the sides (trees, poles, drawings on blueprint and paper) when they clash with yours. `board:false` clears the classroom board and clock.
- `cam`: `push pull left right rise still`. Left out, it changes from shot to shot. Use `still` when things must line up with the frame. `zoom` punches in on (x, y) at t0. `jolt` shakes at t0.
- Over it: `rain(ctx,t,a)` (always with `storm`) `snowfall(ctx,t,a)` `confetti(ctx,t,t0)` `speedLines(ctx,t,a)`. `split(ctx,t,col1,col2)` is a two-sided backdrop for A against B (call it instead of `scene`).
- A place that isn't here: put it at the top of `shots.js` as `PLACES.harbour = { tint: 'rgba(0,30,80,.2)', live0: skyLive(THEMES.day), L: [[.3, c => {...far things...}], [1, c => {...near things, ground(c, col1, col2)...}]] }`. Each layer is `[depth, painter]`, covers x -260 to 1340 and is painted once, so detail costs nothing. Set `LC` (line colour) paler in far layers. Parts to build from: `bTree bBush bPalm bBanana bPine bRock bGrass bFlowers bPebbles bFence bHill bMountain bStilt bShophouse bPole cables bStall bChedi bWat bColumn`, indoors `roomShell bWindow bFrame bPot bShelf bSofa bDesk bMonitor bFloorLamp bPendant bRug beam`, and the pens `Rr Pg Ov Ln Cv F_ glow vg shadow`: see `web/places.js`.

## People
`actor(ctx, t, {x, y=GY, s=340, as, mood, pose, stance, hold, look:[x,y], in:[t0,how], walk, dir, talk:[t0,t1], flip, tilt, seed, ...outfit})`. A round white head on a dressed, jointed body. They blink, breathe and sway by themselves.
- `as` picks the whole person, see `outfits.jpg`: teen girl man woman casual office boss student schoolgirl scientist doctor chef worker farmer vendor grandma grandpa muslim muslima sultan thaiman thaiwoman soldier roman king caveman cavewoman gym football astronaut santa.
- Then change any part: `hair hairCol top topCol bottom botCol shoes shoeCol hat hatCol pat`, and `glasses shades beard scarf apron sash tieCol under num socks hijab turban headband cape steth flower laurel lashes wrinkles bags wet dirt`. Example: `{as:'man', topCol:'#d9534a', hat:'cap', glasses:1}`.
  - top: tee hoodie hoodieShort sweater shirt shirtShort polo suit jacket labcoat dress blouse jersey tank vest fur toga robe raja sabai kaftan spacesuit. bottom: jeans pants chinos joggers shorts tights skirt longskirt sarong pasin none. shoes: sneaker shoe boot sandal bare.
  - hair: messy short spiky curly wild slick buzz side bob long pony bun braid bangs. hat: cap beanie topHat crown chef helmet grad straw santa kufi.
  - pat (cloth pattern): `{t:'stripe'|'plaid'|'dot'|'batik', col, k:.03}`; botPat the same for the bottom.
- `s` is the height in px: a lead is 430 to 520, a pair 370 to 430, a crowd 200 to 300. The head is centred `.795*s` above the feet, `.158*s` in radius; `headAt(o)` returns `[x, y, r]`.
- `mood`: calm happy laugh wow think doubt worry sad angry smug sleepy dizzy ouch dead. Change it on the beat: `mood: t > PH(0,1) ? 'wow' : 'think'`.
- `pose` (arms): idle pointR pointL up cheer shrug wave hips think show carry holdHands facepalm scared punch lift write crossArms phone run umbrella tired salute wai pray, or `{L:[shoulder,elbow], R:[...]}` in radians (0 down, 1.57 sideways, 3 up), or `{ik:[x,y]}` in body units (shoulders at ±.083, -.588; reach .26).
- `stance` (legs): stand wide relax step lunge sit sitFront squat kick kneel crossed. For `sit`, call `chair(ctx, x, y, s)` first with the same x, y, s.
- `hold: {R:'cup', L:'book'}`: pencil phone book cup umbrella dumbbell bag briefcase mic torch spear scroll flask money clipboard key flower coin broom, or your own `(c, t) => {...}` drawn around the hand at (0, 0), about 200 units = half a body. Match the pose: phone with `phone`, umbrella, torch and spear with `umbrella`, dumbbells with `lift`, a book or clipboard with `carry`, the rest with `show`.
- `in`: `pop left right drop rise`. `walk: 2` = two steps a second (move `x` yourself, and set `dir` to 1 or -1 for the way they face).
- `faceFn: (c, x, y, r) => {...}` replaces the face (a two-faced god, a robot).

## Words
- `title(ctx, str, x, y, size=96, a=1, {fill, rot, max})` big sticker letters. `label(ctx, str, x, y, size, a, fill)` plain outlined.
- `tag(ctx, str, x, y, size=46, a=1, bg, fg, rot)` pill. `wordCard(ctx, x, y, s, small, big, {font:'Poppins', col, rot})` for a foreign word and its language.
- `stampText(ctx,x,y,s,str,col)` `bigNum(ctx,x,y,s,num,unit,fill)` `bubble(ctx,x,y,s,'line\nline',{tail:-1|1,size})` `thought(ctx,x,y,s,c => prop(c,0,0,.6), side)` `numDot(ctx,x,y,s,n,col)`
- `word(ctx, str, x, y, size, {fill, plain, font, max, align})` is the base of all of these. y is always the middle of the letters. Never call `ctx.fillText`: the layout check can't see it.

## Props `(ctx, x, y, s, ...)`, s = 1 is about 200 px
- Marks: `bigX check qmark excl heart` · `boom(…,str)` · `arrow(ctx,x0,y0,x1,y1,k,{bend,col,w})` · `ringMark(ctx,x,y,rx,ry,k,col)` · `burst sparkle(ctx,x,y,r,a) star5`
- Objects, centred: `coin(…,'฿') bill(…,'100',col) moneyBag keyIcon(…,rot) lockIcon(…,open) clock(…,h,m) hourglass(…,k) calendar(…,top,big) book(…,name,col) paper phone(…,draw) laptop(…,draw) tv(…,draw) magnifier bulb(…,on) gear(…,rot) trophy gift(…,col,ribbon) scale2(…,tilt,drawL,drawR) thermo(…,k) cup(…,t,col,liquid) bowl bottle(…,col,name) pill shield mic camera flame(…,t) drop bolt leaf germ(…,t) brain planet(…,col,ring) plane(…,rot,col,stripe)`
- Standing `[b]`, y = bottom: `car(…,t,col,flip) boat(…,t) rocket(…,rot,t,fire) house(…,col,roof) mansion shop(…,name,col) factory(…,t) chedi mosque tree(…,t) palm(…,t) xmasTree(…,t) mountain(…,col,snow)`
- `block(ctx, x, y, w, floors, floorHeight, col, {cols, door, balcony, sign, signCol, lit:(floor,col)=>colour})`

Something missing? Write it at the top of `shots.js` with the same parts, so it matches: `at(ctx,x,y,s,rot,()=>{...})`, `box(ctx,x,y,w,h,r,fill)`, `ball(ctx,x,y,r,fill)`, `poly(ctx,pts,fill)`, `solid(ctx, shapeFn, fill, [x,y,w,h])` all add the outline, light and shade; `line`, `circle`+`fillStroke`, `path`+`fillStroke` are bare. Build the thing from 4 or more parts with one telling detail.

## Charts
`bars(ctx, x, yBase, w, h, [[name, value, col?, shown?], ...], k)` · `pie(ctx, x, y, r, [[name, value, col?], ...], k)` · `lineChart(ctx, x, y, w, h, values, k)` · `timeline(ctx, y, [[year, text], ...], k)`. `k` = `go(t, t0, 1)`.

## Maps: real borders (Natural Earth), never drawn by hand
- `const P = worldMap(ctx, lon, lat, k, {fill:{THA:'#ff9d7a'}})` fills the frame, replaces `scene`; k = px per degree (world 3, continent 12, region 26, country 45 to 60). ISO A3 codes.
- `const P = thaiMap(ctx, x, y, h, {fill:(name, p) => p.reg === 'Southern' ? '#ff9d7a' : null})` 77 provinces, on top of a `scene`. `name` is English ('Nakhon Si Thammarat', 'Bangkok Metropolis'), `p.reg` is Northern, Northeastern, Central, Eastern, Western or Southern.
- `P(lon, lat)` gives `[x, y]` for `flagPin(ctx,x,y,s)`, tags, and `const [x,y,angle] = route(ctx, a, b, k)` (put a `plane` or `boat` on it).

## Transitions
`tr`: `whip` (next idea) · `push` (a list going on) · `wipe` (new chapter) · `zoom` (into a detail) · `iris` (scene change or a twist, `iris:[x,y]` closes on a point, `irisIn` opens) · `cut` (same moment, or the last shot).
