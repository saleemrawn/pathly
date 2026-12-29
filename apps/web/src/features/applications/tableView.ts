import {
  APPLICATION_STAGES,
  CLOSE_REASONS,
  type ApplicationStatus,
  type ApplicationSummary,
} from '@pathly/shared';
import { z } from 'zod';
import { LOCALE } from '@/shared/utils/dates';

export const FILTERS = ['open', 'closed', 'all'] as const;
const COLUMNS = ['job', 'company', 'stage', 'saved', 'changed'] as const;
const DIRECTIONS = ['asc', 'desc'] as const;

export type Filter = (typeof FILTERS)[number];
export type Column = (typeof COLUMNS)[number];
type Direction = (typeof DIRECTIONS)[number];

export interface TableView {
  show: Filter;
  sort: Column;
  direction: Direction;
}

/** How each column sorts when it is first chosen: text from A, dates from the newest. */
const FIRST_DIRECTION: Readonly<Record<Column, Direction>> = Object.freeze({
  job: 'asc',
  company: 'asc',
  stage: 'asc',
  saved: 'desc',
  changed: 'desc',
});

const filterSchema = z.enum(FILTERS).catch('open');
const columnSchema = z.enum(COLUMNS).catch('changed');
const directionSchema = z.enum(DIRECTIONS);

/** Reads the view from the page's address. Anything it does not understand becomes the default. */
export function readView(params: URLSearchParams): TableView {
  const sort = columnSchema.parse(params.get('sort'));
  const { data: direction = FIRST_DIRECTION[sort] } = directionSchema.safeParse(
    params.get('direction'),
  );
  return { show: filterSchema.parse(params.get('show')), sort, direction };
}

/** Writes the view as the end of an address, which also keeps the page on the table. */
export function writeView(view: TableView): string {
  return `?${new URLSearchParams({ view: 'table', ...view }).toString()}`;
}

/** Sorts by a column, or turns the order around if the table is already sorted by it. */
export function sortBy(view: TableView, sort: Column): TableView {
  if (view.sort !== sort) return { ...view, sort, direction: FIRST_DIRECTION[sort] };
  return { ...view, direction: view.direction === 'asc' ? 'desc' : 'asc' };
}

const IS_SHOWN: Readonly<Record<Filter, (status: ApplicationStatus) => boolean>> = Object.freeze({
  open: ({ closedAs }) => closedAs === null,
  closed: ({ closedAs }) => closedAs !== null,
  all: () => true,
});

export function filterApplications(
  applications: readonly ApplicationSummary[],
  show: Filter,
): ApplicationSummary[] {
  return applications.filter(IS_SHOWN[show]);
}

/** The order of the stages, followed by the ways to close. */
const rank = ({ stage, closedAs }: ApplicationStatus) =>
  closedAs === null
    ? APPLICATION_STAGES.indexOf(stage)
    : APPLICATION_STAGES.length + CLOSE_REASONS.indexOf(closedAs);

type Compare = (a: ApplicationSummary, b: ApplicationSummary) => number;

/** Ignores capitals, and puts "Level 2" before "Level 10". */
const { compare: compareText } = new Intl.Collator(LOCALE, { numeric: true, sensitivity: 'base' });

const COMPARE: Readonly<Record<Column, Compare>> = Object.freeze({
  job: (a, b) => compareText(a.job.title, b.job.title),
  company: (a, b) => compareText(a.job.company, b.job.company),
  stage: (a, b) => rank(a) - rank(b),
  saved: (a, b) => Date.parse(a.savedAt) - Date.parse(b.savedAt),
  changed: (a, b) => Date.parse(a.changedAt) - Date.parse(b.changedAt),
});

/** Sorts a copy. Where two are equal, the one that changed last comes first. */
export function sortApplications(
  applications: readonly ApplicationSummary[],
  { sort, direction }: Pick<TableView, 'sort' | 'direction'>,
): ApplicationSummary[] {
  const sign = direction === 'asc' ? 1 : -1;
  return applications.toSorted(
    (a, b) => sign * COMPARE[sort](a, b) || COMPARE.changed(b, a) || compareText(a.id, b.id),
  );
}
