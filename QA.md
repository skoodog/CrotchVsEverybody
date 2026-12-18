# Chapter 01 release checks

**December 17, 2026** • Windows • Chrome 159 • WebGL 2

[Production](https://crotchvseverybody.vercel.app/) · [Lucky 7](https://crotchvseverybody.vercel.app/Pawn.html) · [Design guide](https://crotchvseverybody.vercel.app/Design.html)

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
| Nightmare | Pass | Transformation, reaction to raised blades and chainsaw, circling, scent break, temporary headshot down, regeneration, dodge, rooftop fall, bus ending and defeat. |
| Audio and previews | Pass | Dialogue, taunts, impacts, crying, defeat lines, Viral sounds, spatial audio, TV tape loop, VHS effects and eleven preview scenes. |
| Interactive guide | Pass | Seven route buttons, 51 photos, 21 comparisons, audio clips and linked viewers. |
| Delivery | Pass | Offline test with network disabled and zero browser errors. Local HTTP check covered 14 files, all shortcut destinations and 18 guide links. Public Chrome session loaded the game, began play, scanned, paused and opened the guide. All 14 web responses matched the tested local files by SHA-256. |

## Reproduce

Run `npm ci`, `npm run build`, `npm test` and `node tools/web-check.cjs` from the project directory. The browser suite uses both instrumented fixed-step simulations and unmodified standalone pages with controlled frame timing. Use `node tools/stage.cjs` to prepare the static folder. The live comparison is `node tools/live-check.cjs https://crotchvseverybody.vercel.app/` against the exact published revision.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Play.html | 34,714,453 | `f0eefb0e7f095d4b9ccc1aad55dba8babe172e3f425e022bca3eed8776c5ef1e` |
| Design.html | 37,134,721 | `2b286575bc7c94149e7bb4dec85d7d906df38052db46d87181babd8fd5d3b305` |
| Crotchcrickets-Web.zip | 51,225,291 | `eb4227ffaaeff13e75b78a4419bc296e01bd1eda855125bb7bb535e717cebd47` |

## Coverage limits

Physical phones, Safari, Firefox, gamepads, sustained hardware performance, slow connections and high concurrent traffic were outside this pass. Touch input was emulated in Chrome. The large, self-contained game and guide may load slowly on cellular connections. The game has one playable plaza. The red sedan ends a normal run.
