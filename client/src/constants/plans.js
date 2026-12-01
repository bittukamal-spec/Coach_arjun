// Arjun Premium prices shown on the public website (founder, Nov 2026):
// monthly is priced high on purpose so the yearly plan is the clear choice.
// The in-app checkout charges whatever the Razorpay plans in the server env
// say — keep the two in step when the Razorpay plans change.
// Founder, Dec 2026: no monthly plan — mental skills take more than a month
// to show up in play. Two "season" plans instead. The `monthly` KEY is kept
// (it is the server's planType and the RAZORPAY_PLAN_MONTHLY env slot) but it
// now means **One season = 6 months**.
export const PLAN_PRICES = {
  monthly: 1499, // One season (6 months)
  yearly: 1999,  // Full year
};
export const SEASON_MONTHS = 6;

export function formatRupees(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`;
}

export const yearlyPerMonth = () => Math.round(PLAN_PRICES.yearly / 12);
export const seasonPerMonth = () => Math.round(PLAN_PRICES.monthly / SEASON_MONTHS);
// Full year vs two seasons back to back.
export const yearlySavingPct = () =>
  Math.round((1 - PLAN_PRICES.yearly / (PLAN_PRICES.monthly * 2)) * 100);
export const yearlyExtraOverSeason = () => PLAN_PRICES.yearly - PLAN_PRICES.monthly;
