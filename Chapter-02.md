# Fourth & Wrong

[Play the chapter](https://crotchvseverybody.vercel.app/Kickoff.html) · [Go to the stage](https://crotchvseverybody.vercel.app/Kickoff.html#band)

## Premise

Tennessee leads Iowa by four. The Corn Palace, a fictional Nashville sports bar, put a $10,000 “aggressive clapping” charge on Crotch’s tab. Five Iowa regulars are laughing at the receipt. The player must eliminate all five and return to the front door. An unseen finish earns an additional 2,500 points. A player who gets caught can still escape with a lower rating.

## Room layout and rhythm

The counter and three main screens face the entry. Two side TVs serve the tables. The west side has a small live stage and a passage between two restrooms. East doors lead to the kitchen or rainy smoking patio. A second kitchen door opens onto the patio, completing a loop. The kitchen freezer has a hinged lid and accepts all five bodies.

| Character | Regular stops | Role in the scene |
| --- | --- | --- |
| Red | West table, restroom, side TV | Leads the heckling and visits the urinals |
| Bo | East table, fryer, bar | Checks on his order |
| Chip | Center aisle, patio | Takes a smoke break |
| Trey | Counter, west TV, trophy wall | Roams between the game and the memorabilia |
| Dutch | Service door, kitchen, back step, high tops | Crosses several of the other routes |
| Duke, Junior, Wade, Kat and June | Tables, bar, side screen | React to the game and may report trouble |
| Maggie | Counter | Sells drinks and calls 911 |
| Five officers | Front entrance | Pursue Crotch and aim when they have line of sight |

Savvy Mode shows short-term routes on the floor and minimap. The sight cones use the same range and facing as the witness checks. Very close encounters can draw attention outside the cone. Furniture affects routing and walls interrupt sight. T starts a chant that distracts most witnesses for 8.5 seconds. The chant has a 21-second cooldown. A bottle, plastic bag, kitchen knife and bat can be found in the chapter. The interaction prompt identifies nearby opportunities. Gunfire immediately gives away the player. A countdown runs for 60 seconds of active play. Pausing freezes it.

## The Palace Players

The corner stage brings together the singer in suspenders, a banjo player, an upright bassist and a manager working a mixing desk. V switches to the show, E returns to gameplay. On touch, choose **Watch the band** from the menu or use the prompt by the stage. The small band mix is directional and muffles through walls. A short original instrumental introduces the supplied 45.87-second song, followed by a short break. The complete set repeats. The performance uses the audio clock, modeled instruments, a two-joint reach solver, beat accents and approximate vocal animation driven by the recording.

## Game coverage and commercials

Five screens share one broadcast. A 7.6-second replay begins 15 seconds into each minute. The sequence rotates through a Tennessee run, an Iowa catch and a Tennessee field goal. The teams cheer and boo at the corresponding moment. Each minute also features one of three original Sunny Hound spots at 41 seconds. The ads combine still photography-style artwork, animated graphics, voiceovers and tape distortion. A fictional shaggy hound is the recurring mascot. The Vols have their own original chant.

## Last call

Maggie sells Sunny Hound for six in-game dollars. Crotch starts with thirty. The fifth beer causes uneven movement, camera roll and a drifting aim point. Kat and June come to the player. Accept their invitation with E for an optional adult comedy sequence that cuts to the women’s room. The scene unlocks a fictional bullet-time effect. F or Focus switches between real time and 0.32× opponent movement and reactions. The player retains normal control and the police clock stays in real time. Space skips a scene. A restart clears all chapter state.

## Production

The five cast sheets in assets are original T-pose references. The Blender project `assets/Kickoff-Cast.blend` includes 20 articulated figures with packed images. `tools/cast.py` generates the project with Blender 4.5 and exports `assets/party.glb`. The browser assigns the texture sheets to the exported UVs. The figures use jointed meshes, procedural poses and projected textures. Hands, instruments and nearby props can overlap. These are game prototypes with synthesized dialogue and approximate facial motion.

The three Runway highlights are embedded with separate audio tracks. `assets/bar/feature.mp3` preserves the supplied file. `tools/house-band.cjs` renders the original instrumental loop with ffmpeg. `tools/voices.ps1` generates the dialogue using Windows voices. Prebuilt assets are included. Only Node dependencies are needed to package the HTML.

Run `node tools/bar.cjs` for the mission, routes, dispatch, drinks, cutscenes, replays and scan. Run `node tools/concert.cjs` to test the unmodified stage shortcut and verify its Web Audio source, pause and resume behavior.
