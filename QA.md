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
| Sidestep | Pass | The white ring and input share the same clock. A stepped keyboard run cleared the rooftop with A. A separate Chrome touchscreen run tapped D and reached the bus. Early, late and absent inputs each took a hit. Correct inputs preserved full health with the camera facing forward, sideways and backward. |
| Nightmare | Pass | Transformation, reaction to raised blades and chainsaw, circling, scent break, temporary headshot down, regeneration, dodge, rooftop fall, bus ending and defeat. |
| Audio and previews | Pass | Dialogue, taunts, impacts, crying, defeat lines, Viral sounds, spatial audio, TV tape loop, VHS effects and eleven preview scenes. |
| Interactive guide | Pass | Seven route buttons, 51 photos, 21 comparisons, audio clips and linked viewers. |
| Delivery | Pass | Offline test with network disabled and zero browser errors. Local HTTP check covered 14 files, all shortcut destinations and 18 guide links. Public Chrome session loaded the game, began play, scanned, paused and opened the guide. All 14 web responses matched the tested local files by SHA-256. |

## Reproduce

Run `npm ci`, `npm run build`, `npm test` and `node tools/web-check.cjs` from the project directory. The browser suite uses both instrumented fixed-step simulations and unmodified standalone pages with controlled frame timing. Use `node tools/stage.cjs` to prepare the static folder. The live comparison is `node tools/live-check.cjs https://crotchvseverybody.vercel.app/` against the exact published revision.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Play.html | 34,719,579 | `a3bc674314232513f8e1f7a8335df80fb98b27889a5ad660cf4bae63f0112161` |
| Design.html | 37,133,668 | `8c0a746ad921388806ce73e27986239bfc83a810d72eefeae5c30c413fe0a84f` |
| Crotchcrickets-Web.zip | 51,226,224 | `fad205f0114910078267ed7be77c71e932270ff11100f71aa794fc2b285109c5` |

## Coverage limits

Physical phones, Safari, Firefox, gamepads, sustained hardware performance, slow connections and high concurrent traffic were outside this pass. Touch input was emulated in Chrome. The large, self-contained game and guide may load slowly on cellular connections. The game has one playable plaza. The red sedan ends a normal run.
