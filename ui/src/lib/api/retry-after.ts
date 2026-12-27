export function retryAfterDeadline(
  value: string | undefined,
  now = Date.now(),
): number {
  if (!value?.trim()) return 0;
  const header = value.trim();
  const deadline = /^\d+$/.test(header)
    ? now + Number(header) * 1000
    : Date.parse(header);
  return Number.isSafeInteger(deadline) && deadline > now ? deadline : 0;
}
