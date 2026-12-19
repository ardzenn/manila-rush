// Display names only; saves and shift progression still use the numeric day.
export const districts = ["Tondo", "Binondo", "Ermita", "Sampaloc", "Intramuros"] as const;

export function districtIndex(day: number) {
  return Number.isSafeInteger(day) && day > 0 ? (day - 1) % districts.length : 0;
}

export function districtLabel(day: number) { return districts[districtIndex(day)]; }
