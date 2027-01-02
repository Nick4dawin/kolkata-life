import type { AreaId } from './types';
/** The areas that are ready, as they appear in the menu. Kept apart from the areas themselves so that the start page stays light. */
export const AREA_CARDS: { id: AreaId; n: string; line: string }[] = [
  { id: 'newtown', n: 'New Town', line: 'Roudrachaya, the Gate, Candor and the food park' },
];
