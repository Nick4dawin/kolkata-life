import type { Area, Bld, Road } from '../mapdata';
/**
 * The data behind Explore mode, written by tools/build-explore.mjs into public/explore/<area>/.
 * Metres, 1:1, +x east, +z south, from a fixed origin per area. Yaw is atan2(dx, dz), as in graph.ts.
 * Every list of points is flat: [x, z, x, z, ...]. n is the English name, nb the Bengali one, when the map has them.
 * The New Town and CC2 areas keep the origin and the building ids of public/world, so places already built fit as they are.
 */
export type AreaId = 'newtown' | 'saltlake' | 'cc2' | 'parkstreet';

/** k, w, o, n as in mapdata. b: 1 a bridge, 2 a flyover deck. u: -1 the underpass and its ramps. */
export interface ExploreRoad extends Road {
  nb?: string;
  /** A deck high over the other roads: scenery, never ridden, not in the network. */
  up?: 1;
  /** Joins the two halves of a divided road just before the edge, so that you can turn round. */
  turn?: 1;
  /** Part of a roundabout (one-way, clockwise). */
  ring?: 1;
  /** Scenery outside the network: what lies past an edge, or a lane that joins nothing here. */
  x?: 1;
}
/** One stretch from junction to junction. a and z are its first and last node; a one-way road runs from a to z. */
export interface NetRoad extends ExploreRoad { a: number; z: number; len: number }
/** A road cut at the tile border. Both tiles hold the same cut point. s: metres from the start of the whole road, for lane marks that carry on. */
export interface TileRoad extends ExploreRoad { s?: number }

/** l: floors, each ExploreIndex.floor high; h: real height in metres where it is known, and it wins. e: floors are a guess. f: the house itself is invented. */
export interface ExploreBld extends Bld { h?: number; f?: 1; nb?: string }
export interface ExploreArea extends Area { nb?: string; pitch?: 1 }
/** b: on a viaduct. u: underground, so not seen. Otherwise on the ground. */
export interface Rail { id: number; k: 'metro' | 'tram' | 'yard'; p: number[]; b?: 1; u?: -1; n?: string; nb?: string; s?: number }
/** An elevated station. p is its outline, which may hang over a road. yaw runs along the track. */
export interface Station { k: 'metro'; b: 1; x: number; z: number; yaw: number; p: number[]; n?: string; nb?: string }

/** A spot by the kerb, facing along the road. s: metres from the start of that road. */
export interface Stop { x: number; z: number; yaw: number; road: number; s: number }
export interface Place {
  id: string; n: string; x: number; z: number;
  /** Buildings that belong to it: leave these out when it is modelled by hand. */
  b: number[];
  stop: Stop;
  /** The same spot on the far side of a divided road. */
  over?: Stop;
  /** Outline of a large site, and the points where roads enter it. */
  site?: number[]; gates?: number[];
  /** Places inside it. */
  has?: string[];
  /** How sure the position is, and where it came from. */
  sure: 'exact' | 'good' | 'estimate'; from: string;
  /** Metres from the spawn by road, keeping to one-way streets, to whichever side of the road is closer. */
  ride: number;
}
/** Where a road leaves the area. yaw points outwards; the road goes on for about 130 m as scenery. way: which half of a divided road. */
export interface AreaEdge { road: number; node: number; x: number; z: number; yaw: number; w: number; k: string; end: 'works' | 'traffic' | 'gate' | 'haze'; by: string; way?: 'in' | 'out' }
export interface Label { k: 'road' | 'park' | 'water' | 'building' | 'station'; n?: string; nb?: string; x: number; z: number; yaw?: number }

/** box: everything in the tile, [x0, z0, x1, z1]; buildings lean out over the border. tall: its highest roof. */
export interface TileRef { i: number; j: number; box: number[]; tall: number; roads: number; buildings: number; bytes: number }
/** <i>_<j>.json: covers x from i * tile to (i + 1) * tile, and z likewise. A building lives in the tile that holds its middle. */
export interface Tile { i: number; j: number; roads: TileRoad[]; buildings: ExploreBld[]; areas: ExploreArea[]; rails: Rail[] }

/** index.json: all you need before the first tile, including the whole road network for traffic, navigation and the small map. */
export interface ExploreIndex {
  id: AreaId; v: 1; n: string; /** Where this area's zero point lies in the joined-up world, in metres. Real coordinates stay out of the public files. */ origin: [number, number]; credit: string;
  /** Tile size and floor height in metres. */
  tile: number; floor: number;
  /** The outline you can ride in, and the box around it. */
  region: number[]; box: number[];
  spawn: Stop & { place: string }; places: Place[]; tiles: TileRef[]; edges: AreaEdge[];
  /** Junctions and road ends: node n is at nodes[2n], nodes[2n + 1]. */
  nodes: number[];
  /** The underpass (u) and the flyover (up) are listed too, but only the others make up the network, which is one connected piece. */
  roads: NetRoad[];
  rails: Rail[]; stations: Station[]; areas: ExploreArea[]; labels: Label[];
}
