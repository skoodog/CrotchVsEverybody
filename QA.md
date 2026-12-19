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
| Back room | Pass | Entered via the pawn shop. The test compared eight seat regions across frames, dealt a hand, called and exited. The rules suite checked generated hands and settlement. |
| Driving and dodge practice | Pass | Touch and keyboard checks for early misses, retry, input timing, selecting a route, braking, driving and replay. |
| Watch party | Pass | Completed a clean 5/5 run through the rooms and front exit, including one freezer stash. Separate scenarios checked witnesses, gunfire, the bartender’s call, a 60-second countdown, five officers with sight of the player, defeat and reset. |
| Savvy Mode and optional scenes | Pass | Vision rays, predicted routes, $30 tab, five purchases, reticle drift, invitation, cutscenes, return from the women’s room and focus toggle. |
| TV and band | Pass | Reviewed three highlights and three Sunny Hound ads, plus crowd response states. Tested the actual stage entry, decoded music, featured segment, pause, resume and return to the bar. The supplied MP3 matches the source byte for byte. |
| Delivery | Pass | Local HTTP checks covered 15 pages, the browser icon, all shortcuts, the Chapter 2 menu and 22 guide links. Web archive entries were verified individually against their source pages. |

## Reproduce

Run `npm ci`, `npm run build`, `npm test`, `node tools/bar.cjs`, `node tools/holdem.cjs` and `node tools/web-check.cjs` from the project directory. The browser suite uses both instrumented fixed-step simulations and unmodified standalone pages with controlled frame timing. Use `node tools/stage.cjs` to prepare the static folder. The live comparison is `node tools/live-check.cjs https://crotchvseverybody.vercel.app/` against the exact published revision.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Play.html | 35,897,047 | `8774bfe51399e4056f4f8677a23049a0db5b641aa8022296c4e9f692579f5622` |
| Design.html | 37,134,832 | `c2420ddf81f86f9859a8cf32a4e860c7732e12532b08062bfa5e3c534e61cbc5` |
| Kickoff.html | 28,756,829 | `d821e24c3271dc605b701b685da3877d38bbcfef42a84510698fe92c69a76e6d` |
| Crotchcrickets-Web.zip | 92,823,548 | `6bae03e94d6f05e3b8bf01ee7449aa3c48b3aafbec7118c95a5b25c6ac0f55fa` |

## Coverage limits

Physical phones, Safari, Firefox, gamepads, sustained hardware performance, slow connections and high concurrent traffic were outside this pass. Touch input was emulated in Chrome. The large, self-contained game and guide may load slowly on cellular connections. The separate chapter files include embedded media. The mobile and fixed-clock tests cover specific combinations of actions and do not exhaust every NPC interaction.
