import { Vector3 } from 'three';
import plan from './floorplan.json';

export const floorplan = plan;

export function roomPoint(room: number, x: number, y: number, z: number) {
  const { x: centerX, z: centerZ, turn } = plan.rooms[room];
  const orientation = turn ? -1 : 1;
  return new Vector3(centerX + x * orientation, y, centerZ + z * orientation);
}
