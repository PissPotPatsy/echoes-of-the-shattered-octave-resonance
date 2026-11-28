# Enemies, beasts and named horrors

**43 unique enemy IDs.** This combines the classic game's ENEMIES table (26 entries), every area-specific foe that installs itself into that table (the Hanger, Greenroot, the Flume, Night at the Orchard, the Dawning Heights, the Anchorage, the Pilgrim Stair, the Rift Wall and the Chalk Cliffs), and Resonance's real-time bestiary (7 entries). Six IDs — hound, legionnaire, proctor, golem, quiet and wearer — appear in both systems and carry both sets of numbers.

The classic entries are the original definitions. The Resonance entries are the standalone app’s rebalanced real-time definitions. Where the same creature appears in both, both sets of numbers are shown.

| ID | Name | Type | Classic HP | Resonance HP | Source |
|---|---|---|---:|---:|---|
| `hound` | Cacophony Hound | both | 18 | 70 | `js/data.js` |
| `legionnaire` | Carillon Legionnaire | both | 34 | 160 | `js/data.js` |
| `golem` | Steam Golem | both | 52 | 280 | `js/data.js` |
| `proctor` | Catalogue Proctor | both | 22 | 90 | `js/data.js` |
| `mites` | Cacophony Swarm | classic | 10 |  | `js/data.js` |
| `wearer` | The Wearer | both | 90 | 1600 | `js/data.js` |
| `quiet` | A Quiet | both | 40 | 150 | `js/data.js` |
| `aegis` | The Aegis Sentinel | classic | 120 |  | `js/data.js` |
| `weaverling` | Weaverling | classic | 14 |  | `js/data.js` |
| `drowned` | Drowned Hollow | classic | 26 |  | `js/data.js` |
| `pressman` | Pressman Mallow | classic | 80 |  | `js/data.js` |
| `weaver` | The Phantom Weaver | classic | 150 |  | `js/data.js` |
| `horn` | Office Listening-Horn | classic | 34 |  | `js/data.js` |
| `marine` | Cutter-Man | classic | 30 |  | `js/data.js` |
| `bosun` | Bosun Teller | classic | 64 |  | `js/data.js` |
| `dirge` | Dirge | classic | 24 |  | `js/data.js` |
| `warden` | Chord-Warden | classic | 62 |  | `js/data.js` |
| `requiem` | The Unended Office | classic | 170 |  | `js/data.js` |
| `wearer_coda` | The Wearer | classic | 140 |  | `js/data.js` |
| `broodmother` | The Brood-Mother | classic | 96 |  | `js/data.js` |
| `tongueless` | Tongueless of the Quiet Faith | classic | 30 |  | `js/data.js` |
| `deacon` | The Deacon of the Unrung Bell | classic | 110 |  | `js/data.js` |
| `outrider` | Office Outrider | classic | 30 |  | `js/data.js` |
| `hushwarden` | Office Hushwarden | classic | 48 |  | `js/data.js` |
| `hushmoth` | Hush-Moths | classic | 12 |  | `js/data.js` |
| `captain` | Outrider-Captain Hal Brennick | classic | 130 |  | `js/data.js` |
| `briarsprite` | Briar-sprite | classic | 7 |  | `js/flume16.js` |
| `miredrone` | Mire-drone | classic | 30 |  | `js/parish.js` |
| `fretcrawler` | Fret-crawler | classic | 20 |  | `js/parish.js` |
| `p22_woolwight` | Woolwight | classic | 72 |  | `js/hanger22.js` |
| `p22_lambkin` | Lambkin | classic | 12 |  | `js/hanger22.js` |
| `p22_oldfleece` | The Old Fleece | classic | 230 |  | `js/hanger22.js` |
| `p17n_hollow` | A Hollow (Night at the Orchard) | classic | 8 |  | `js/longnight17.js` |
| `p17n_hound` | Cacophony Hound (Night at the Orchard) | classic | 14 |  | `js/longnight17.js` |
| `p17n_moth` | Pale Moth | classic | 10 |  | `js/longnight17.js` |
| `p92_lamplighter` | The Lamplighter of the Seventh Chain | classic | 170 |  | `js/heights92.js` |
| `p92_bleachhound` | Bleach-Hound | classic | 22 |  | `js/heights92.js` |
| `p94_nineteen` | The Nineteen | classic | 190 |  | `js/anchorage94.js` |
| `p95_sant` | Brother-Captain Aurel Sant | classic | 200 |  | `js/pilgrim95.js` |
| `p95_flambeau` | A Flambeau of the Chain | classic | 46 |  | `js/pilgrim95.js` |
| `p100_stray` | The Stray in Magazine Four | classic | 900 |  | `js/rift100.js` |
| `p96c_remnant` | Shadow Remnant | classic | 99999 |  | `js/cliffs96.js` |
| `mite` | Cacophony Swarm | resonance |  | 26 | `js/resonance/content.js` |

## Classic and area bestiary

## Cacophony Hound

`hound`

> Static with appetite. Up close you can hear screaming inside it.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 18 | 3–7 | 2.3 | 1 | 12 | 0.8 |

**Traits:** `cacophony`, `noiseLure`  
**Source:** `js/data.js`

**Resonance version:** HP 70 · damage 11 · speed 132 · aggro 260 · reach 46 · poise 22 · XP 28  
**Tell / tactic:** It gathers itself low before it leaps. Sidestep, do not back away.  

## Carillon Legionnaire

`legionnaire`

> A bell-shaped helm. Stand close and you can hear someone murmuring inside.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 34 | 4–9 | 1.1 | 1.2 | 25 | 1 |

**Traits:** `core`  
**Source:** `js/data.js`

**Resonance version:** HP 160 · damage 18 · speed 66 · aggro 230 · reach 78 · poise 46 · XP 55  
**Tell / tactic:** The halberd comes around in a wide arc. Roll through it, not away.  

## Steam Golem

`golem`

> A boiler on legs. It vents when it is about to swing.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 52 | 8–16 | 0.9 | 1.4 | 60 | 1.15 |

**Traits:** `armored`  
**Source:** `js/data.js`

**Resonance version:** HP 280 · damage 26 · speed 48 · aggro 250 · reach 66 · poise 80 · XP 110  
**Tell / tactic:** The vent is the tell. Step out of the ring before the slam lands.  

## Catalogue Proctor

`proctor`

> Grey oilcloth, silver mesh, a hand-press tuned to 741.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 22 | 3–6 | 1.5 | 1.1 | 20 | 1 |

**Traits:** `press`, `core`  
**Source:** `js/data.js`

**Resonance version:** HP 90 · damage 13 · speed 74 · aggro 330 · reach 210 · poise 26 · XP 42  
**Tell / tactic:** It raises the press before it fires. Break line of sight or close the distance.  

## Cacophony Swarm

`mites`

> Mites and leeches. They strip a room of sound.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 10 | 1–3 | 1.8 | 0.9 | 8 | 0.55 |

**Traits:** `cacophony`  
**Source:** `js/data.js`

## The Wearer

`wearer` · **boss**

> It wears Tobin Ashgrove. It has been practising your voice.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 90 | 6–14 | 1.6 | 1.3 | 150 | 1.1 |

**Traits:** `cacophony`  
**Source:** `js/data.js`

**Resonance version:** HP 1600 · damage 30 · speed 82 · aggro 900 · reach 96 · poise 140 · XP 900  
**Tell / tactic:** When it stops moving, it is listening for you. Break the line.  

## A Quiet

`quiet`

> A hole in the world. Glass shot cannot ring inside it. Iron can.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 40 | 4–9 | 1 | 1.1 | 40 | 1 |

**Traits:** `quiet`  
**Source:** `js/data.js`

**Resonance version:** HP 150 · damage 20 · speed 58 · aggro 300 · reach 60 · poise 40 · XP 70  
**Tell / tactic:** It silences voice within its reach. Fight it with the blade.  

## The Aegis Sentinel

`aegis`

> Nine feet of Catalogue bronze, DEFEND THE SINGERS stencilled across the chest. It stands between you and the risers. The hymn board is behind it.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 120 | 6–12 | 1 | 1.45 | 120 | 1.35 |

**Traits:** `armored`, `chord`  
**Source:** `js/data.js`

## Weaverling

`weaverling`

> A spider of static and lilac thread with a cluster of little mouths. Its threads stick, and slow you.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 14 | 2–5 | 2.1 | 0.9 | 12 | 0.55 |

**Traits:** `cacophony`, `noiseLure`, `web`  
**Source:** `js/data.js`

## Drowned Hollow

`drowned`

> A Hollow with a Cacophony in it. When it sees you it screams in seventy voices, and everything in the mist hears.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 26 | 3–8 | 1.4 | 1 | 22 | 1 |

**Traits:** `cacophony`, `shriek`  
**Source:** `js/data.js`

## Pressman Mallow

`pressman`

> Office of the Catalogue, Second Pressings. A hand-press on his back and a round-book on a chain. He does the ones who wander off the register.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 80 | 6–12 | 1.2 | 1.25 | 90 | 1.2 |

**Traits:** `press`, `forget`, `armored`  
**Source:** `js/data.js`

## The Phantom Weaver

`weaver`

> A named horror of the Cacophony. It weaves the voices Whisper-Grove forgot into a shroud, and it speaks in all of them.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 150 | 7–14 | 1.3 | 1.5 | 220 | 1.45 |

**Traits:** `cacophony`, `fearless`, `mimic`, `summon` = weaverling, `web`  
**Source:** `js/data.js`

## Office Listening-Horn

`horn`

> A brass ear-trumpet on an iron tripod, with a dial in Hertz. It hunts by sound, and when it hears you it tells everybody.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 34 | 0–0 | 0 | 0.01 | 30 | 1 |

**Traits:** `horn`, `noiseLure`, `armored`  
**Source:** `js/data.js`

## Cutter-Man

`marine`

> Office boarding crew, grey oilcloth and a grapnel line. They do not chase you. They reel you in.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 30 | 3–7 | 1.5 | 1.1 | 26 | 1 |

**Traits:** `core`, `grapnel`  
**Source:** `js/data.js`

## Bosun Teller

`bosun`

> The cutter's bosun. He has the hold key on a lanyard round his neck, and he keeps the count.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 64 | 5–10 | 1.4 | 1.2 | 70 | 1.18 |

**Traits:** `core`, `grapnel`, `armored`  
**Source:** `js/data.js`

## Dirge

`dirge`

> A Cacophony made of three hundred years of eaten funeral songs. Near it your own voice runs out of you, into the mourning.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 24 | 2–6 | 1 | 1 | 24 | 0.95 |

**Traits:** `cacophony`, `dirge`  
**Source:** `js/data.js`

## Chord-Warden

`warden`

> A marble choirmaster who has stood at the Mausoleum's graves so long it has started to keep them. Its mouth is open, and something in there sings.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 62 | 6–12 | 0.8 | 1.3 | 60 | 1.25 |

**Traits:** `armored`, `toll`  
**Source:** `js/data.js`

## The Unended Office

`requiem`

> A named horror of the Cacophony that has eaten every funeral office ever sung in the Mausoleum of Chords, and sings them back.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 170 | 7–15 | 1.25 | 1.5 | 260 | 1.5 |

**Traits:** `cacophony`, `fearless`, `coda`, `mimic`  
**Source:** `js/data.js`

## The Wearer

`wearer_coda`

> It wears Tobin Ashgrove. It has followed you a hundred miles through the mist, and it has practised everyone.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 140 | 7–15 | 1.5 | 1.4 | 260 | 1.2 |

**Traits:** `cacophony`, `fearless`, `coda`, `mimic`  
**Source:** `js/data.js`

## The Brood-Mother

`broodmother`

> The queen of the nests. Her egg-sac is full of small faces, and every few breaths one of them gets legs.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 96 | 5–11 | 1.1 | 1.3 | 120 | 1.25 |

**Traits:** `cacophony`, `fearless`, `web`, `summon` = weaverling  
**Source:** `js/data.js`

## Tongueless of the Quiet Faith

`tongueless`

> A brother of the Quiet Faith. He cut out his own tongue to be already quiet. He makes no sound at all when he runs.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 30 | 4–9 | 1.5 | 1.1 | 26 | 1 |

**Source:** `js/data.js`

## The Deacon of the Unrung Bell

`deacon`

> He carries a bell with no clapper. When he lifts it, nothing rings, and nothing near him can.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 110 | 6–12 | 1.2 | 1.2 | 140 | 1.15 |

**Traits:** `wilds`, `deaconAura`, `wildsBoss`  
**Source:** `js/data.js`

## Office Outrider

`outrider`

> A crossbowman of the Arbiter's column, in a grey oilskin. He would rather shoot you from forty feet than meet you at four.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 30 | 3–7 | 1.4 | 1.1 | 30 | 1 |

**Traits:** `core`, `wilds`, `crossbow`  
**Source:** `js/data.js`

## Office Hushwarden

`hushwarden`

> A felted iron bell on a staff. When it comes down on you, the sound goes out of your mouth for a while, and you cannot sing.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 48 | 5–10 | 1 | 1.3 | 40 | 1.1 |

**Traits:** `core`, `armored`, `mute`  
**Source:** `js/data.js`

## Hush-Moths

`hushmoth`

> Pale moths of the Hush, drawn to light. They eat the light first and then the sound. Glass shot cannot ring in them.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 12 | 1–3 | 1.9 | 0.9 | 10 | 0.8 |

**Traits:** `hushkin`, `moth`  
**Source:** `js/data.js`

## Outrider-Captain Hal Brennick

`captain`

> The officer the Arbiter's column sent to find out why OC-742 stopped reporting. He carries a lit hush-lantern and a sabre, and he is not in a hurry.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 130 | 6–13 | 1.3 | 1.25 | 160 | 1.1 |

**Traits:** `core`, `wilds`, `rally`, `wildsBoss`  
**Source:** `js/data.js`

## Briar-sprite

`briarsprite` · **spore-fauna**

> Spore-fauna, mutated out of the verge-briar: the size of a cat, all thorn and pale little lamps. It strips leather and bootlace in under a minute, and what it opens does not close quickly.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 7 | 1–2 | 2.4 | 0.8 | 8 | 0.5 |

**Traits:** `bleed 4/s`, `bleed cap 8`, `fat 6`  
**Where met:** The Flume road and the Flume country  
**Source:** `js/flume16.js`

## Mire-drone

`miredrone` · **beast**

> A low, wallowing beast the size of a calf, the colour of the bank it lies in. It does not hunt. It hums, one note, under hearing, and everything near it gets a little heavier. Leave it be, or put it down.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 30 | 3–7 | 0.75 | 1.25 | 26 | 0.95 |

**Traits:** `drone`  
**Where met:** Greenroot, the reed-beds, the Flume country  
**Source:** `js/parish.js`

## Fret-crawler

`fretcrawler` · **beast**

> Flat as a flagstone and the same grey, with a shell ridged like the neck of a lute. You do not see it until it moves. What it bites it cuts: after it, no Song will hold its pitch for a while.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 20 | 3–6 | 2.05 | 1.0 | 30 | 0.62 |

**Traits:** `sever`, `ambush`  
**Where met:** Greenroot, the dry Flume, the Under-Shelves  
**Source:** `js/parish.js`

## Woolwight

`p22_woolwight` · **barrow-beast**

> A heap of grey fleeces taller than a man, stitched with thorn, three sheep’s heads set in it at the wrong heights. It bleats like a ewe that has lost her lamb. It will not come into firelight. When it comes at you, the wool splits, and out of it, on a neck of raw meat, comes a bull’s skull with the skin gone and the jaw hanging open.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 72 | 7–15 | 1.75 | 1.35 | 95 | 1.3 |

**Traits:** `woolwight`, `fire-shy`  
**Where met:** The Hanger and the barrow  
**Source:** `js/hanger22.js`

## Lambkin

`p22_lambkin` · **barrow-beast**

> A ball of wet wool on twig legs, the size of a lamb. It bleats, very small, and bites.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 12 | 2–5 | 2.3 | 0.9 | 10 | 0.5 |

**Traits:** `woolwight`  
**Where met:** The Hanger and the barrow  
**Source:** `js/hanger22.js`

## The Old Fleece

`p22_oldfleece` · **boss** · **boss**

> The oldest of them, the size of a cart, fleeces to the roof, a bell at its throat with the clapper wrapped in wool. It has been under the barrow a long time.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 230 | 10–20 | 1.2 | 1.7 | 420 | 1.9 |

**Traits:** `boss`, `woolwight`  
**Where met:** The Hanger, beneath the barrow  
**Source:** `js/hanger22.js`

## A Hollow (Night at the Orchard)

`p17n_hollow` · **hollow**

> One of the Unstrung, walking toward a held voice. It does not hurry, and it does not know it is walking.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 8 | 1–2 | 0.95 | 0.95 | 5 | 1.0 |

**Traits:** `slow`, `voice-lured`, `light-slowed`  
**Where met:** Night at the Orchard extra  
**Source:** `js/longnight17.js`

## Cacophony Hound (Night at the Orchard)

`p17n_hound` · **cacophony**

> Static with appetite. It has come for the singer.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 14 | 2–5 | 2.15 | 1.0 | 9 | 0.8 |

**Traits:** `cacophony`, `noise-lured`, `light-slowed`  
**Where met:** Night at the Orchard extra  
**Source:** `js/longnight17.js`

## Pale Moth

`p17n_moth` · **hushkin**

> A pale moth, drawn to the lamps. It drinks the light first.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 10 | 0–0 | 1.7 | 0.6 | 4 | 0.8 |

**Traits:** `hushkin`, `moth`, `silent`  
**Where met:** Night at the Orchard extra  
**Source:** `js/longnight17.js`

## The Lamplighter of the Seventh Chain

`p92_lamplighter` · **boss** · **keeper**

> A Flambeau who stayed below the line when his chapter went up, and has been correcting the Tiers for seven years. He carries glass-fire into the dark, and burns what the dark has kept.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 170 | 6–12 | 1.2 | 1.35 | 260 | 1.15 |

**Traits:** `keeper`, `glass-fire`  
**Where met:** The Dawning Heights, the Seventh Chain  
**Source:** `js/heights92.js`

## Bleach-Hound

`p92_bleachhound` · **cacophony**

> A Dissonance Hound whose wrong notes have been bleached white. It hunts the edge of the light.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 22 | 3–8 | 2.4 | 1.0 | 16 | 0.8 |

**Traits:** `cacophony`, `noise-lured`  
**Where met:** The Dawning Heights  
**Source:** `js/heights92.js`

## The Nineteen

`p94_nineteen` · **boss** · **keeper**

> Nineteen men lost to jerking tethers, cohered into one working shape of voltage. They haul on a chain that is already made fast, and they do not stop.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 190 | 7–13 | 1.15 | 1.5 | 280 | 1.35 |

**Traits:** `keeper`, `voltage`, `chain`  
**Where met:** The Anchorage  
**Source:** `js/anchorage94.js`

## Brother-Captain Aurel Sant

`p95_sant` · **boss** · **keeper**

> Brother-Captain of the Flambeaux of the Chain. He holds the steps with glass-fire, and his faith is in good repair: the fire stands as high as his forearm.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 200 | 7–13 | 1.3 | 1.7 | 300 | 1.0 |

**Traits:** `keeper`, `glass-fire`  
**Where met:** The Pilgrim Stair  
**Source:** `js/pilgrim95.js`

## A Flambeau of the Chain

`p95_flambeau` · **humanoid**

> A brother of the Flambeaux, in crimson, his censer lit on its chain. The Bleach parts round glass-fire: he walks the chain in his own shade.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 46 | 4–9 | 1.5 | 1.3 | 42 | 1.0 |

**Traits:** `glass-fire`, `chain`  
**Where met:** The Pilgrim Stair  
**Source:** `js/pilgrim95.js`

## The Stray in Magazine Four

`p100_stray` · **boss** · **legionnaire**

> A Carillon Legionnaire, left with the Watch to guard the powder. Nine days ago it stopped in the middle of its patrol. It lets nobody into the magazine, and it says a cradle-song, three lines of it, over and over.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 900 | 5–11 | 1.0 | 1.3 | 0 | 1.05 |

**Traits:** `legionnaire`, `cradle-song`, `no-xp`  
**Where met:** The Rift Wall, Magazine Four  
**Source:** `js/rift100.js`

## Shadow Remnant

`p96c_remnant` · **shadow**

> A shadow with nothing to cast it. It goes up the rock the way a shadow goes when the sun moves.

| HP | Damage | Speed | Reach | XP | Scale |
|---:|---|---:|---:|---:|---:|
| 99999 | — | 0 | 0 | 0 | 1.0 |

**Traits:** `invulnerable`, `shadow`, `no-xp`  
**Where met:** The Chalk Cliffs  
**Source:** `js/cliffs96.js`

## Resonance bestiary

The standalone app’s real-time enemies: HP, contact damage, movement speed, aggro radius, reach, poise and the tell that precedes their attack.

### Cacophony Hound

`hound` · **hound**

> Static with appetite. Up close you can hear screaming inside it.

| HP | Damage | Speed | Aggro | Reach | Poise | XP |
|---:|---|---:|---:|---:|---:|---:|
| 70 | 11 | 132 | 260 | 46 | 22 | 28 |

**Tell / tactic.** It gathers itself low before it leaps. Sidestep, do not back away.

**Traits:** `radius` = 20, `height` = 52  
**Source:** `js/resonance/content.js`

### Carillon Legionnaire

`legionnaire` · **humanoid**

> A bell-shaped helm. Stand close and you can hear someone murmuring inside.

| HP | Damage | Speed | Aggro | Reach | Poise | XP |
|---:|---|---:|---:|---:|---:|---:|
| 160 | 18 | 66 | 230 | 78 | 46 | 55 |

**Tell / tactic.** The halberd comes around in a wide arc. Roll through it, not away.

**Traits:** `radius` = 24, `height` = 104  
**Source:** `js/resonance/content.js`

### Catalogue Proctor

`proctor` · **caster**

> Grey oilcloth, silver mesh, a hand-press tuned to 741.

| HP | Damage | Speed | Aggro | Reach | Poise | XP |
|---:|---|---:|---:|---:|---:|---:|
| 90 | 13 | 74 | 330 | 210 | 26 | 42 |

**Tell / tactic.** It raises the press before it fires. Break line of sight or close the distance.

**Traits:** `radius` = 22, `height` = 100  
**Source:** `js/resonance/content.js`

### Steam Golem

`golem` · **golem**

> A boiler on legs. It vents when it is about to swing.

| HP | Damage | Speed | Aggro | Reach | Poise | XP |
|---:|---|---:|---:|---:|---:|---:|
| 280 | 26 | 48 | 250 | 66 | 80 | 110 |

**Tell / tactic.** The vent is the tell. Step out of the ring before the slam lands.

**Traits:** `radius` = 30, `height` = 118  
**Source:** `js/resonance/content.js`

### A Quiet

`quiet` · **quiet**

> A hole in the world. Glass shot cannot ring inside it. Iron can.

| HP | Damage | Speed | Aggro | Reach | Poise | XP |
|---:|---|---:|---:|---:|---:|---:|
| 150 | 20 | 58 | 300 | 60 | 40 | 70 |

**Tell / tactic.** It silences voice within its reach. Fight it with the blade.

**Traits:** `radius` = 24, `height` = 108  
**Source:** `js/resonance/content.js`

### Cacophony Swarm

`mite` · **swarm**

> Mites and leeches. They strip a room of sound.

| HP | Damage | Speed | Aggro | Reach | Poise | XP |
|---:|---|---:|---:|---:|---:|---:|
| 26 | 6 | 126 | 190 | 34 | 8 | 12 |

**Tell / tactic.** They come in numbers. Keep moving.

**Traits:** `radius` = 14, `height` = 26  
**Source:** `js/resonance/content.js`

### The Wearer

`wearer` · **boss**

> It wears Tobin Ashgrove. It has been practising your voice.

| HP | Damage | Speed | Aggro | Reach | Poise | XP |
|---:|---|---:|---:|---:|---:|---:|
| 1600 | 30 | 82 | 900 | 96 | 140 | 900 |

**Tell / tactic.** When it stops moving, it is listening for you. Break the line.

**Traits:** `radius` = 34, `height` = 128  
**Source:** `js/resonance/content.js`
