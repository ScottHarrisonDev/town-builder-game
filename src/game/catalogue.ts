export type Kind = 'building' | 'road' | 'nature';

export interface Item {
  readonly id: string;
  readonly name: string;
  readonly kind: Kind;
  /** The kit model that represents this Item. */
  readonly model: string;
}

export const CASTLE: Item = {
  id: 'castle',
  name: 'Castle',
  kind: 'building',
  model: 'building_castle_blue',
};

/** Every Item that can be drawn. The Castle is deliberately absent. */
export const ITEMS: readonly Item[] = [
  { id: 'cottage', name: 'Cottage', kind: 'building', model: 'building_home_A_blue' },
  { id: 'road-straight', name: 'Straight road', kind: 'road', model: 'hex_road_A' },
  { id: 'round-trees', name: 'Woodland', kind: 'nature', model: 'trees_A_medium' },
];
