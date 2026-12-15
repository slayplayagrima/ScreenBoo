/**
 * Screen sharing and screenshots, used by the panel.
 * Images are scaled down so they upload quickly but text stays readable.
 */

const MAX_WIDTH = 1920;

/** Starts sharing: the browser asks which screen, window or tab. Must run from a click. */
export function startScreenShare(): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: 5 },
    audio: false,
  });
}

export function stopScreenShare(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty frame'))), 'image/png'),
  );
}

function drawScaled(source: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, MAX_WIDTH / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Takes the current frame of a shared screen as a PNG. */
export async function grabFrame(stream: MediaStream): Promise<Blob> {
  const video = document.createElement('video');
  video.muted = true;
  video.srcObject = stream;
  await video.play();
  try {
    return await canvasToBlob(drawScaled(video, video.videoWidth, video.videoHeight));
  } finally {
    video.pause();
    video.srcObject = null;
  }
}

/** Screenshot of the visible part of the current tab (no sharing needed). */
export async function captureTab(windowId: number): Promise<Blob> {
  const dataUrl = await browser.tabs.captureVisibleTab(windowId, { format: 'png' });
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  return canvasToBlob(drawScaled(image, image.naturalWidth, image.naturalHeight));
}

/** An image with the file name it gets in the chat. */
export interface ImageFile {
  blob: Blob;
  name: string;
}

/** screen-14-05-09.png, or screen-14-05-09-part2.png for later parts of a full page. */
export function screenshotName(part = 1): string {
  const time = new Date().toTimeString().slice(0, 8).replaceAll(':', '-');
  return part > 1 ? `screen-${time}-part${part}.png` : `screen-${time}.png`;
}

/** Pictures for the chat. `cutShort` is true when a long page didn't fit. */
export interface CaptureResult {
  images: ImageFile[];
  cutShort: boolean;
}

export function toImageFiles(blobs: Blob[]): ImageFile[] {
  return blobs.map((blob, i) => ({ blob, name: screenshotName(i + 1) }));
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToFile(dataUrl: string, name: string): File {
  const [header, base64] = dataUrl.split(',');
  const type = /data:([^;]+)/.exec(header ?? '')?.[1] ?? 'image/png';
  const bytes = Uint8Array.from(atob(base64 ?? ''), (char) => char.charCodeAt(0));
  return new File([bytes], name, { type });
}
