import type { Book } from './land'; import type { AreaId } from './types';
import { NEWTOWN } from './newtown';
/** The areas that are finished, in the order they appear on the start page. */
export const BOOKS: Partial<Record<AreaId, Book>> = { newtown: NEWTOWN };
