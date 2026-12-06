import assert from "node:assert/strict";
import test from "node:test";
import { FILM_MAX_PHOTOS, FILM_PHOTO_MS, FILM_TITLE_MS, filmDurationMs, filmFrame } from "../lib/video/film-timeline";

test("a film is an opening, one beat per photo, and an ending", () => {
  assert.equal(filmDurationMs(0), FILM_TITLE_MS * 2);
  assert.equal(filmDurationMs(3), FILM_TITLE_MS * 2 + FILM_PHOTO_MS * 3);
  assert.equal(FILM_MAX_PHOTOS, 8);
});

test("photo frames stay inside the photo stretch", () => {
  const mid = filmFrame(2, FILM_TITLE_MS + FILM_PHOTO_MS + 10);
  assert.equal(mid.kind, "photo");
  if (mid.kind === "photo") {
    assert.equal(mid.index, 1);
  }
  assert.equal(filmFrame(2, 100).kind, "opening");
  assert.equal(filmFrame(2, filmDurationMs(2) - 10).kind, "ending");
});
