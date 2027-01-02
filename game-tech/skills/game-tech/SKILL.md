---
name: "game-tech"
description: "Use when choosing, explaining or implementing any game technology (AO, GI, ray tracing, DLSS/FSR, LODs, foliage, post, animation, AI, physics, audio, streaming) for any genre, engine or art style."
---

# Game tech

Choose and build the right technology for THIS game: its genre, art style, camera, engine, hardware and team. Works for any game, from a 2D pixel platformer to a path-traced open world. Old and cheap beats new and expensive whenever a player can't tell.

The catalog below is a decision aid, not a to-do list. Most games should use a small part of it.

## Modes

- **Advise** (they ask what to add, or share screenshots): steps 1 to 4, then stop for their pick.
- **Implement** (they named a technique or approved a plan): quick steps 1 and 2, then 5 and 6.
- **Diagnose** ("why does it look, run or feel wrong?"): step 1, then the symptom table.
- **Explain** ("what is GTAO?"): one plain sentence, when to use it, when not to, its cost, and whether this game needs it.

## 1. Profile the game

Read the project before giving an opinion. Ask only for what it can't tell you, in one message, and state your assumptions if they don't answer.

| Find | Why it matters |
|---|---|
| Engine, exact version, renderer, graphics API | Decides what exists already |
| Genre and core loop | Decides what players notice |
| Art style and 2 or 3 references | Decides what fits |
| Camera and usual distance to objects | Decides where detail is worth paying for |
| Lowest target hardware, resolution, frame rate | Sets the budget |
| Static, changing or player-built world | Decides baked or dynamic lighting |
| Single or multiplayer | Limits simulation and latency |
| Team size and who maintains it | Limits complexity |

Measure frame time in ms on CPU and GPU, draw calls, triangles, texture memory and load time. If you can run it, save 4 to 8 fixed camera shots and reuse them for every comparison. With screenshots only, mark findings as guesses, and check that the shots are real in-game views.

## 2. Write the brief

Keep it short, in the repo as `TECH_AND_ART.md`: look in one sentence, palette, material rule, light rule, lowest hardware, frame budget, and what this game never does. Turn references into traits. Never copy another game's assets, characters, logos, maps or names.

Budget for everything in a frame: 33.3 ms at 30 fps, 16.6 at 60, 8.3 at 120, 11.1 at 90 for VR.

## 3. Match genre and style

### By genre

| Genre | Spend on | Be careful with |
|---|---|---|
| Competitive shooter, fighting | Input latency, steady frame time, clear silhouettes, netcode | Frame generation, motion blur, heavy post, anything hiding enemies |
| Third-person action, RPG | Animation, GI, contact shadows, streaming, hair and cloth | Shader stutter, camera collision |
| Open world | Streaming, HLOD, foliage, sky, crowds and traffic | Draw calls, pop-in, save size |
| Racing | Vehicle physics, reflections, motion blur, track LODs | Reflection cost, TAA ghosting |
| Life sim, builder, sandbox | Dynamic lighting, build tools, agent AI, saves | Baked lighting that breaks when players build |
| Strategy, management | Instancing, crowd LOD, UI, pathfinding at scale | Close-up detail nobody sees |
| Horror | Exposure control, volumetrics, audio, dynamic shadows | Auto exposure that brightens the dark |
| Platformer, 2D, pixel | Game feel, parallax, 2D lights, pixel-perfect camera | Smoothing, sub-pixel jitter, mixed pixel sizes |
| Puzzle, narrative, walking sim | Composition, baked light, audio, grading | Systems that don't serve the story |
| VR | Stable frame rate, MSAA, baked light, foveated rendering | Screen-space effects, motion blur, forced camera moves |
| Mobile, web | Baked light, atlases, compressed textures, few passes | Overdraw, full-screen effects, memory, heat |

### By style

| Style | Usually helps | Usually hurts |
|---|---|---|
| Realistic | Measured PBR, GI, reflections, decals, aerial perspective | Uniform roughness, heavy bloom, oversaturation |
| Stylized PBR | Strong palette, soft GI, gentle AO, rounded edges | Dirt and noise everywhere, crushed blacks |
| Cel, anime, comic | Ramp lighting, controlled outlines, threshold shadows | Default AO, realistic reflections |
| Low poly, flat | Strong key light, vertex color, color fog | High-frequency normals, mixed detail |
| Hand painted | Light painted in albedo, soft ramps | Real-time AO stacked on painted AO |
| Pixel, retro 3D | Point filtering, low internal resolution, limited palette | TAA, AI upscaling, smooth gradients |
| Voxel | Greedy meshing, per-voxel AO, chunk streaming | One mesh per block |
| Dark, noir | Low key light, volumetrics, strong exposure control | Even ambient light |

For a mix, choose one base style and borrow at most two traits.

## Catalog

Cost is relative: $ small, $$ medium, $$$ large.

### Ambient occlusion and contact

| Tech | Use when | Watch for |
|---|---|---|
| Baked AO, cavity maps | Static or hero assets, any hardware. $ | Doubling with screen-space AO |
| SSAO | Cheap depth for low-end. $ | Halos, off-screen gaps |
| HBAO+, GTAO | Good default for modern PC and console. $ to $$ | Too strong by default |
| DFAO, VXAO | Larger-scale occlusion. $$ | Memory, moving objects |
| RTAO | RT hardware is already required. $$ | Needs a denoiser |
| Contact shadows | Small things float. $ | Screen-space only |
| Bent normals | Ambient light leaks into creases. $ | Needs baking or a supporting AO pass |

### Global illumination

| Tech | Use when | Watch for |
|---|---|---|
| Lightmaps | World doesn't change. $ at runtime | Bake time, UVs, memory |
| Probes, irradiance volumes (often stored as spherical harmonics) | Moving objects in baked worlds. $ | Leaks through thin walls |
| SSGI | Cheap bounce on top of something else. $$ | Vanishes off screen |
| Voxel or SDF GI | Dynamic world without RT hardware. $$ | Leaks, coarse detail |
| DDGI | Dynamic diffuse bounce with RT. $$ | Can still leak, slow to react |
| Lumen | Unreal with a dynamic world. $$ to $$$ | Noise, low-end cost |
| Radiance cascades | 2D or research-minded 3D teams. $$ | Young, few ready-made 3D versions |
| RTGI, ReSTIR GI, path tracing | High-end showcase mode. $$$ | Denoising, always needs a fallback |

Keep albedo in a believable range or every bounce goes wrong. An emissive surface lights the room only if the GI method supports it. Otherwise pair it with a light.

### Shadows and reflections

- **Cascaded shadow maps:** default for sun. Tune distance, cascades and bias before replacing them.
- **Virtual shadow maps:** dense Unreal scenes. Moving foliage makes them expensive.
- **Ray-traced shadows:** correct soft edges, with a denoiser.
- **Cached or static shadows:** many lights that don't move.
- **Reflection probes:** the base layer for everyone. **Planar:** one flat mirror or lake. **SSR:** wet floors and water, with probes behind it. **RT reflections:** glass and chrome that players look at.

### Ray tracing

Add effects one at a time, in the order players notice them in this game. Keep a non-RT path unless RT hardware is the minimum. Look at acceleration structure cost for skinned meshes and foliage, not only rays. Budget the denoiser as part of the effect.

### Upscaling, frame generation and neural rendering

These change fast. Check the vendor's current page before recommending a version or a supported GPU. Checked January 2027:

| Tech | What it does | Runs on |
|---|---|---|
| DLSS Super Resolution, DLAA | AI upscaling, or AI anti-aliasing at native resolution | All RTX GPUs |
| DLSS Ray Reconstruction | AI denoiser for ray tracing | All RTX GPUs |
| DLSS Frame Generation | Adds generated frames | RTX 40 and 50 |
| DLSS Multi and Dynamic Frame Generation | Adds several generated frames | RTX 50 |
| DLSS 5 neural rendering | AI changes final lighting and materials | Listed for RTX 50 |
| FSR 4 upscaling | AI upscaling | Recent Radeon, older cards fall back to FSR 3 |
| FSR ML frame generation, Ray Regeneration | AI frames and RT denoising | RX 9000, with an older fallback for frame generation |
| XeSS | AI upscaling and frame generation | Intel Arc, with a fallback path for other GPUs |
| TSR, TAAU | Engine upscaling without AI hardware | Most modern GPUs |
| Neural texture compression, neural shaders, RTX Kit | Smaller textures, richer materials | Check status and hardware first |

Rules:
- Needs correct motion vectors, depth, jitter and exposure. UI is drawn after upscaling. Most ghosting is a motion vector bug.
- Set texture mip bias for the lower internal resolution.
- Offer every vendor through one wrapper, such as Streamline or the engine plugins, plus a plain option.
- Frame generation smooths motion but does not lower input latency. Aim for about 60 real fps first, and pair it with a latency reducer such as Reflex or Anti-Lag.
- Never use upscaling or frame generation to hide a CPU bottleneck or bad frame pacing.
- Neural rendering can change the art. Get the owner's approval on real scenes, faces above all.
- Skip AI upscaling for pixel art and for games already fast at native resolution.

### Anti-aliasing

TAA for dense modern scenes, with sharpening kept low. SMAA or FXAA for cheap and sharp. MSAA for VR and forward renderers. Alpha-to-coverage for foliage with MSAA. Nothing for pixel art.

### Geometry and draw cost

- **LOD chain, dithered transitions:** any 3D game with distance.
- **HLOD, impostors, billboards:** towns, forests, skylines.
- **Instancing, batching, indirect drawing:** many copies of the same thing.
- **Frustum, distance, occlusion culling:** always the first two, the third for interiors and cities.
- **Nanite, meshlets, mesh shaders:** very dense static geometry on modern GPUs. Not a fix for bad materials or too many lights.
- **Quad overdraw:** tiny triangles cost shading. Fix it with LODs.
- **Mipmaps, compression (BC, ASTC, KTX2), texture streaming:** always for 3D.

### Materials

PBR workflow, channel packing, texel density, trim sheets, atlases, decals, detail normals, macro variation, triplanar mapping, parallax occlusion, interior mapping, clear coat, anisotropy, cloth, skin subsurface, hair cards or strands, vertex color blending, runtime virtual texturing. Count shader variants, because they cause stutter.

### Terrain, foliage, water, sky

- **Terrain:** heightmap, splat or material layers, virtual texturing, tessellation or mesh detail near the camera.
- **Grass and trees:** instancing, alpha cutout, translucency, transferred normals, wind by vertex animation or Pivot Painter, bending near the player, ground color matching, density fade. Overdraw is usually the real cost.
- **Water:** depth color, Fresnel, foam, flow maps, FFT waves for oceans, simple ripples for ponds.
- **Sky and weather:** atmospheric scattering, aerial perspective, height fog, froxel volumetrics, layered or volumetric clouds, wetness and puddles.
- **Scatter and PCG:** rules by slope, height and moisture, with hand-placed landmarks on top.

### Camera and post

Order matters: exposure, bloom, tone mapping (ACES, AgX or a custom curve), grading, sharpening, grain. Depth of field for focus and cutscenes. Motion blur per object and always optional. Chromatic aberration, vignette, flares and grain are seasoning, and every one needs an off switch.

### Animation and characters

State machines and blend trees for most games. Root motion for weight, in-place motion for responsiveness. Foot and hand IK, aim offsets, additive layers, motion matching for large mocap sets, blend shapes, ragdoll blending, cloth and hair simulation, vertex animation textures for crowds, lip sync.

### AI and simulation

State machines for simple enemies, behavior trees for readable combat, utility AI for needs and daily life, GOAP or HTN for planning, steering and avoidance for groups, flow fields for huge crowds, NavMesh for movement, smart objects for interactions, simulation LOD for anything far away. Generated dialogue or voices need cost, latency, safety and offline plans first.

### Physics and effects

Fixed timestep, interpolation, continuous collision for fast objects, sleeping, collision layers, arcade or simulation vehicle models, destruction by pre-fracture, GPU particles, flipbooks, soft particles, fluid only when it is gameplay.

### Audio, input and feel

Spatial audio, occlusion, reverb zones, adaptive music, mix ducking, haptics, input buffering, coyote time, hit stop, screen shake with a slider, camera smoothing. For most games these beat another lighting feature for the effort.

### World, data, network, shipping

Streaming cells, async loading, object pooling, floating origin, save versioning, data-driven content, ECS when object counts demand it. Client prediction, server authority, interpolation, rollback for fighting games, interest management. Shader precompilation, crash reporting, automated performance runs, scalability presets, accessibility options.

## Symptom table

| Symptom | Check first | Then |
|---|---|---|
| Objects float | Shadow bias and distance | Contact shadows, AO |
| Flat room | Ambient light too strong | Real light sources, probes, GI |
| Everything looks plastic | Roughness values | Probes, detail normals |
| Ground looks like carpet | Tiling | Macro variation, blending, decals, grass |
| World ends at the sky | Layout at the edge | Backdrop, fog, aerial perspective |
| Ghosting or smearing | Motion vectors | TAA or upscaler settings |
| Shimmer | Mipmaps, foliage alpha | LODs, TAA |
| Pop-in | LOD distances, streaming speed | Dither, HLOD, impostors |
| Hitches | Shader compile, loading, garbage collection | Precompile, async, pooling |
| Low fps, GPU bound | Resolution, overdraw, shadows, one costly pass | Upscaling, quality presets |
| Low fps, CPU bound | Draw calls, scripts, physics, AI | Instancing, job threads, simulation LOD |
| Feels sluggish | Input path and animation delay | Buffering, lower latency settings |
| Feels empty | Layout, sound, activity | Set dressing, ambient life |

## 4. Recommend, then stop

At most 7 items, ranked by what a player would notice for the effort. For each: the term in one plain sentence, what in this game calls for it, how to do it in this engine, effort (S, M, L), frame and memory cost, lowest hardware, fallback, and what it depends on.

Also give a **skip list** with reasons. If gameplay, layout or sound would help more than graphics, say so. Where there are several sound ways to do an item, show the trade-offs and let them choose. Wait for their pick.

## 5. Build

- Read the docs for the project's exact engine and SDK version first. Your memory of APIs and supported GPUs may be out of date.
- Use what the engine ships with before a plugin. Ask before installing, buying, downloading or accepting a license.
- One technique at a time, on its own branch or commit, behind a setting with an off switch.
- Detect support at runtime and fall back cleanly.
- Fix foundations before effects: color space and scale, exposure, key light, ambient light, materials, reflections, AO, world dressing, anti-aliasing and upscaling, post.
- Don't stack techniques that do the same job, such as baked, texture and screen-space AO at full strength.
- Never fix lighting with post effects, or performance with frame generation.

Where to look, by engine:

- **Unreal:** Lumen, Nanite, Virtual Shadow Maps, TSR, World Partition, HLOD, PCG, Chaos, Niagara, Mass, StateTree, MetaSounds
- **Unity:** URP or HDRP features, Adaptive Probe Volumes, Shader Graph, VFX Graph, GPU Resident Drawer, DOTS, Addressables, Cinemachine
- **Godot:** SSAO, SSIL, SDFGI, VoxelGI, LightmapGI, MultiMesh, visibility ranges. Several need the Forward+ renderer
- **Web (three.js, Babylon.js, PlayCanvas):** baked light, environment maps, instancing, KTX2, WebGPU where supported. DLSS is not available in browsers
- **GameMaker, Love2D, Pygame, custom 2D:** shaders, atlases, normal-mapped sprites, render targets
- **Custom engine:** map the render passes first, then place the technique at the right one

## 6. Prove it

After each item show before/after from the same camera spots, in motion as well as still, plus frame time and memory before and after on the lowest target hardware. If it wasn't measured there, say so. Name the artifacts you looked for. Give a verdict of keep, tune or revert, and recommend reverting what doesn't earn its cost.

Update `TECH_AND_ART.md` with what was added, its settings and cost, its fallback, and what was rejected and why.

Done means it runs in the real game, fits the brief and the budget, falls back safely, and the owner has seen the comparison. If you couldn't run the game, call the work untested.