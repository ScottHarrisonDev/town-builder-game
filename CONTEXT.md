# Town Builder

A relaxed medieval village builder in which the player grows a town outward from a Castle, one randomly drawn item at a time.

## Language

**Hex**:
A single six-sided cell of the grid, holding at most one Item.
_Avoid_: Tile, cell, square

**Item**:
Anything that occupies a Hex: a Building, a Road or a piece of Nature.
_Avoid_: Piece, tile, asset, object

**Kind**:
Which of the three families an Item belongs to: Building, Road or Nature.
_Avoid_: Category, type

**Building**:
An Item that is man-made and not a Road, such as a home, church, windmill or wheat field.
_Avoid_: House (for the general case)

**Road**:
An Item that is a stretch of path in one of several fixed shapes.
_Avoid_: Path, street, road tile

**Nature**:
An Item that is landscape, such as trees, hills or a mountain.
_Avoid_: Scenery, decoration

**Castle**:
The unique Building every Town starts from. It is never drawn as a Next Item.
_Avoid_: Keep, start tile

**Town**:
The Castle together with every Item placed so far, always one connected mass.
_Avoid_: Village, map, board

**Connected**:
Sharing a Hex edge with any Item already in the Town, whatever its kind. It does not mean linked by Road.
_Avoid_: Linked, joined

**Next Item**:
The one Item the player must place now, shown in the box at the top left.
_Avoid_: Current item, queue, hand

**Draw**:
The random choice of a Next Item: first its Kind, then an Item of that Kind.
_Avoid_: Deal, roll, spawn

**Rotation**:
The direction an Item faces, one of six 60° steps.
_Avoid_: Orientation, angle

**Ghost**:
The translucent preview of the Next Item on the Hex being aimed at.
_Avoid_: Cursor, preview

**Undo**:
Taking the most recently placed Item back out of the Town so that it is the Next Item again. It reaches back one Item only, never to the Castle, and the displaced Next Item returns afterwards.
_Avoid_: Remove, delete, demolish
