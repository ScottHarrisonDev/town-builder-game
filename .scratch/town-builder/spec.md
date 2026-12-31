# Spec: Town Builder, first playable version

Status: published as https://github.com/ScottHarrisonDev/town-builder-game/issues/1 (the issue is the source of truth)

Terms in capitals (Town, Hex, Item, Next Item and so on) are defined in `CONTEXT.md`.

## Problem Statement

I want a cosy way to spend a few minutes building something pretty in the browser. Most town builders bring budgets, goals, timers and failure. I want to place charming medieval pieces one at a time and watch a village grow, with nothing to win or lose.

## Solution

A 3D browser game that opens on a flat green plane holding only a Castle. A box in the top left shows the Next Item. The player chooses a Hex that is Connected to the Town, picks a Rotation and places the Item. Another is then drawn at random. The Town grows outward for as long as the player likes, is saved automatically, and can be admired from any side.

## User Stories

### Starting and returning

1. As a player, I want to start with only the Castle on open grass, so that the Town is mine from the first placement.
2. As a player, I want to begin placing Items straight away with no menu or sign-in, so that nothing delays the relaxing part.
3. As a player, I want my Town saved automatically, so that I never have to think about saving.
4. As a returning player, I want my Town, Next Item and available Undo restored after a refresh, so that I carry on exactly where I stopped.
5. As a player, I want to start a New town, so that I can begin afresh.
6. As a player, I want to confirm before a New town replaces my current one, so that I don't lose it by accident.
7. As a player whose save cannot be read, I want the game to open on a fresh Town, so that it is never stuck.

### The Next Item

8. As a player, I want to see the Next Item in a square box at the top left, so that I know what I am placing.
9. As a player, I want the box to show a live 3D view of the Item in my current Rotation, so that I can judge how it will sit.
10. As a player, I want to see the Item's name, so that I know what it is.
11. As a player, I want each Next Item drawn at random, so that every Town turns out differently.
12. As a player, I want a balanced mix of Buildings, Roads and Nature, so that the result looks like a village.
13. As a player, I want homes, simple Roads and trees to be common, so that striking Items stay special.
14. As a player, I want to avoid the same Item twice in a row, except simple Roads, so that Draws feel varied but Roads can still be extended.
15. As a player, I want Buildings to be able to recur over time, so that a large Town never runs out of Items.
16. As a player, I want the Castle never to be drawn, so that it stays the unique heart of the Town.

### Placing

17. As a player, I want a Ghost of the Next Item to snap to the Hex under my cursor, so that I can see the result before committing.
18. As a player, I want the Ghost tinted when a Hex is not allowed, so that I understand why a click would do nothing.
19. As a player, I want faint outlines on nearby valid Hexes while aiming, so that I can see where I may build without a permanent grid.
20. As a player, I want to place the Item with a left click, so that building is effortless.
21. As a player, I want to place any Item on any empty Hex Connected to the Town, so that I have freedom without gaps in the Town.
22. As a player, I want every placed Item to count for connection, whatever its Kind, so that I can build off a Road or a wood as readily as a home.
23. As a player, I want any Item to be allowed beside any other, so that I never face matching rules.
24. As a player, I want Roads that don't line up to be allowed, so that no Draw is unplaceable.
25. As a player, I want a click on an occupied or unconnected Hex to change nothing, so that mistakes are harmless.
26. As a player, I want dragging the camera never to place an Item, so that I can look around safely.

### Rotating

27. As a player, I want `R` to turn the Next Item 60° one way and `Shift+R` the other, so that I can face it as I like.
28. As a player, I want my Rotation to carry over to the following Item, so that I can lay a run without re-rotating.
29. As a player, I want the Ghost and the box to turn together, so that they never disagree.

### Undoing

30. As a player, I want to Undo my last placement with a button or `Ctrl/Cmd+Z`, so that I can fix a misclick.
31. As a player, I want the undone Item to become the Next Item again, so that I can place it better.
32. As a player, I want the displaced Next Item to return after I re-place the undone one, so that the order of Draws is preserved.
33. As a player, I want the Undo button to look unavailable when there is nothing to undo, so that I know where I stand.
34. As a player, I want the Castle to be impossible to undo, so that the Town always has its starting point.

### Looking around

35. As a player, I want to orbit with right-drag, so that I can admire the Town from all sides.
36. As a player, I want to pan with middle-drag or WASD, so that I can reach the edges of a growing Town.
37. As a player, I want to zoom with the wheel, so that I can see detail or the whole Town.
38. As a player, I want tilt and zoom limited, so that I never end up underground or lost.
39. As a player, I want the grass to fade into haze with no visible edge, so that the world feels open.

### Atmosphere

40. As a player, I want warm late-afternoon light and soft shadows, so that the Town feels cosy.
41. As a player, I want clouds drifting past, so that the scene feels alive.
42. As a player, I want a placed Item to land with a soft bounce and a puff of dust, so that placing is satisfying.
43. As a player, I want Rotation to ease round, so that it feels smooth.
44. As a player, I want windmill fans and lumbermill saws to turn slowly, so that the Town seems lived in.
45. As a player, I want a soft thunk on placing and a light tick on rotating, so that actions feel tactile.
46. As a player, I want a mute button, so that I can play in silence.
47. As a player, I want Road Items to blend into the surrounding grass, so that no patches show.
48. As a player, I want play to stay smooth as the Town grows, so that a long session remains relaxing.
49. As a player, I want small, uncluttered controls, so that the Town has the screen.

## Implementation Decisions

### Stack

- Vite, TypeScript and plain three.js. React was considered and rejected because the interface is only one box and a few buttons.
- The game runs entirely in the browser with no server or accounts.

### Modules

- **Game module.** Holds all rules and state and has no dependency on three.js, the page or browser storage. It owns the Town, Next Item, Rotation, Draws and Undo.
  - Its interface is small: create a new game or restore one from a snapshot; place at a Hex; rotate either way; Undo; ask whether a Hex is valid; read current state; and produce a snapshot.
  - Randomness is passed in, so Draws are repeatable in tests.
  - Invalid actions leave state unchanged and report that they were refused.
- **Item catalogue.** Data only: each Item's name, Kind, model and Draw weight, plus whether it is a simple Road. Adding or reweighting an Item is a data change.
- **View.** Draws the Town, Ghost, grass, light, clouds and effects from the game's state. It contains no rules.
- **Input and controls.** Turns pointer and keyboard events into game actions and separates clicks from drags.
- **Interface overlay.** The Next Item box, Undo, mute and New town.
- **Storage.** Writes the snapshot to browser storage after each change and reads it on load.

### Rules

- Hexes use axial coordinates with the Castle at the origin. The grid orientation and spacing follow the kit's hex: 2.0 units across the flats and about 2.31 across the points, with points along the Z axis.
- A Hex is valid when it is empty and shares an edge with any occupied Hex.
- Rotation is an integer from 0 to 5. It persists between placements.
- Undo holds one placement. Undoing removes that Item, makes it the Next Item and holds the displaced Next Item. The next placement brings the held Item back instead of making a Draw. A second Undo is unavailable until something is placed.
- A New town clears the Town, Undo and any held Item, and makes a fresh Draw.

### Draws

- A Draw picks a Kind first: 45% Building, 30% Road, 25% Nature. It then picks an Item within that Kind by weight.
- Homes, simple Roads (straights and bends) and tree clusters have higher weights. Mountains and complex junctions have lower ones. Exact weights within a Kind are tuned by playing.
- An Item may not follow itself unless it is a simple Road.

### Items (51, plus the Castle)

- **17 Buildings.** In blue: archery range, barracks, blacksmith, church, two homes, lumbermill, market, mine, tavern, two roofed towers, plain tower, catapult tower, well and windmill. Also the wheat field, which has no team colour.
- **13 Roads.** All flat road shapes, from dead end to six-way.
- **21 Nature.** Six tree clusters (two species in three sizes), six hills (three shapes, with and without trees) and nine mountains (three shapes: bare, grassy, and grassy with trees).
- **The watermill is excluded** because its wheel extends below ground level and would clip into flat grass.

### Models

- Use the glTF files from the official KayKit GitHub repository. Copy only the models in use, plus the two clouds, and include the CC0 licence.
- Road models are complete hexes with their own grass, whose top is at ground level. The plane's colour and shading must match that grass, and the plane must not flicker against it.
- The windmill fan and the lumbermill saw are separate named parts and can be turned individually. The models include no animations, so motion is done in code.
- Share geometry and materials between copies of an Item to keep large Towns smooth.

### Saving

- One Town per browser. The snapshot has a version number and holds placed Items with Hex and Rotation, the Next Item, the current Rotation, the Undo record and any held Item.
- A missing, unreadable or unknown-version snapshot starts a new Town.
- The mute choice is stored separately and survives a New town.

### Sound

- Effects are generated in code, with no audio files. Audio starts only after the player's first interaction, as browsers require.

## Testing Decisions

- **One seam: the game module's public interface.** Tests perform the actions a player can take and check the resulting state. They do not inspect internals, so the module can be reorganised freely.
- Randomness is supplied by the test.
- Behaviour to cover:
  - A new game holds only the Castle, and has a Next Item that is not the Castle.
  - Placement succeeds on Connected empty Hexes and is refused, with state unchanged, on occupied or unconnected ones.
  - Every Kind counts for connection.
  - Rotation wraps in both directions, is stored with the placed Item and carries over.
  - Undo restores the Item, brings back the held Next Item in order, is limited to one step and never removes the Castle.
  - Over many Draws, Kinds appear in roughly the agreed proportions, the Castle never appears and only simple Roads repeat back to back.
  - A snapshot restores an identical game, including Undo and any held Item. Invalid snapshots give a new game.
- The view, controls, overlay and sound are checked by playing the game in a browser, not by automated tests.
- There is no prior art, as the repository has no code yet.

## Out of Scope

- Scores, goals, resources, endings or any way to lose.
- Skipping, moving or removing Items, and Undo beyond one step.
- Rivers, coasts, water, walls, fences and small standalone props.
- Matching or adjacency rules, including Roads having to line up.
- Raised or sloped ground.
- Other team colours or a choice of colour.
- Day/night cycle, weather and seasons.
- Villagers and animals.
- Music.
- Touch and mobile controls.
- Multiple saves, accounts, sharing and export.
- Hosting and deployment.

## Further Notes

- "Random for now" suggests the way Items are chosen will change later. Keeping Draws inside the game module, driven by catalogue data, leaves room for that.
- Model facts come from reading the model files' dimensions and part names and the kit's overview images. The models have not yet been seen in three.js, so grass colour matching and each road shape's class (simple or complex) should be checked early.
- Crediting Kay Lousberg is not required by the licence but is requested by the author.
