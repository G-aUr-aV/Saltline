# Saltline art and sound

## Production notes

Saltline uses original fictional characters. The portraits, backgrounds and material sheets below were generated with the built-in ImageGen tool, then converted to WebP for the game. The exact prompts are preserved below. The cast sheet provides the character reference for the endings and hatch scene. The scenery combines modeled geometry, projected skies and textured decks. The renderer uses a shared camera and simulation to keep the same action readable across graphics settings.

The radio script is in [src/dialogue.json](src/dialogue.json). All 117 English radio clips were synthesized locally using [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M) through [the quantized ONNX conversion](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). The game includes only the rendered MP3 clips. No voice model, key or service is required to play.

| Character | Profile | Script index |
| --- | --- | --- |
| Mina Rao | `bf_emma` | 0 |
| Noor Rao | `af_heart` | 1 |
| Captain Ward | `bm_george` | 2 |
| Cal Briggs | `am_michael` | 3 |

The Web Audio score reacts to pressure in the mission. Wind, rotor noise, knock sounds, gunfire, footsteps, impact feedback and instrument layers are synthesized by [src/audio.js](src/audio.js). The radio chain filters each voice and mixes it with the game.

Fonts came from Fontsource packages for Anton, Barlow Condensed, Barlow and IBM Plex Mono. Their SIL Open Font License texts, the MIT license for Three.js and the Apache 2.0 license for Binaryen are in [licenses](licenses). The build embeds these texts in the standalone HTML file.

## Optional dialogue production

For an edited voice line, put the files `model_quantized.onnx`, `tokenizer.json`, `bf_emma.bin`, `af_heart.bin`, `bm_george.bin` and `am_michael.bin` in a local directory. Install eSpeak NG and Python packages NumPy, ONNX Runtime, phonemizer-fork and lameenc. Run `python3 tools/voice.py <directory> <line-key>` from the project, then rebuild. Omitting the key regenerates all the clips. The archive already includes the finished audio. Keep the weights and dependencies out of the static game.

## Blender models

The high-detail renderer loads four original binary glTF 2.0 exports. The export scripts are the editable sources. They construct the meshes, materials, attachments, armatures and keyframes in Blender. No proprietary models or licensed characters are imported. Blender 5.0.1 with the bundled glTF exporter and Python NumPy was used for the local builds.

| Export | What the game uses |
| --- | --- |
| `guard.glb` | A 16-joint sentry with idle, running, strafing, firing, crouching and falling animations. Each visible guard has an independent skeleton and animation mixer. |
| `kestrel.glb` | Shared receiver, gloves and sleeves, moving bolt and magazines, four front assemblies, optics, grip and suppressor. The armory and first-person view select the same parts. |
| `rescue.glb` | Rescue Seven with independent main and tail rotors, the enclosed lifeboat and the interceptor launches. Their transforms follow the game simulation. |
| `ward.glb` | The captain in a recovery harness with a 16-joint waving performance. |

For new exports, run in a working copy of the source tree. These commands replace the corresponding files in `assets/`.

```sh
for model in guard kestrel rescue ward
do
  blender -b --factory-startup --python-exit-code 1 -P "tools/${model}_asset.py"
done
npm run package
```

The guard and Ward share rigging code. Both use the original `rigging.webp` material sheet. The GLBs embed all image data. The build compresses them into the standalone page and only the accelerated renderer decodes them. The game still has articulated procedural meshes for the CPU renderer. The software and GPU paths use the same collision data, objectives, camera and input.

## Gameplay preview

`Saltline - Gameplay.mp4` is a 1280 × 720, 30 fps trailer with stereo sound. Eleven shots combine menus, live game systems and staged mission checkpoints. The capture tool uses a temporary copy of the game, a fixed clock and its Web Audio mixer. It can render a complex scene more slowly than real time. Use the performance tests to measure actual frame delivery.

To make a new cut, build the page, have Chrome available and install Python packages PyAV 19 and NumPy. Use an empty working folder for frames and stereo audio.

```sh
node tools/capture.cjs ./rushes
python3 tools/preview.py ./rushes "release/Saltline - Gameplay.mp4"
```

The capture defaults to WebGL 2. Use `--software` for a software-rendered cut. `--emulated` uses SwiftShader in a temporary Chrome profile. For the provided cut the menu and closing title used software and the gameplay shots used WebGL 2. Set `CHROME` to select the browser executable. Rebuilds of the playable game do not run these offline video tools.

## Design and references

The launch screen follows the rescue portrait in [the original comparisons](design/directions.png). The mission browser follows the second option in [the operations comparison](design/operations.jpg). The vertical mission index keeps revisits one selection away and leaves room for the challenge, time and campaign-save notice.

The renderer follows the [Three.js WebGPU renderer guide](https://threejs.org/manual/pages/webgpurenderer) and [GLTFLoader documentation](https://threejs.org/docs/pages/GLTFLoader.html). The [Chrome graphics troubleshooting guide](https://developer.chrome.com/docs/web-platform/webgpu/troubleshooting-tips) informed adapter checks. The [GDC session on single-player level design](https://www.gdcvault.com/play/1025105/Designing-Unforgettable-Titanfall-Single-Player) was a reference for varying the objective between missions.

## Visual source prompts

### `assets/keyart.webp`

```text
Create a spectacular original AAA tactical military campaign game key art for the FULL BLEED background of a title screen, landscape 16:9. NO TEXT, no logos no graphic design or border. Like a still from an exceptional gritty war film, extremely detailed photorealism, a restrained analog film grade, deep storm petrol blue shadows contrasting with glowing burnt orange and pale cream daylight. Right half is dominated by a striking tight mid-torso portrait in three quarter profile of a battle-worn female coastal rescue commando of South Asian descent about 32 looking intently to the LEFT, very close, in rain, wearing a wet dark ballistic helmet with raised quad night vision lenses and little weathered white angle stripe, radio headset boom mic, wet loose black hair strands, fierce tired beautiful brown eyes visible, dark grey fabric balaclava over nose and mouth. Bright tangerine orange large rescue drysuit collar and shoulder under graphite black tactical armor plates, carabiners, shoulder patch with three diagonal white bars. Wet textures and fine tactile detail, bright orange rim lighting behind her, dramatic directional face lighting. Helmet close to top edge, eyes near x=73% and y=39%, shoulder runs out of bottom right. Background is a towering ocean storm, a hazy orange flare sunset opening in storm clouds backlighting a single silhouetted search and rescue military helicopter mid distance near upper center with search beam and a distant burning offshore oil platform mid distance near center, rough seas and fine sea spray in the air. Leave entire LEFT 40% a moody dark inky deep blue storm cloud texture and misty black ocean with low detail so I can put a title there later. Keep beautiful atmosphere and rich variation in shadows, orange sparks. Strong composition. No lettering of any kind. Not illustration. Original fictional person.
```

### `assets/cast.webp`

```text
A square contact sheet grid of exactly FOUR SQUARE still frames, in two rows of two, same sizes. No margins, borders, lettering or titles. Four different highly cinematic photoreal close up portraits from an original AAA contemporary military rescue drama during a storm at sea. Muted teal shadows, warm orange emergency practical lights, exquisite film grain, rain, grit. Each face centered in its quadrant, fills most of frame from hair to shoulders. Top left: Mina, a 32 year old South Asian woman coastal commando, dark wet tactical helmet with folded up quad night vision and cabled headset boom microphone, black fabric mask over her mouth and nose, piercing brown eyes, wet dark stray hair, orange rescue drysuit and graphite ballistic vest, thinking. Top right: Noor, her younger sister, a different South Asian adult woman in her late twenties with her hair in a wet loose messy bun on top, thin silver round glasses, orange industrial life vest, holding a black walkie talkie, a little cut with a bandage on her eyebrow, a brave smile with a hint of fear, flooded engine room interior. Bottom left: Captain Ward, 55-year-old male British commodore, steel grey short parted hair, clean shaven with steely blue eyes and weathered skin, navy peacoat with epaulets, lit on one side by a console, looks severe on bridge of ship. Bottom right: Briggs, Black American helicopter pilot in his 40s, short beard, pale grey flight helmet with visor raised and headset mic, worried kind expressive face against a blurred chopper cockpit. Each distinct, sharp eye contact, no visible lettering. Gritty anamorphic lighting, handheld cinema stills, not illustration, no famous people.
```

### `assets/horizon.webp`

```text
Ultra wide horizontal panorama digital matte painting as a video game skybox, 3:1 aspect ratio. Photographic AAA military action film realism. Camera looking level across an open ocean in a gale at a distant huge offshore industrial oil platform fire at dawn. Exact horizon line 68 percent down from top. Top 65% is dramatic stormfront: blue grey slate sky with great roiling clouds, the sun breaks through in a magnificent blaze of pale warm light from a gap in the sky slightly left of center, tangerine-lit clouds round the gap, dark teal clouds at both edges. At center distant smoking offshore oil production platform with tall metal derricks, radio masts, dozens of glowing tiny pin lights on girders, beautiful orange fire, thick huge dark smoke billowing into stormclouds, tiny distant silhouettes of a few cargo ships and search helicopters and hazy distant port cranes off to sides. Bottom third is a choppy deep blue grey ocean with whitecaps and gleaming orange reflections. Strong values and cinematic color design. No foreground objects, no deck, no lettering, no vignette. Everything at least 300m distant. Left and right edges have only dark blue rain clouds and sea with no structures.
```

### `assets/materials.webp`

```text
Generate one square texture atlas of 9 equal sized square texture samples in a perfect 3x3 grid no margin, no padding or gutters, each sample fills one ninth of the square image exactly. PBR realistic detailed AAA shooter set on a very weathered offshore oil rig, dark gritty action film. Every tile flat orthographic front-facing, no perspective, with ambient occlusion and tactile detail, even overcast daylight, no obvious shadows. All weathered worn edges with rusty bare metal showing, visible individual rivets, industrial material design. FIRST ROW from left to right: 1) rust orange cargo shipping container side panel with vertical ribs; 2) faded dark teal blue shipping container ribbed side with some small white industrial stenciling; 3) pair of heavy duty burnt orange cargo shipping container doors with locking bars, hinges and a few white serial numbers. MIDDLE ROW left to right: 4) bolted dirty off-white ship's steel walls with a thick horizontal faded orange stripe near bottom and vertical seams, 5) industrial heavy dark charcoal grey sealed bulkhead door with small red warning signs, black and yellow hazard striping edging, 6) dark steel military equipment crate front with heavy corner reinforcement and latches, white stenciled small markings. BOTTOM ROW left to right: 7) wet dull cool midgrey metal deck floor plates with fine diamond tread and bolt lines, slight puddles; 8) neutral grey worn poured concrete with stains, cracks, crevices; 9) square of massive machinery bristling with pipes, industrial vents and thick electric cables, dark intricate mechanical details. No borders or titles, no sample labels, no angle. All 9 tiles edge to edge.
```

### `assets/alloy.webp`

```text
One square flat texture atlas with four square PBR material samples filling four equal quadrants touching each other, no margins. Orthographic albedo textures for a AAA military first person game. Cool daylight, micro details, medium values, ambient occlusion, rich texture. Top left square is a scratched dark graphite gunmetal plate with edge wear in silver, tiny recessed countersunk screws and subtle industrial seams concentrated in corners, metal scratches and oily scattering in center, medium grey metal with dark sides, suitable for game gun texture, NO text. Top right square is a charcoal black and grey digital urban camouflage Cordura military uniform fabric with subtle textile folds and weave, tonal close shades, no straps, fills entire square. Bottom left is an olive drab tactical gear ammunition crate lid with embossed reinforcement ribs, worn and scratched painted steel. Bottom right square is worn warm gray and rusty scratched bare dull mid-tone steel, small patches where paint has flaked away, even, no lettering, fills entire square. Strict 2 by 2 square grid no labels no border. No weapons or objects in perspective, no words or lettering anywhere.
```

### `assets/outro.webp`

Character reference from `assets/cast.webp`.

```text
Portrait orientation contact sheet. Make exactly THREE wide horizontal still photographs stacked vertically full bleed in ONE tall 3:5 poster image (three equal height horizontal panorama strips each about 16:9, no borders, no lettering). Cinematic photorealistic dramatic final shots of a modern coastal military rescue film. Cool inky teal blue ocean, tangerine emergency lights and dawn. Finely detailed photographic textures and film grain, not illustrations. Preserve character identity and use top two female characters ONLY from face reference; ignore reference grid composition. First frame TOP THIRD: a very wide aerial shot at sunrise of a tiny bright orange covered lifeboat alongside an ocean rescue tug among grey heaving seas, figures in bright orange life jackets on deck, warm reflection of sunlight, smoke shrouded oil derrick in far distance. Second frame MIDDLE THIRD: opposite mood ominous wide view from sea level of immense steep churning storm waves on dark open sea far from shore with dramatic blue light low clouds, a distant search helicopter scanning the lonely waves with searchlight. No boat to be seen. Third frame BOTTOM THIRD: An intimate cinematic close up of the two South Asian adult sisters reunited on the deck of a rescue ship, one with wet strands of hair, black tactical helmet and orange rescue suit (top left reference), hugging the other woman with round wire glasses, a bandage above her eye, wet hair and life vest (top right reference), eyes closed relief, warm sun rims them against the sea at sunrise. Each is a horizontal landscape frame taking up one third of height. No borders, no text.
```

### `assets/sea.webp`

```text
Square seamless tiling PBR albedo texture for a realistic ocean in an AAA military rescue game. Orthographic top-down drone photograph looking exactly vertically down at deep blue and cyan teal stormy north Atlantic sea surface from 45 m. A turbulent many-textured dark blue grey petrol ocean with scattered distinct streaks of white foam and breaking wavelets in diagonal formations, cold steel daylight highlights on the crests, directional waves. No recognizable wake. No boat no beach no land no horizon no objects no sun or reflections of sky or cloud or structures, no central feature. Consistent scale and even brightness over the entire image, realistic microdetails, medium exposure. Tileable, similar on every edge.
```

### `assets/squall.webp`

```text
Very wide 3:1 cinematic photorealistic matte painting for a tactical rescue game level sky panorama. Camera looking level across a wild North Atlantic stormy sea, sky at the climax of a thunderstorm. Dramatic panoramic horizon with distant silhouettes of a huge row of industrial port cranes, wind turbines lit with little red aviation lights and rescue vessels with many little warm window lights and white searchlights casting luminous beams through heavy airborne mist, all very distant. Storm front overhead with immense roiling dark indigo blue green clouds, pale silver moonlit squall light coming through clouds, streaks of tangerine flares with smoke falling near the center, strong lightning bolt hitting sea in middle right, brilliant pale backlight. Gritty realistic military rescue film color design. No foreground elements, all objects at a very far distance. Horizon crosses exactly 73 percent of the image from top. The lowest quarter of image entirely rough choppy ocean with whitecaps and subtle reflections, top 70 percent clouds. Both far edges are only dark sky and ocean. No borders, no type, no HUD. Sharp striking contrast and beautiful light.
```

### `assets/hatch.webp`

Character reference from `assets/cast.webp`.

```text
One square cinematic photograph, an original still from Saltline. Use the attached original cast sheet for exact character continuity. Depict ONLY the South Asian woman with glasses in its TOP RIGHT quadrant, who plays Noor Rao, an exhausted adult pump engineer in her early thirties. Use her identical face, fine round silver wire glasses wet with droplets, small tape bandage over her left eyebrow, dark curly hair pulled loosely up with wet flyaways, an orange industrial life jacket with reflective straps over a dark charcoal engineering suit. No radio in her hand. This is the emotional moment her sister answers a childhood knock code from the dry side of a watertight door. Noor is on the far side behind a sheet of wet clear glass. Pressed up close, she looks straight at the viewer with teary eyes and a fragile half-smile of disbelief and hope. Her open palm with naturally spaced fingers is planted flat against the glass at the right of her cheek (on the viewer's right), entirely within the central 80% of the image. Face in center of image just slightly to LEFT, eyes around y=42%, top of head near y=14%, chin near y=67%. One other survivor, a bearded man in an orange vest, and a few other crew very softly out of focus in the background in a dim flooded industrial corridor, no military in this shot. Deep teal darkness, a few practical emergency amber lights and soft warm side light. Subtle condensation on the glass concentrated near outer edges, distinct surface raindrops, delicate sharp details of her face and hand through the glass, powerful natural emotion, breathtaking anamorphic film still rendered as a PHOTOGRAPH. This square photo will be used as the view through a circular porthole in a game. Fill the entire square, no borders, do not include any window frame, circle, vignette or porthole rim, no lettering, no graphics. Only a single image.
```

### `assets/rigging.webp`

```text
Make an original 1:1 square video game material texture sheet in four equally sized SQUARE quadrants, exactly 2 columns by 2 rows, no border, no divider, no padding, four separate artwork textures each fills its square exactly to its edges. These are texture maps for an original tactical rescue shooter called Saltline, not photos of entire people. All tiles orthographic front view facing dead straight towards camera, uniform soft light from above, restrained cool gunmetal blue slate tones, incredible real rugged metal and fabric detail, visible forms and raised highlights even when thumbnail. Used wet seaborne tactical gear. Physical edges on every item cropped off on four sides, no outside background at all. No faces or eyes visible, no text, digits, watermarks or logos.
TOP LEFT TILE, 0-50% x 0-50%: flat front of a rugged charcoal ballistic tactical vest chest, full bleed close up from immediately below the collarbone to just above waist, three individual vertical magazine pouches with bungee tabs occupy bottom half, narrow strips of gray horizontal webbing above them, buckles at top corners, a single torn orange ID tape on right chest. Black fabric rectangular plate carrier edges clipped off.
TOP RIGHT TILE, 50-100% x 0-50%: seamless neutral swatch of dark cool slate grey camouflage nylon military combat trousers cloth with soft natural folds going diagonally across the textile, small subtle shapes of darker grey, wet highlights over ripples, triple stitch seam near left edge. No hardware or symbols.
BOTTOM LEFT TILE, 0-50% x 50-100%: perfectly centered symmetric full-bleed closeup of a very imposing fictional SWAT tactical helmet FRONT. Opaque black ballistic curved one-piece goggle with narrow thin glowing ember orange reflection along eye line, no skin or eyes visible, black kevlar-covered helmet above goggles with an empty mount and black comms headset, lower half of the tile a very detailed angular armored black lower-face mask covering nose and chin with perforated black mesh vents, behind on all four corners helmet fabric is charcoal-black. No skulls. The whole mask fills the square with goggles along the horizontal line 40 percent down within this lower tile.
BOTTOM RIGHT TILE, 50-100% x 50-100%: straight-on view extreme close-up of a rugged padded tactical glove material, armour panel, four raised rounded dark anthracite rubber knuckle ridges along the very top of this tile, fabric webbing and double stitching and wet black hexagon ripstop carbon fabric padding below. Thin diagonal light grey stripe on one corner. No fingers, no actual hand.
Insist on four quadrants with a square proportion each, completely touching, aligned exactly at midpoint. Crisp physically based diffuse texture asset, no cast shadows, no empty space. Make materials noticeably contrasted and tactile.
```

### `assets/latitudes.webp`

```text
A high resolution photographic SKYBOX TEXTURE ATLAS for original cinematic military rescue videogame SALTLINE. Wide 3:2 image with EXACTLY TWO different 3-to-1 PANORAMAS stacked vertically edge-to-edge of EQUAL height (two full width landscape photographs, one from y=0 to y=50%, second from y=50% to y=100%, NO margin, NO border or dividing line, a hard cut). Production-ready photorealistic HDR, coastal Scotland North Atlantic, extremely detailed natural film grain, restrained thriller grading. Both are distant environments to be wrapped around live 3D maps. Each photograph uses its top THREE QUARTERS for majestic dramatic skies and the BOTTOM QUARTER for dark choppy ocean water. Unobstructed open foreground in both; straight, level ocean horizon lines across the whole image at y=37.5% and y=87.5% respectively.
UPPER PANORAMA: blue hour in the cold of night with enormous dark indigo rainstorm clouds, faint hazy moonlight breaking through above center-left, distant chain of industrial port islands in silhouette with HUGE container unloading gantries and a row of oil storage tanks, dramatic sodium orange work lights glittering across the far waterfront and reflecting on the open rough sea. A stop of white search lights cutting fog near the central skyline, ink blue to charcoal haze, quiet tension.
LOWER PANORAMA: daylight break in the storm. Crisp desaturated glacial fjord surrounded by a row of glorious rocky steep sea cliffs speckled in fresh snow. Layered slate craggy peaks, a broad gap at middle-left between volcanic mountains where pale golden sunlight pours through, huge dramatic silver snowstorm cloud, bright mist and spindrift glowing, cold blue-grey sea. Small lighthouse and scientific radar installation on a crag to the right at 68%. Realism like a well exposed 35mm arctic action film.
No text, no lettering, no UI, no watermark, no frame, no collage borders, no humans, no weapons or nearby structures. No foreground above water. Wide atmospheric realism. Crisp sharp photography with tiny scale details and high depth. EXACTLY TWO landscape strips of equal height.
```

### `assets/hearing.webp`

Reference sheet from `assets/cast.webp`.

```text
Create an original cinematic epilogue photograph for SALTLINE, a fictional coastal rescue thriller. It must be a single very wide 16:9 film still, borderless. The provided square is only a CHARACTER REFERENCE sheet of the four original fictional cast. Make a completely new image, not a grid. Use the faces of the adult Indian sisters from the top row, Mina on the top left and Noor with round glasses on the top right. Several weeks after their ordeal, they are safe, in dry civilian clothing, with visible hair, no helmets, no masks, no uniforms. Both adult sisters are seated side by side in the front row of an understated coastal maritime inquiry chamber. View them diagonally from a low camera level with the wooden bench from the aisle. Frame a luminous, intimate, close medium shot, a rare little smile of relief as they exchange a look, trying not to laugh. One small whole fresh ORANGE with a stub of green stem is sitting on the top of the dark wooden rail in front of them at lower right, an unmistakable spot of color. Mina, hair tied back, wears a dark navy wool peacoat; Noor with the round wire-rimmed glasses has untidy tied curly hair, a faint healed mark above her eyebrow and a burnt orange sweater under a beige work jacket. Likenesses and skin tones true to reference. Strong art direction. Compose the TWO SISTERS ON THE RIGHT HALF of the landscape frame, faces in the upper middle-right, around x=64% and x=82%, y=36%. Keep leftmost 45 percent in dark moody teal defocused shadow and negative space, an out-of-focus back of a wooden chair, receding wall, for later game UI. In the background, a couple of anonymous blurred journalists and a hazy harbor through tall, rain-streaked windows. Late-afternoon ochre sunlight picks up flyaway hair, orange, eyes and fine skin texture in the cool blue shadows, tactile, honest, understated, cinematic anamorphic photography, 35mm film grain, beautiful highlight rolloff, realistic human proportions, richly textured, absolutely photographic. No pose for the camera. No printed words or UI, no lettering or watermark. Do not include the reference sheet in the output.
```
