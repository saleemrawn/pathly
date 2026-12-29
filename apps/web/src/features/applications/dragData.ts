import type { ApplicationStage, ApplicationSummary } from '@pathly/shared';

const CARD = Symbol('card');

export type DraggedCard = Pick<ApplicationSummary, 'id' | 'stage'>;

/** What a dragged card carries. The symbol tells it from anything else that could be dragged. */
export const toDragData = (card: DraggedCard) => ({ [CARD]: card });

/** Reads what is dragged, or gives null if it is not a card. */
export function readDragData(data: Record<string | symbol, unknown>): DraggedCard | null {
  return (data[CARD] as DraggedCard | undefined) ?? null;
}

/** Whether something dragged is a card that a stage can take. */
export function canDropIn(stage: ApplicationStage, data: Record<string | symbol, unknown>) {
  const card = readDragData(data);
  return card !== null && card.stage !== stage;
}
