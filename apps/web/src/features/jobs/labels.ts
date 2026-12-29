import type {
  EmploymentType,
  SalaryPeriod,
  ExperienceLevel,
  WorkArrangement,
} from '@pathly/shared';

/** What the user reads for each stored value. */
export const WORK_ARRANGEMENT_LABELS: Readonly<Record<WorkArrangement, string>> = Object.freeze({
  remote: 'Remote',
  hybrid: 'Hybrid',
  onsite: 'On-site',
});

export const EMPLOYMENT_TYPE_LABELS: Readonly<Record<EmploymentType, string>> = Object.freeze({
  fullTime: 'Full-time',
  partTime: 'Part-time',
  contract: 'Contract',
  temporary: 'Temporary',
  internship: 'Internship',
});

export const EXPERIENCE_LEVEL_LABELS: Readonly<Record<ExperienceLevel, string>> = Object.freeze({
  intern: 'Intern',
  junior: 'Junior',
  mid: 'Mid-level',
  senior: 'Senior',
  lead: 'Lead',
  manager: 'Manager',
  executive: 'Executive',
});

export const SALARY_PERIOD_LABELS: Readonly<Record<SalaryPeriod, string>> = Object.freeze({
  hour: 'Hour',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  year: 'Year',
});
