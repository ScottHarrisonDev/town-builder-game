export type Kind = 'building' | 'road' | 'nature';

export interface Item {
  readonly id: string;
  readonly name: string;
  readonly kind: Kind;
  /** The kit model that represents this Item. */
  readonly model: string;
  /** How often this Item is drawn, relative to others of its Kind. */
  readonly weight: number;
  /** Joins exactly two edges, so it may be drawn twice running to extend a Road. */
  readonly simpleRoad?: boolean;
}

export const CASTLE: Item = {
  id: 'castle',
  name: 'Castle',
  kind: 'building',
  model: 'building_castle_blue',
  weight: 0,
};

/**
 * Every Item that can be drawn. The Castle is deliberately absent.
 * Saved Towns refer to Items by id, so an id must never change.
 */
export const ITEMS: readonly Item[] = [
  { id: 'cottage', name: 'Cottage', kind: 'building', model: 'building_home_A_blue', weight: 12 },
  { id: 'townhouse', name: 'Townhouse', kind: 'building', model: 'building_home_B_blue', weight: 12 },
  { id: 'wheat-field', name: 'Wheat field', kind: 'building', model: 'building_grain', weight: 2 },
  { id: 'well', name: 'Well', kind: 'building', model: 'building_well_blue', weight: 0.2 },
  { id: 'market', name: 'Market', kind: 'building', model: 'building_market_blue', weight: 1 },
  { id: 'tavern', name: 'Tavern', kind: 'building', model: 'building_tavern_blue', weight: 1 },
  { id: 'windmill', name: 'Windmill', kind: 'building', model: 'building_windmill_blue', weight: 1 },
  { id: 'lumbermill', name: 'Lumbermill', kind: 'building', model: 'building_lumbermill_blue', weight: 1 },
  { id: 'blacksmith', name: 'Blacksmith', kind: 'building', model: 'building_blacksmith_blue', weight: 1 },
  { id: 'church', name: 'Church', kind: 'building', model: 'building_church_blue', weight: 1 },
  { id: 'mine', name: 'Mine', kind: 'building', model: 'building_mine_blue', weight: 1 },
  { id: 'barracks', name: 'Barracks', kind: 'building', model: 'building_barracks_blue', weight: 1 },
  { id: 'archery-range', name: 'Archery range', kind: 'building', model: 'building_archeryrange_blue', weight: 1 },
  { id: 'guard-tower', name: 'Guard tower', kind: 'building', model: 'building_tower_A_blue', weight: 1 },
  { id: 'lookout-tower', name: 'Lookout tower', kind: 'building', model: 'building_tower_B_blue', weight: 1 },
  { id: 'stone-tower', name: 'Stone tower', kind: 'building', model: 'building_tower_base_blue', weight: 1 },
  { id: 'catapult-tower', name: 'Catapult tower', kind: 'building', model: 'building_tower_catapult_blue', weight: 1 },
  { id: 'road-straight', name: 'Straight road', kind: 'road', model: 'hex_road_A', weight: 10, simpleRoad: true },
  { id: 'road-gentle-bend', name: 'Gentle bend', kind: 'road', model: 'hex_road_B', weight: 10, simpleRoad: true },
  { id: 'road-tight-bend', name: 'Tight bend', kind: 'road', model: 'hex_road_C', weight: 6, simpleRoad: true },
  { id: 'road-dead-end', name: 'Dead end', kind: 'road', model: 'hex_road_M', weight: 2 },
  { id: 'road-three-way', name: 'Three-way fork', kind: 'road', model: 'hex_road_D', weight: 2 },
  { id: 'road-left-fork', name: 'Left fork', kind: 'road', model: 'hex_road_E', weight: 2 },
  { id: 'road-right-fork', name: 'Right fork', kind: 'road', model: 'hex_road_F', weight: 2 },
  { id: 'road-three-way-fan', name: 'Three-way fan', kind: 'road', model: 'hex_road_G', weight: 2 },
  { id: 'road-crossroads', name: 'Crossroads', kind: 'road', model: 'hex_road_I', weight: 1 },
  { id: 'road-four-way', name: 'Four-way fork', kind: 'road', model: 'hex_road_H', weight: 1 },
  { id: 'road-four-way-fan', name: 'Four-way fan', kind: 'road', model: 'hex_road_J', weight: 1 },
  { id: 'road-five-way', name: 'Five-way junction', kind: 'road', model: 'hex_road_K', weight: 1 },
  { id: 'road-six-way', name: 'Six-way junction', kind: 'road', model: 'hex_road_L', weight: 1 },
  { id: 'pine-copse', name: 'Pine copse', kind: 'nature', model: 'trees_A_small', weight: 6 },
  { id: 'pine-wood', name: 'Pine wood', kind: 'nature', model: 'trees_A_medium', weight: 6 },
  { id: 'pine-forest', name: 'Pine forest', kind: 'nature', model: 'trees_A_large', weight: 6 },
  { id: 'fir-copse', name: 'Fir copse', kind: 'nature', model: 'trees_B_small', weight: 6 },
  { id: 'fir-wood', name: 'Fir wood', kind: 'nature', model: 'trees_B_medium', weight: 6 },
  { id: 'fir-forest', name: 'Fir forest', kind: 'nature', model: 'trees_B_large', weight: 6 },
  { id: 'high-hill', name: 'High hill', kind: 'nature', model: 'hills_A', weight: 3 },
  { id: 'wooded-high-hill', name: 'Wooded high hill', kind: 'nature', model: 'hills_A_trees', weight: 3 },
  { id: 'low-hill', name: 'Low hill', kind: 'nature', model: 'hills_B', weight: 3 },
  { id: 'wooded-low-hill', name: 'Wooded low hill', kind: 'nature', model: 'hills_B_trees', weight: 3 },
  { id: 'rocky-knoll', name: 'Rocky knoll', kind: 'nature', model: 'hills_C', weight: 3 },
  { id: 'wooded-knoll', name: 'Wooded knoll', kind: 'nature', model: 'hills_C_trees', weight: 3 },
  { id: 'bare-mountain', name: 'Bare mountain', kind: 'nature', model: 'mountain_A', weight: 1 },
  { id: 'grassy-mountain', name: 'Grassy mountain', kind: 'nature', model: 'mountain_A_grass', weight: 1 },
  { id: 'wooded-mountain', name: 'Wooded mountain', kind: 'nature', model: 'mountain_A_grass_trees', weight: 1 },
  { id: 'bare-peak', name: 'Bare peak', kind: 'nature', model: 'mountain_B', weight: 1 },
  { id: 'grassy-peak', name: 'Grassy peak', kind: 'nature', model: 'mountain_B_grass', weight: 1 },
  { id: 'wooded-peak', name: 'Wooded peak', kind: 'nature', model: 'mountain_B_grass_trees', weight: 1 },
  { id: 'bare-crags', name: 'Bare crags', kind: 'nature', model: 'mountain_C', weight: 1 },
  { id: 'grassy-crags', name: 'Grassy crags', kind: 'nature', model: 'mountain_C_grass', weight: 1 },
  { id: 'wooded-crags', name: 'Wooded crags', kind: 'nature', model: 'mountain_C_grass_trees', weight: 1 },
];
