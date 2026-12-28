// Makes a short unique id for a new item (time in base 36 plus a random part).
export function createId(): string {
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${timePart}-${randomPart}`;
}
