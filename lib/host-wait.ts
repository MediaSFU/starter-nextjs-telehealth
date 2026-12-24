// MediaSFU turns a guest away until the host is in the room, and the room component then goes back to its join step.
// The first try is immediate; after that we wait a little, so a guest who is early keeps trying without flooding the API.
export const RETRY_AFTER_MS = 8000;

// A refused guest is back within seconds. Someone who comes back later was in the room and left it.
const REFUSED_WITHIN_MS = 20_000;

export function leftTheRoom(connectedAt: number, now = Date.now()): boolean {
  return connectedAt > 0 && now - connectedAt > REFUSED_WITHIN_MS;
}

export function waitBeforeJoin(earlierTries: number): number {
  return earlierTries === 0 ? 0 : RETRY_AFTER_MS;
}
