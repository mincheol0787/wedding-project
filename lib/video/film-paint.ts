import { FILM_HEIGHT, FILM_WIDTH, filmFrame } from "@/lib/video/film-timeline";

const paper = "#f7f1e8";
const ink = "#3a2e28";
const rose = "#c98b8b";
const sage = "#6d7f72";
const line = "#8d735c";

const windowBox = { x: 455, y: 132, w: 370, h: 468 };

export function paintFilmFrame(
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
  drawBackdrop(context, frame.time);

  if (frame.kind === "opening" || input.images.length === 0) {
    drawWindowMessage(context, "WEDDING DAY", input.names, input.dateLabel, Math.min(1, frame.time / 700));
    return;
  }

  if (frame.kind === "ending") {
    drawWindowMessage(context, "THANK YOU", input.names, "함께해 주셔서 감사합니다", 1);
    return;
  }

  drawFittedPhoto(context, input.images[frame.index], frame.progress, 1, input.captions[frame.index] ?? "");
  const fadeWindow = 0.22;
  if (frame.progress > 1 - fadeWindow && frame.index < input.images.length - 1) {
    const alpha = (frame.progress - (1 - fadeWindow)) / fadeWindow;
    drawFittedPhoto(context, input.images[frame.index + 1], 0, alpha, input.captions[frame.index + 1] ?? "");
  }
}

function drawBackdrop(context: CanvasRenderingContext2D, timeMs: number) {
  const wash = context.createLinearGradient(0, 0, FILM_WIDTH, FILM_HEIGHT);
  wash.addColorStop(0, "#f8f3eb");
  wash.addColorStop(1, "#efe2d2");
  context.fillStyle = wash;
  context.fillRect(0, 0, FILM_WIDTH, FILM_HEIGHT);
  softBlob(context, 120, 90, 260, "rgba(201,139,139,0.22)");
  softBlob(context, 1160, 110, 240, "rgba(109,127,114,0.18)");
  softBlob(context, 180, 640, 280, "rgba(109,127,114,0.16)");
  softBlob(context, 1100, 600, 260, "rgba(201,139,139,0.18)");

  const sway = Math.sin(timeMs / 850) * 8;
  drawSprig(context, 78, 86, sway, false);
  drawSprig(context, FILM_WIDTH - 78, 92, -sway, true);
  drawSprig(context, 96, FILM_HEIGHT - 78, sway * 0.7, false);
  drawSprig(context, FILM_WIDTH - 96, FILM_HEIGHT - 70, -sway * 0.7, true);

  context.strokeStyle = line;
  context.lineWidth = 2;
  strokeRound(context, 26, 22, FILM_WIDTH - 52, FILM_HEIGHT - 44, 20);
  context.strokeStyle = "rgba(141,115,92,0.4)";
  context.lineWidth = 1;
  strokeRound(context, 40, 36, FILM_WIDTH - 80, FILM_HEIGHT - 72, 16);
}

function drawFittedPhoto(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  progress: number,
  alpha: number,
  caption: string
) {
  if (!image) {
    return;
  }
  const mat = 14;
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = "#fffaf4";
  context.shadowColor = "rgba(58,46,40,0.16)";
  context.shadowBlur = 18;
  fillRound(context, windowBox.x - mat, windowBox.y - mat, windowBox.w + mat * 2, windowBox.h + mat * 2, 18);
  context.shadowBlur = 0;
  context.beginPath();
  roundPath(context, windowBox.x, windowBox.y, windowBox.w, windowBox.h, 8);
  context.clip();
  const scale = 1.08 - progress * 0.06;
  const drift = (progress - 0.5) * 12;
  drawCover(context, image, windowBox.x, windowBox.y + drift, windowBox.w, windowBox.h, scale);
  context.restore();

  context.save();
  context.globalAlpha = alpha;
  context.strokeStyle = "rgba(255,250,244,0.85)";
  context.lineWidth = 2;
  strokeRound(context, windowBox.x, windowBox.y, windowBox.w, windowBox.h, 8);
  if (caption) {
    context.fillStyle = ink;
    context.textAlign = "center";
    context.font = "500 26px sans-serif";
    context.fillText(caption, FILM_WIDTH / 2, windowBox.y + windowBox.h + 46);
  }
  context.restore();
}

function drawWindowMessage(
  context: CanvasRenderingContext2D,
  kicker: string,
  title: string,
  lineText: string,
  alpha: number
) {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = "#fffaf4";
  fillRound(context, windowBox.x - 14, windowBox.y - 14, windowBox.w + 28, windowBox.h + 28, 18);
  context.fillStyle = ink;
  context.textAlign = "center";
  context.font = "500 18px sans-serif";
  context.fillText(kicker, FILM_WIDTH / 2, windowBox.y + 170);
  context.font = "600 42px sans-serif";
  wrapText(context, title, FILM_WIDTH / 2, windowBox.y + 230, windowBox.w - 40, 50);
  context.font = "400 22px sans-serif";
  context.fillStyle = sage;
  context.fillText(lineText, FILM_WIDTH / 2, windowBox.y + 340);
  context.restore();
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  scale: number
) {
  const ratio = image.width / image.height;
  const target = width / height;
  let drawWidth = width * scale;
  let drawHeight = height * scale;
  if (ratio > target) {
    drawHeight = height * scale;
    drawWidth = drawHeight * ratio;
  } else {
    drawWidth = width * scale;
    drawHeight = drawWidth / ratio;
  }
  context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
}

function drawSprig(context: CanvasRenderingContext2D, x: number, y: number, sway: number, flip: boolean) {
  context.save();
  context.translate(x, y);
  context.rotate((sway * Math.PI) / 180);
  if (flip) {
    context.scale(-1, 1);
  }
  context.strokeStyle = sage;
  context.lineWidth = 2;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(0, 36);
  context.quadraticCurveTo(18, 8, 6, -34);
  context.stroke();
  drawLeaf(context, 8, 8, 0.5);
  drawLeaf(context, 16, -10, -0.7);
  drawLeaf(context, 2, -24, 0.9);
  context.fillStyle = rose;
  context.beginPath();
  context.arc(10, -34, 6, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = paper;
  context.beginPath();
  context.arc(10, -34, 2.2, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawLeaf(context: CanvasRenderingContext2D, x: number, y: number, rotation: number) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.fillStyle = sage;
  context.beginPath();
  context.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function softBlob(context: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const blob = context.createRadialGradient(x, y, 10, x, y, radius);
  blob.addColorStop(0, color);
  blob.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = blob;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function fillRound(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  roundPath(context, x, y, width, height, radius);
  context.fill();
}

function strokeRound(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  roundPath(context, x, y, width, height, radius);
  context.stroke();
}

function roundPath(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  if (context.measureText(text).width <= maxWidth) {
    context.fillText(text, x, y);
    return;
  }
  const midpoint = Math.ceil(text.length / 2);
  context.fillText(text.slice(0, midpoint), x, y);
  context.fillText(text.slice(midpoint), x, y + lineHeight);
}
