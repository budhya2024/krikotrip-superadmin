const TIME_UNITS: readonly (readonly [Intl.RelativeTimeFormatUnit, number, string])[] = [
  ['year', 31_536_000, 'y'],
  ['month', 2_592_000, 'mo'],
  ['week', 604_800, 'w'],
  ['day', 86_400, 'd'],
  ['hour', 3_600, 'h'],
  ['minute', 60, 'm'],
];

const relativeTimeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

const elapsedSecondsSince = (date: string) =>
  Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));

const findTimeUnit = (elapsedSeconds: number) =>
  TIME_UNITS.find(([, unitSeconds]) => elapsedSeconds >= unitSeconds);

export const formatTimeAgo = (date: string): string => {
  const elapsedSeconds = elapsedSecondsSince(date);
  const timeUnit = findTimeUnit(elapsedSeconds);
  if (!timeUnit) return 'Just now';
  const [unit, unitSeconds] = timeUnit;
  return relativeTimeFormatter.format(-Math.floor(elapsedSeconds / unitSeconds), unit);
};

export const formatCompactTimeAgo = (date: string): string => {
  const elapsedSeconds = elapsedSecondsSince(date);
  const timeUnit = findTimeUnit(elapsedSeconds);
  if (!timeUnit) return 'Just now';
  const [, unitSeconds, suffix] = timeUnit;
  return `${Math.floor(elapsedSeconds / unitSeconds)}${suffix} ago`;
};
