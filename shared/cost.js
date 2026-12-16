// Total cost of capability. Every default is an ASSUMPTION to be replaced with the customer's own numbers.
export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

export const FIELDS = [
  { group: 'Internal transition', key: 'monthlyCtcInternal', label: 'Employee monthly cost to company (INR)' },
  { group: 'Internal transition', key: 'directTraining', label: 'Training and certification fees (INR)' },
  { group: 'Internal transition', key: 'mentorAssessment', label: 'Mentor time and assessment (INR)' },
  { group: 'Internal transition', key: 'devMonths', label: 'Development period (months)' },
  { group: 'Internal transition', key: 'timeAwayPct', label: 'Share of time away from current work (%)' },
  { group: 'Internal transition', key: 'backfillMonthly', label: 'Backfill cost per month (INR)' },
  { group: 'Internal transition', key: 'rampInternalMonths', label: 'Ramp-up in the new role (months)' },
  { group: 'Internal transition', key: 'failProb', label: 'Chance the transition fails (%)' },
  { group: 'External hire', key: 'externalAnnualCtc', label: 'Annual cost to company of the hire (INR)' },
  { group: 'External hire', key: 'recruiterFeePct', label: 'Recruiter fee (% of annual cost)' },
  { group: 'External hire', key: 'onboarding', label: 'Onboarding cost (INR)' },
  { group: 'External hire', key: 'searchMonths', label: 'Time to find and join (months)' },
  { group: 'External hire', key: 'vacancyMonthly', label: 'Cost of the role sitting empty per month (INR)' },
  { group: 'External hire', key: 'rampExternalMonths', label: 'Ramp-up in the new role (months)' },
  { group: 'External hire', key: 'misHireProb', label: 'Chance of a mis-hire (%)' },
  { group: 'External hire', key: 'misHireMonths', label: 'Months of cost lost on a mis-hire' },
  { group: 'Shared', key: 'rampProductivityPct', label: 'Average productivity during ramp-up (%)' },
];

export const DEFAULTS = {
  monthlyCtcInternal: 50000, directTraining: 60000, mentorAssessment: 30000, devMonths: 3, timeAwayPct: 40,
  backfillMonthly: 35000, rampInternalMonths: 2, failProb: 25,
  externalAnnualCtc: 900000, recruiterFeePct: 15, onboarding: 40000, searchMonths: 2.5, vacancyMonthly: 40000,
  rampExternalMonths: 3, misHireProb: 20, misHireMonths: 6,
  rampProductivityPct: 50,
};

export function compute(a) {
  const away = a.timeAwayPct / 100;
  const lostRamp = 1 - a.rampProductivityPct / 100;

  const ext = [
    { label: 'Recruiter fee', value: (a.externalAnnualCtc * a.recruiterFeePct) / 100 },
    { label: 'Onboarding', value: a.onboarding },
    { label: 'Role empty while searching', value: a.vacancyMonthly * a.searchMonths },
    { label: 'Lost output during ramp-up', value: a.rampExternalMonths * (a.externalAnnualCtc / 12) * lostRamp },
    { label: 'Expected cost of a mis-hire', value: (a.misHireProb / 100) * a.misHireMonths * (a.externalAnnualCtc / 12) },
  ];
  const extTotal = ext.reduce((s, l) => s + l.value, 0);

  const int = [
    { label: 'Training and certification', value: a.directTraining },
    { label: 'Mentor time and assessment', value: a.mentorAssessment },
    { label: 'Salary paid while learning', value: a.monthlyCtcInternal * a.devMonths * away },
    { label: 'Backfill for the current role', value: a.backfillMonthly * a.devMonths * away },
    { label: 'Lost output during ramp-up', value: a.rampInternalMonths * a.monthlyCtcInternal * lostRamp },
  ];
  const intBase = int.reduce((s, l) => s + l.value, 0);
  const failure = (a.failProb / 100) * extTotal; // if the transition fails, the company hires externally anyway
  int.push({ label: 'Expected cost if it fails (then hire externally)', value: failure });

  return {
    internal: { lines: int, total: intBase + failure, timeToProductive: a.devMonths + a.rampInternalMonths },
    external: { lines: ext, total: extTotal, timeToProductive: a.searchMonths + a.rampExternalMonths },
  };
}
