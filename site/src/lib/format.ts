export function formatRupees(amount: number): string {
  return `₹${amount}`;
}

/** "07:00" style, 24-hour: language-neutral, so no am/pm translation is needed. */
export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function formatHourRange(from: number, to: number): string {
  return `${formatHour(from)}–${formatHour(to)}`;
}

/** One-hour delivery slots between `from` and `to`, e.g. 07:00-08:00, 08:00-09:00. */
export function deliverySlots(from: number, to: number): string[] {
  const slots: string[] = [];
  for (let hour = from; hour < to; hour += 1) slots.push(formatHourRange(hour, hour + 1));
  return slots;
}
