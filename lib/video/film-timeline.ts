export const FILM_WIDTH = 1280;
export const FILM_HEIGHT = 720;
export const FILM_TITLE_MS = 3000;
export const FILM_PHOTO_MS = 4000;
export const FILM_MAX_PHOTOS = 8;

export function filmDurationMs(photoCount: number) {
  const photos = Math.max(0, Math.floor(photoCount));
  return FILM_TITLE_MS + photos * FILM_PHOTO_MS + FILM_TITLE_MS;
}

export function filmFrame(photoCount: number, timeMs: number) {
  const photos = Math.max(0, Math.floor(photoCount));
  const durationMs = filmDurationMs(photos);
  const time = Math.min(Math.max(0, timeMs), durationMs);
  const endingStart = durationMs - FILM_TITLE_MS;

  if (time < FILM_TITLE_MS || photos === 0) {
    return { kind: "opening" as const, time, durationMs };
  }

  if (time >= endingStart) {
    return { kind: "ending" as const, time, durationMs };
  }

  const local = time - FILM_TITLE_MS;
  const index = Math.min(photos - 1, Math.floor(local / FILM_PHOTO_MS));
  const progress = (local - index * FILM_PHOTO_MS) / FILM_PHOTO_MS;

  return { kind: "photo" as const, index, progress, time, durationMs };
}
