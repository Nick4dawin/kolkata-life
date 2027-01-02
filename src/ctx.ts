import type * as THREE from 'three'; import type { AreaId } from './explore/types';
import type { MapIndex, WorldData } from './mapdata'; import type { Graph } from './graph'; import type { Life } from './life'; import type { UI } from './ui'; import type { Sound } from './audio'; import type { Fx } from './fx'; import type { Rider } from './ride'; import type { Person } from './people'; import type { createScene } from './scene'; import type { Album } from './album'; import type { makeBike } from './bike'; import type { Radio } from './radio'; import type { Signals } from './signals';
export type Mode = 'title' | 'bike' | 'foot' | 'scene';
export interface Area { name: 'gate' | 'munshi' | AreaId; d: WorldData; ix: MapIndex; g: Graph; life: Life; lights: Signals; group: THREE.Group; /** Flower beds: x, z, turn. */ hedges: number[][]; tick(x: number, z: number, all?: boolean): void }
export interface Goal { p: [number, number]; r: number; y?: number; go: () => void }
/** A walkable room or roof: rectangles [x0, x1, z0, z1] in its own local space, with furniture to walk round. */
export interface Room { m: THREE.Matrix4; inv: THREE.Matrix4; y: number; yaw: number; areas: number[][]; blocks: number[][]; dist: number; walls: boolean }
export type Pose = (t: number, dt: number) => void;
/** What the story and the ride rules may touch. */
export interface Ctx {
  S: ReturnType<typeof createScene>; ui: UI; snd: Sound; fx: Fx; rd: Rider; he: Person; she: Person; bike: ReturnType<typeof makeBike>; foot: { x: number; z: number; yaw: number; v: number };
  radio: Radio; album: Album; /** Checkpoint: the story carries on from here after a reload. */ mark(step: string): void; /** A spot on the flat's floor plan, in world metres. */ flatAt(x: number, z: number): THREE.Vector3 | null; readonly who: 'sagnik' | 'raina'; readonly mode: Mode; readonly area: Area; readonly time: number; readonly goal: Goal | null; room: Room | null; camYaw: number;
  setMode(m: Mode): void; aim(t: string, p: [number, number], r: number, go: () => void, y?: number): void; shot(p: number[], t: number[], fov?: number, k?: number, cut?: boolean): void; mount(p: Person, on: boolean): void; put(p: Person, x: number, z: number, yaw: number, y?: number): void; pose(p: Person, f: Pose | null): void; poseBike(): void;
  hold(text: string, need: number, tick?: (k: number) => void): Promise<void>; black(on: boolean): Promise<void>; wait(ms: number): Promise<void>; bump(impact: number, shake: number, stop?: number): void; key(...k: string[]): boolean; use(n: Area['name']): Promise<Area>; blink(): void;
}
