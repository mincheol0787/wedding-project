"use client";

import NextImage from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  FILM_HEIGHT,
  FILM_MAX_PHOTOS,
  FILM_PHOTO_MS,
  FILM_TITLE_MS,
  FILM_WIDTH,
  filmDurationMs,
  filmFrame
} from "@/lib/video/film-timeline";

type BrowserFilmProps = {
  brideName: string;
  groomName: string;
  weddingDate?: string | null;
};

type Shot = {
  id: string;
  src: string;
  caption: string;
};

const paper = "#f6f1ea";
const ink = "#241c18";

export function BrowserFilm({ brideName, groomName, weddingDate }: BrowserFilmProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shotsRef = useRef<Shot[]>([]);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const recordingRef = useRef(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [recording, setRecording] = useState(false);
  const names = `${groomName}  ·  ${brideName}`;
  const dateLabel = formatWeddingDate(weddingDate);

  useEffect(() => {
    shotsRef.current = shots;
  }, [shots]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(shots.map((shot) => loadImage(shot.src))).then((images) => {
      if (!cancelled) {
        imagesRef.current = images;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [shots]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }

    let frame = 0;
    let start = performance.now();
    const tick = (now: number) => {
      if (!recordingRef.current) {
        const duration = filmDurationMs(shotsRef.current.length || 1);
        const time = shotsRef.current.length === 0 ? 0 : (now - start) % duration;
        paintFrame(context, {
          captions: shotsRef.current.map((shot) => shot.caption),
          dateLabel,
          images: imagesRef.current,
          names,
          timeMs: time
        });
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [dateLabel, names]);

  async function addPhotos(files: FileList | null) {
    if (!files?.length) {
      return;
    }
    setError(undefined);
    const room = FILM_MAX_PHOTOS - shots.length;
    if (room <= 0) {
      setError(`사진은 ${FILM_MAX_PHOTOS}장까지 넣을 수 있습니다.`);
      return;
    }
    const next: Shot[] = [];
    for (const file of Array.from(files).slice(0, room)) {
      if (!file.type.startsWith("image/")) {
        continue;
      }
      next.push({
        id: `${Date.now().toString(36)}-${next.length}`,
        src: await compressImageFile(file),
        caption: ""
      });
    }
    setShots((current) => [...current, ...next].slice(0, FILM_MAX_PHOTOS));
  }

  async function saveFilm() {
    const canvas = canvasRef.current;
    if (!canvas || shots.length === 0 || recording) {
      return;
    }
    if (typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      setError("이 브라우저에서는 영상 저장을 지원하지 않습니다. Chrome이나 Safari에서 열어 주세요.");
      return;
    }

    setError(undefined);
    setRecording(true);
    recordingRef.current = true;
    setMessage("영상을 만들고 있어요. 화면을 닫지 마세요.");

    try {
      const images = await Promise.all(shots.map((shot) => loadImage(shot.src)));
      imagesRef.current = images;
      const blob = await recordCanvas({
        audioFile,
        canvas,
        captions: shots.map((shot) => shot.caption),
        dateLabel,
        images,
        names
      });
      const extension = blob.type.includes("mp4") ? "mp4" : "webm";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${groomName}-${brideName}-식전영상.${extension}`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage("영상 파일을 저장했습니다. 예식장 화면은 16:9로 재생하면 됩니다.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "영상을 만들지 못했습니다.");
      setMessage(undefined);
    } finally {
      recordingRef.current = false;
      setRecording(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <section className="rounded-md border border-ink/10 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Preview</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">식전 화면</h2>
        <p className="mt-2 text-sm leading-6 text-ink/60">
          표지, 사진, 마무리 순서로 이어집니다. 음원은 직접 고른 파일만 들어갑니다.
        </p>
        <canvas
          className="mt-5 aspect-video w-full rounded-md bg-[#241c18]"
          height={FILM_HEIGHT}
          ref={canvasRef}
          width={FILM_WIDTH}
        />
        {message ? <p className="mt-4 text-sm text-ink/70">{message}</p> : null}
        {error ? <p className="mt-4 text-sm text-rose">{error}</p> : null}
        <button
          className="mt-5 rounded-md bg-ink px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
          disabled={recording || shots.length === 0}
          onClick={() => void saveFilm()}
          type="button"
        >
          {recording ? "저장 중" : "영상 파일로 저장"}
        </button>
      </section>

      <section className="grid gap-5">
        <div className="rounded-md border border-ink/10 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold text-ink">사진 넣기</h2>
          <p className="mt-2 text-sm leading-6 text-ink/60">
            최대 {FILM_MAX_PHOTOS}장. 한 장에 {FILM_PHOTO_MS / 1000}초, 앞뒤 글자는 {FILM_TITLE_MS / 1000}초입니다.
          </p>
          <label className="mt-4 grid cursor-pointer justify-items-center gap-1 rounded-md border border-dashed border-sage bg-[#f7faf6] px-4 py-6 text-center">
            <span className="font-semibold text-ink">사진 선택</span>
            <input
              accept="image/*"
              className="sr-only"
              multiple
              onChange={(event) => {
                void addPhotos(event.target.files);
                event.target.value = "";
              }}
              type="file"
            />
          </label>
          <div className="mt-4 grid gap-3">
            {shots.map((shot, index) => (
              <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3" key={shot.id}>
                <span className="relative block h-16 w-[72px] overflow-hidden rounded-md">
                  <NextImage alt="" className="object-cover" fill src={shot.src} unoptimized />
                </span>
                <input
                  className="rounded-md border border-ink/15 px-3 py-2 text-sm"
                  maxLength={40}
                  onChange={(event) =>
                    setShots((current) =>
                      current.map((item) => (item.id === shot.id ? { ...item, caption: event.target.value } : item))
                    )
                  }
                  placeholder={`${index + 1}번째 사진 문구`}
                  value={shot.caption}
                />
                <button
                  className="text-sm text-rose"
                  onClick={() => setShots((current) => current.filter((item) => item.id !== shot.id))}
                  type="button"
                >
                  삭제
                </button>
              </div>
            ))}
            {shots.length === 0 ? <p className="text-sm text-ink/50">아직 올린 사진이 없습니다.</p> : null}
          </div>
        </div>
        <div className="rounded-md border border-ink/10 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold text-ink">배경 음악</h2>
          <p className="mt-2 text-sm leading-6 text-ink/60">
            가지고 있는 음원 파일을 붙일 수 있습니다. 넣지 않으면 화면만 저장됩니다.
          </p>
          <input
            accept="audio/*"
            className="mt-4 block w-full text-sm"
            onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)}
            type="file"
          />
          {audioFile ? <p className="mt-2 text-sm text-ink/60">{audioFile.name}</p> : null}
        </div>
      </section>
    </div>
  );
}

function formatWeddingDate(value?: string | null) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("ko-KR", { dateStyle: "long" }).format(date);
}

function paintFrame(
  context: CanvasRenderingContext2D,
  input: {
    captions: string[];
    dateLabel: string;
    images: HTMLImageElement[];
    names: string;
    timeMs: number;
  }
) {
  const frame = filmFrame(input.images.length, input.timeMs);
  context.fillStyle = ink;
  context.fillRect(0, 0, FILM_WIDTH, FILM_HEIGHT);

  if (frame.kind === "opening" || input.images.length === 0) {
    drawCard(context, "WEDDING DAY", input.names, input.dateLabel);
    return;
  }

  if (frame.kind === "ending") {
    drawCard(context, "THANK YOU", input.names, "함께해 주셔서 감사합니다");
    return;
  }

  drawPhoto(context, input.images[frame.index], frame.progress, input.captions[frame.index] ?? "");
  const fadeWindow = 0.18;
  if (frame.progress > 1 - fadeWindow && frame.index < input.images.length - 1) {
    context.save();
    context.globalAlpha = (frame.progress - (1 - fadeWindow)) / fadeWindow;
    drawPhoto(context, input.images[frame.index + 1], 0, input.captions[frame.index + 1] ?? "");
    context.restore();
  }
}

function drawCard(context: CanvasRenderingContext2D, kicker: string, title: string, line: string) {
  context.fillStyle = paper;
  context.textAlign = "center";
  context.font = "500 22px sans-serif";
  context.fillText(kicker, FILM_WIDTH / 2, 280);
  context.font = "600 64px sans-serif";
  context.fillText(title, FILM_WIDTH / 2, 370);
  context.font = "400 28px sans-serif";
  context.fillText(line, FILM_WIDTH / 2, 440);
}

function drawPhoto(context: CanvasRenderingContext2D, image: HTMLImageElement | undefined, progress: number, caption: string) {
  if (!image) {
    return;
  }
  const scale = 1 + progress * 0.06;
  const ratio = image.width / image.height;
  const canvasRatio = FILM_WIDTH / FILM_HEIGHT;
  const width = ratio > canvasRatio ? FILM_HEIGHT * ratio * scale : FILM_WIDTH * scale;
  const height = ratio > canvasRatio ? FILM_HEIGHT * scale : (FILM_WIDTH / ratio) * scale;
  context.drawImage(image, (FILM_WIDTH - width) / 2, (FILM_HEIGHT - height) / 2, width, height);
  if (!caption) {
    return;
  }
  context.fillStyle = "rgba(36,28,24,0.45)";
  context.fillRect(0, FILM_HEIGHT - 92, FILM_WIDTH, 92);
  context.fillStyle = paper;
  context.textAlign = "center";
  context.font = "500 32px sans-serif";
  context.fillText(caption, FILM_WIDTH / 2, FILM_HEIGHT - 40);
}

async function recordCanvas(input: {
  audioFile: File | null;
  canvas: HTMLCanvasElement;
  captions: string[];
  dateLabel: string;
  images: HTMLImageElement[];
  names: string;
}) {
  const context = input.canvas.getContext("2d");
  if (!context) {
    throw new Error("영상을 그릴 수 없습니다.");
  }
  paintFrame(context, { ...input, timeMs: 0 });
  const stream = input.canvas.captureStream(30);
  const audio = await attachAudio(input.audioFile, stream).catch(() => null);
  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_600_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };
  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });
  recorder.start(250);
  const started = performance.now();
  const duration = filmDurationMs(input.images.length);
  await new Promise<void>((resolve) => {
    const tick = (now: number) => {
      const time = now - started;
      paintFrame(context, { ...input, timeMs: time });
      if (time >= duration) {
        resolve();
        return;
      }
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });
  recorder.stop();
  audio?.stop();
  stream.getTracks().forEach((track) => track.stop());
  return stopped;
}

async function attachAudio(file: File | null, stream: MediaStream) {
  if (!file) {
    return null;
  }
  const url = URL.createObjectURL(file);
  const audio = new Audio(url);
  audio.loop = false;
  const context = new AudioContext();
  const source = context.createMediaElementSource(audio);
  const destination = context.createMediaStreamDestination();
  source.connect(destination);
  destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
  await context.resume();
  await audio.play();
  return {
    stop() {
      audio.pause();
      URL.revokeObjectURL(url);
      void context.close();
    }
  };
}

function pickMimeType() {
  const candidates = ["video/mp4", "video/webm;codecs=vp9", "video/webm"];
  return candidates.find((item) => MediaRecorder.isTypeSupported(item)) ?? "video/webm";
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = document.createElement("img");
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("사진을 열 수 없습니다."));
    image.src = src;
  });
}

function compressImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const image = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("사진을 변환하지 못했습니다."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("사진을 열 수 없습니다."));
    };
    image.src = objectUrl;
  });
}
