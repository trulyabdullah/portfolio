export const times = ['day', 'sunset', 'night'] as const;
export type Daylight = typeof times[number];

export function isDaylight(input: unknown): input is Daylight {
  return times.some(time => time === input);
}
