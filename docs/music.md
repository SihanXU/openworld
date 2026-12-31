# Music and ambience

Status: **built 2026-10-25** (route A of the plan the user approved that day: the pack's music re-cast, a music
system that follows the game's state, an ambience made as it plays; route C, a soundtrack of our own, is being sampled
apart — §6). The runtime's side is `packages/runtime/src/audio/`; OpenWorld's table is `games/openworld/client/src/catalog.ts`
`music` with `loudness.json`.

## 1. Why

The pack's music is cheerful 8-bit made for another game. Each map played one short loop for ever, as loud as the
file happened to be (the pack's pieces span 14 dB), the same by day and by night, in a fight and out of it. Our
setting is a dark fairy tale of suffering and lengthening nights. The plan, from how other games pair their music:

| Game | What it does | What we took |
|---|---|---|
| Zelda: Breath of the Wild | the wilds almost silent, a few piano phrases; towns full themes, day and night versions | rests in the wilds; versions by the hour |
| Stardew Valley | a few pieces each morning, then the ambience; rain its own; quiet nights | the day has a rhythm |
| Minecraft (C418) | pieces minutes apart, silence between | the rests |
| Hollow Knight | a theme per area over its ambience; boss music by phase | areas, phases |
| Blasphemous | sacred chant, drones, strings for a religion of suffering | the palette of the soundtrack to come (§6) |
| Skyrim | music by kind (explore, town, dungeon, combat), combat on top, a sting out | the director's order |
| Elden Ring | field silence; boss's second phase its own piece | silence before the knight, his second phase |
| Octopath Traveler | a night version is the day's with fewer instruments | the versions |

## 2. The director (`audio/music.ts`)

One director decides what plays, first to last:

1. **the title**: its own cue (`title`) while the cover is up, whatever place shows behind it;
2. **a scene's music**: a scene's `music` command (engine `SceneCmd`, `story.ts`), a cue or `''` for silence, until the
   scene ends (`Frame.scene.music`);
3. **a boss fight**: while the camera holds over the arena, `boss:<kind>:<phase>`, `boss:<kind>`, `boss` (the kind's last
   segment also: `boss:alberic:2`);
4. **a fight**: `battle` by day and night from the frame's `player.fighting` (the engine's `fightTick`,
   FIGHT_TICKS) and held 7 s past it, faded in over 0.6 s (1.6 s on rainy nights), out in 3 s. Maps in the catalogue's `noBattleMusic` list
   skip this cue and clear the fight's music hold on entry;
5. **the place**: the map's mood (`MapData.music`; a map naming none: `outdoor`, `indoor`, `dark` by its light) in the
   version for the moment.

The place's piece is **held** while anything plays over it and taken up again where it was. A change of the hour or
the weather **waits for the end of the piece playing** unless the current piece loops or the new cue is marked
`enterImmediately`. Changing maps crossfades if the destination resolves to a different cue. Maps sharing a cue
keep the same playback position or rest.
Death silences it all. The moment is the frame's: the hour and `night.dusk/dawn`, which move as the story's night
lengthens, so dusk music comes earlier as the seals fall.

**Cues** (`assets/types.ts` `MusicCue`): pieces (`tracks`, played in a shuffled round never repeating one), `rest`
(silence between pieces, `[least, most]` seconds: the wilds), `volume`, `like` (the same as another cue), `at` (the
versions: `dawn`, `day`, `dusk`, `night`, `rain`, `storm`, `snow`, `fog`; the weather's first). A plain string is a cue of
one piece, as before. A cue can select a matching version before falling back to its `like` cue.
A cue with `ignoreWeather` uses time-of-day versions throughout this lookup. Weather still affects ambience.

**Loudness**: every file's integrated loudness is measured (`npm run loudness`, ffmpeg EBU R128 → `loudness.json`) and
every piece is played at −16 LUFS (boosted by at most 9 dB). Pieces stream through `<audio>` elements into the music
bus, so nothing long is decoded into memory. A page not yet touched starts them on the first touch.

## 3. The ambience (`audio/ambience.ts`)

Made as it plays, WebAudio, no files: the **wind** (brown noise through a wandering band; keener over snow and in a
storm; a thin whistle on cold heights), the **rain** (hiss and drops; muffled under a roof), **running water** by how
much is near the middle of the view, a **fire's** roar and crackles by its nearness (indoors too: a hearth), **birds** by
day (four kinds of song, more at morning), **crickets** by night where it is not cold or wet, now and then an **owl**,
in the dark a **hum** and **drips** that ring, a **room's** quiet indoors, **thunder** rolling in after a strike's flash.
The scene tells it each second what is near (`render/scene.ts` `hearFrame`: terrain tagged `water` and `cold` within 7
cells, the nearest thing `lit` or `burning`).

## 4. Levels (`audio/soundscape.ts`)

Fire bursts use a short sound of tinder catching, with 700 ms between triggers as flames spread.
Campfire ambience, direct skill sounds and explosions have separate paths.

Rain, drops and the delayed thunder roll share a 0.45 gain after roof filtering (about −6.9 dB
relative to the measurements below). Lightning uses the roll alone, rising over half a second.
Wind, rivers and combat effects remain on their own paths.

Two buses, music and ambience, at the player's levels (Options and the title's settings: Music, Ambience; 0.8 by
default), into the sound manager's own way out, so its mute holds. A jingle (a level gained, a quest done, a seal's
power taken up) ducks the music under it. Measured from the game's own output (2026-10-25, defaults, RMS): music
−26.7 dB; the ambience by the title's fire −34.9, a day's or a night's bed −42, rain −36.6, a storm −32.7, a river −38.2,
a fire up close −35.5, a cave −41.8 — the ambience sits under the music, louder only where the world is (a storm).

## 5. OpenWorld's table

Place music uses originals, 车水马龙 and tracks from 喵法自然’s *Depersonalization* collection.
The title settings retain the credit 音乐由【喵法自然】提供. The catalogue references the collection by
number with `DP(n)`. Tracks 22, 23 and 26 use Ogg Vorbis and the rest use the original AAC files.
The pack’s 8-bit pieces remain available for scripted fights, bosses and scenes.

| Number | The collection's tag (and its title) | Where |
|---|---|---|
| 2 | 启程 | chapter endings |
| 3 | 蓝调_爵士_轻松_闲暇 (*Leisure Time*) | shops |
| 4 | 辉煌_险境_勇气_沉重 | Witnesses, first phase |
| 5 | 雨夜_淡淡悲伤 (*Dust Rain*) | rain and storms |
| 8 | 诡异_迷雾_迷失感 | Drowned Graves, marshes and dead woods |
| 11 | 极度悲伤的平静_回忆感_不可追 (*We Could Have...*) | dusk, ruins, Kneelfield, crypts |
| 13 | 华尔兹-圆舞曲_华丽 | Holy City quarters |
| 17 | 八音盒_孤独感 (*Lonely Musicbox*) | title and Fennick’s memory |
| 18 | 轻松_日常_静谧_空旷_巴赫风格 (*Relaxed Campus*) | fields, villages, mill, river, dell and interiors |
| 20 | 末日的暴风雪下废墟漏风 | Frostfang snowfields |
| 22 | 最轻松_旮旯game的菜单 (*Menu*) | night themes, dawn, river and interiors |
| 23 | 星夜_空旷_神远 (*Chrono Temple*) | night themes, Cloudtop, forest and temple |
| 24 | 纯钢琴_葬礼 (*Sad Piano*) | night and Kneelfield |
| 26 | 心流_村庄夜晚_略鬼怪 (*Spiritual Moment*) | barrow, dark forest, hollow and dungeons |
| 34 | 迷失_西域感_辉煌 | White Pans and salt flats |
| 36 | 角色寄了_悲伤 | scenes of loss |
| 37 | 结尾曲的淡然感 (结尾曲) | Woundstone Foot, fields, village dusk and ford |
| 38 | 找回记忆般却无可挽回的迷惘 (卡森德拉-回忆) | title, Cloudtop, field dusk, woods and dell |
| 39 | 悠扬的小提琴_淡淡悲伤 (卡森德拉-轻松平常-1) | fields, village dusk, mill, ford and river dusk |
| 40 | 都市蓝调 (卡森德拉-轻松平常-2) | villages and shops |
| 43 | 冥想_内省 (思考内省-1) | Cloudtop, field night and temple |
| 45 | 危机发生_灾厄_鬼气 | Lashmarks and badlands |
| 46 | 危机发生_灾厄_人祸 | scripted Lashmarks battle |
| 47 | 下水道 | hollow, ruins, caves, crypts and dungeons |

Firstlight's outdoor daytime cue (`firstlight`) uses the user-selected `车水马龙.wav`, encoded as
`public/assets/lsw/Audio/Musics/che-shui-ma-long.ogg` (Vorbis quality 6, 44.1 kHz stereo, about 92 seconds).
It keeps the village's 15–40 second daytime rests and its existing dusk cue. Rain and storms change the ambience,
while the song still follows the hour. The Held Ground (`haven`)
uses the same daytime theme with five-second rests. At night it switches immediately to track 22 at 28%
with two minutes of silence after each play. Firstlight's
general store uses the same cue as the village: entering or leaving keeps the current piece and its position (or its rest),
including the square's dusk and night versions. Weather-based cues use the world's weather indoors too, and the
ambience follows the roof. Other towns and interiors use separate playlists. The dragon uses `战斗爽.wav`,
encoded as `public/assets/lsw/Audio/Musics/battle-thrill.ogg` (about 61.5 seconds), looping without a rest;
a 4 dB high shelf cut at 3 kHz softens the original WAV before Vorbis encoding. Playback gain is 72%.
The Witnesses open with track 04 at 59% and keep Ascension for phase two. Rebuild the world after changing a map's cue; loaded saves fetch
the map data again, so the new cue also applies to existing characters.

From dawn until nightfall the descent uses Depersonalization tracks 43 (Cloudtop), 37 (Woundstone Foot)
and 39 (Vesper Ford) at 38%, 40% and 35% gain respectively, with 60–120 seconds of ambience between plays.

The original piece Village Afterglow plays on Dawn Hill and at the Wayside during daylight.
It rests for 45–90 seconds between plays at 45% gain. Dawn Hill rejoins the Firstlight night theme
and the Wayside uses the field night cue.

The overworld uses the 44-second piece The Long Road (`the-long-road.ogg`)
at 56% gain, with 25–50 seconds between plays. Ordinary combat uses the 30-second
Crossed Blades (`crossed-blades.ogg`) at 75% gain without a rest. Rain or storms at night lower it
to 44% with a 1.6-second crossfade. Changes to the mix during combat keep the loop's position.
The scripted Lashmarks battle pairs track 46 with Fight 17 by day or Tension at night (60%).
Sorrow pairs track 36 with Lament (43%). Chapter endings pair track 02 with End Theme 2 (45%).
The credits keep their own theme.

**Second round of global music configuration**

In clear or cloudy daylight, regional cues rest for 60–120 seconds. Snowfields use track 20 (24%),
the Drowned Graves and fen wetlands 08 (29%), the Lashmarks and badlands 45 (32%), the White Pans
and salt flats 34 (31%), the White Stair and highlands 23 (31%), the Holy City's eight quarters
13 (35%), and Stillmere and the Mending Springs 43 (29%). These cues fall back to their previous
field or village playlists at dawn, dusk, night and in rain, storms, snow or fog.
Kneelfield and the Kingdom retain their piano playlist at 39%.

The common field, village and indoor playlists vary by time and location. Track 40 appears in shops
and towns, track 24 in quiet rooms at night, and track 47 in caves and the crypts. The rain and
storm variants of fields, villages and rivers resolve to the same `soft_rain` cue at 18% gain.

Dusklea and Millbrook's Fields share track 18 by day (36% gain). Westwood's five clearings and the
Charcoal Dell use track 38 through dusk (32%). Their usual night themes return at nightfall.
At the Reed Bend, rain and storms crossfade into track 05 at 18% gain after loudness matching,
leaving 90–150 seconds of ambience between plays. Clear weather uses the river cues.
Track 17 (28%) accompanies Fennick's recollection of the knight in Firstlight.

At night, Vesper Ford, Firstlight, Dawn Hill, Woundstone Foot and Cloudtop play Depersonalization track 22 at 40%.
Dusklea, Hushwood and Thornwood Hollow play track 23 at 38%. These eight maps and Firstlight's general store select music
by time alone at all hours. Both tracks crossfade in at nightfall and loop without a rest.
Ordinary fights leave the place music playing in those locations. Scenes and bosses keep their priority.
This also applies to Millbrook, the Charcoal Dell, the Reed Bend and the named west-bank wilderness
cells in `VALLEY`. These places keep their own music and weather rules. Other wild cells still use battle music.
Cricket chirps are disabled in Dusklea, Hushwood and Thornwood Hollow through the catalogue's `noCrickets` map list.

All three floors of Longsleep Barrow share Depersonalization track 26 at 36%. It loops at all hours and continues across
the stairs. Ordinary fights on the first two floors keep it playing. In the Warden's Sanctum, normal fight music
takes over during combat and track 26 resumes afterward.

Moods: `cloudtop`, `field` (dawn, dusk, night, rain versions), `village` (dusk by the fire, an almost silent night,
rain), `millbrook`, `river` (the Reed Bend), `ford`, `forest` / `dark_forest`, `hollow`, `dell`, `ruins`, `kneelfield`,
`interior` (and its night), `shop`, `temple`, `cave`, `crypt` (the barrow, its crypts), `dungeon`, `worldmap`, `haven`.
The scenes': `severin` (the night of the flame, the grey man at the crown), `revelation` (the letter), `sorrow` (the
knight's death), `ending` (Part One's card, Chapter One's, the dragon's), `credits`; silence as one steps into the
knight's ring. `games/openworld/tools/test/music.test.ts` holds every map to a cue at every hour and weather, every cue
the runtime and the scenes ask for to the table, every file to the assets and a measured loudness.

## 6. A soundtrack of our own (route C)

The pack stays a stand-in. The direction: a small acoustic ensemble (string quartet, piano, guitar or lute, recorder,
accordion, harp, wordless choir, organ, bells), with motifs — *Firstlight* (warm, rising: title, village, campfire,
endings), *the Five Sufferings* (five descending notes, Phrygian: chapels, shrines, the Seal-bearers), *Lumi* (harp or
celesta), *the grey man* (cold, dissonant). Samples of ten core cues are made with an open model (ACE-Step) on
lmmslab-03 for the user to judge; the table takes them as they are chosen (`npm run loudness` measures them).
