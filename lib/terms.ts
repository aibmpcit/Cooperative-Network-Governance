import { format, parseISO, subDays } from "date-fns";

/** A term is current from its start date until the day before its end date. Dates are "yyyy-MM-dd". */
export function isCurrentTerm(start: string, end: string | null, today: string) {
  return start <= today && (!end || end > today);
}

/** End date for a term closed by a successor starting on `nextStart`; never earlier than the term's own start. */
export function closingDate(start: string, nextStart: string) {
  const end = format(subDays(parseISO(nextStart), 1), "yyyy-MM-dd");
  return end < start ? start : end;
}

/** End date for a term cut short on `endOfTerm`, or null when the term had already ended by then. */
export function cutShort(start: string, end: string | null, endOfTerm: string) {
  if (end && end <= endOfTerm) return null;
  return endOfTerm < start ? start : endOfTerm;
}
