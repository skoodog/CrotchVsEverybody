# Chapters 01 and 02 release checks

**December 18, 2026** • Windows • Chrome 159 • WebGL 2

[Production](https://crotchvseverybody.vercel.app/) · [Fourth & Wrong](https://crotchvseverybody.vercel.app/Kickoff.html) · [Stage view](https://crotchvseverybody.vercel.app/Kickoff.html#band) · [Lucky 7](https://crotchvseverybody.vercel.app/Pawn.html) · [Design guide](https://crotchvseverybody.vercel.app/Design.html)

## Results

| Area | Result | What was checked |
| --- | --- | --- |
| Menus | Pass | Keyboard navigation, volume, fullscreen, mission brief, preview, pause, resume, restart, graphics setting and both modes. Controls fit five viewport sizes from phone portrait to desktop. |
| Normal chapter | Pass | Entrance and alley routes, offices, invoice, shotgun, phone and drum, service bell and lift, direct combat, death, return to sedan and score. |
| Lucky 7 | Pass | All ten pickups, both doors, register scan, silent miss and surprise shot, visible path prediction, equipment switching and contact with each tool. |
| Ticket 07 | Pass | Correct clue order, detection reset, side approach rejection, work animation, ten shrinking timing windows, complete payout, early press, timeout and a wrong last key. Earl retaliated and the player could switch weapons after an escape. |
| Touch and keyboard | Pass | An emulated 844 × 390 phone used SM, USE and FIRE, alternating taps and keyboard inputs across ten beats. The meter held position on pause and reached 100 after the last beat. |
| Wrench and cleaver | Pass | Quick, extended and released encounters. Three fictional cleaver cues, successful finish, incorrect response and missed window. |
| Contact and movement | Pass | 32 reticle and hit comparisons across four weapon configurations. Arm, leg and low-hit reactions, moving targets, line of sight, cover, vaults, glass, gait, character rig, fall contacts, reload and pump. |
| Lift | Pass | Early activation blocked. An empty drop spared Earl. Confirmed contact played one gurgle and scored 100. |
| Sidestep | Pass | The white ring and input share the same clock. A stepped keyboard run cleared the rooftop with A. A separate Chrome touchscreen run tapped D and reached the bus. Early, late and absent inputs each took a hit. Correct inputs preserved full health with the camera facing forward, sideways and backward. |
| Nightmare | Pass | Transformation, reaction to raised blades and chainsaw, circling, scent break, temporary headshot down, regeneration, dodge, rooftop fall, bus ending and defeat. |
| Audio and previews | Pass | Dialogue, taunts, impacts, crying, defeat lines, Viral sounds, spatial audio, TV tape loop, VHS effects and eleven preview scenes. |
| Interactive guide | Pass | Seven route buttons, 51 photos, 21 comparisons, audio clips and linked viewers. |
| Seven of Spades | Pass | Walked through the pawn shop on touch. Checked the inside door, seven introduction cards, seating, table camera, eight animated regions, phone prank, call and exit. Forced separate $80,000 win and bust showdowns via seeded browser tests. Checked every guest’s loss, cash-out, the automatic exit and the missing shed. |
| Poker audio | Pass | All 68 MP3 cues decoded with signal. The eight seat cues fired in order at natural pitch, with separate archival and performance captions. Checked the parody label, ceasefire exchange, Sugarbear’s new tagline, workplace injury pitch and card toss during a live hand. Measured silence between replies and between scenes. |
| Earl in Blender | Pass | Loaded the saved project and checked both packed textures, 60 mesh objects and 13,560 vertices per face. Verified halfway infection, living sneer, fully infected close-up, jaw opening, cut to black and reset. |
| Patio accident | Pass | Normal walking, two sprint outcomes, fire pit collision, Kat and June’s separate captions, alternating punchlines, skip, result and reset. |
| Poker rules and models | Pass | All nine hand categories and tie breaks, unequal all-ins, short raises, side pots, heads-up action and 650 deals conserving $80,000. Sampled seven Blender models in 7,560 poses, including Sugarbear’s business card toss for table contact. No sampled vertex penetrated the rail or table slab. |
| Driving and dodge practice | Pass | Touch and keyboard checks for early misses, retry, input timing, selecting a route, braking, driving and replay. |
| Watch party | Pass | Completed a clean 5/5 run through the rooms and front exit, including one freezer stash. Separate scenarios checked witnesses, gunfire, the bartender’s call, a 60-second countdown, five officers with sight of the player, defeat and reset. |
| Savvy Mode and optional scenes | Pass | Vision rays, predicted routes, $30 tab, five purchases, reticle drift, invitation, cutscenes, return from the women’s room and focus toggle. |
| TV and band | Pass | Reviewed three highlights and three Sunny Hound ads, plus crowd response states. Tested the actual stage entry, decoded music, featured segment, pause, resume and return to the bar. The supplied MP3 matches the source byte for byte. |
| Banjo player | Pass | Tested stage and concert entry, the cheer, Crotch's answer, skipping before the reveal, returning to the bar and blocking a second cheer in the same run. |
| Model data | Pass | Compared every browser-decoded model byte for byte against its source GLB. |
| Delivery | Pass | Local HTTP checks covered 15 pages, the browser icon, all shortcuts, the Chapter 2 menu and 26 guide links. Web archive entries were verified individually against their source pages. |

## Reproduce

Run `npm ci`, `npm run build`, `npm test`, `node tools/bar.cjs`, `node tools/patio.cjs`, `node tools/banjo.cjs`, `node tools/mesh-check.cjs`, `node tools/holdem.cjs`, `node tools/rail.cjs`, `node tools/shed.cjs` and `node tools/web-check.cjs` from the project directory. The browser suite uses both instrumented fixed-step simulations and unmodified standalone pages with controlled frame timing. Use `node tools/stage.cjs` to prepare the static folder. Set `SWEEP=1` for the shed test to deal a winning hand to Crotch. Set `PITCH=1` to time the new conversations and check Sugarbear’s exchange before the showdown. The default checks a loss and a disappearing shed. The live comparison is `node tools/live-check.cjs https://crotchvseverybody.vercel.app/` against the exact published revision.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Play.html | 36,947,448 | `9d244e7f55d1e5d5600cf6c20633a47ec337459fa774876c65902b98324e3748` |
| Design.html | 16,902,800 | `30aecfdf676b580f2eef164d7590de2e9b2a59957854a1dfed267210bc04184b` |
| Kickoff.html | 22,591,403 | `dd7cd7f4e2537e76ab9b421337c4f0b60b2eb3a69566f3dd567b8bd9b5f4e9ba` |
| Crotchcrickets-Web.zip | 74,176,356 | `f7469846d3257e03780f6660a11e353579224a9b53656765e3f52576769de16e` |

## Coverage limits

Physical phones, Safari, Firefox, gamepads, sustained hardware performance, slow connections and high concurrent traffic were outside this pass. Touch input was emulated in Chrome. The large, self-contained game and guide may load slowly on cellular connections. The separate chapter files include embedded media. The mobile and fixed-clock tests cover specific combinations of actions and do not exhaust every NPC interaction.
