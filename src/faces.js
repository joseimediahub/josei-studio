// Face search ("find my photos with a selfie"), Kwikpic-style, done on the device.
// The photographer's app scans each gallery photo and saves only face fingerprints
// (128 numbers per face). A guest's selfie is read on their own phone; only its fingerprint
// is sent to the server, which returns the photos with a close match. No selfie is uploaded.
let fa = null, loaded = '';
const BASE = import.meta.env.BASE_URL + 'models';

async function load(full) {
  if (!fa) fa = await import('@vladmandic/face-api');
  const want = full ? 'full' : 'tiny';
  if (loaded === want || loaded === 'both') return fa;
  await fa.tf.ready();
  const nets = [fa.nets.faceLandmark68Net.loadFromUri(BASE), fa.nets.faceRecognitionNet.loadFromUri(BASE)];
  nets.push(full ? fa.nets.ssdMobilenetv1.loadFromUri(BASE) : fa.nets.tinyFaceDetector.loadFromUri(BASE));
  await Promise.all(nets);
  loaded = loaded && loaded !== want ? 'both' : want;
  return fa;
}

/** Make an image (blob or URL) into a canvas no bigger than max px. */
async function toCanvas(src, max) {
  let blob = src;
  if (typeof src === 'string') {
    const r = await fetch(src);
    if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw new Error(`Google is busy (${r.status}), trying again`);
    blob = await r.blob();
  }
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
  return c;
}
const round = d => Array.from(d, x => Math.round(x * 1e5) / 1e5);

/** All faces in a gallery photo (photographer's device): [[128 numbers], …]. */
export async function photoFaces(src) {
  const f = await load(true);
  const c = await toCanvas(src, 1280);
  const r = await f.detectAllFaces(c, new f.SsdMobilenetv1Options({ minConfidence: 0.5, maxResults: 60 })).withFaceLandmarks().withFaceDescriptors();
  return r.filter(x => x.detection.box.width >= 36).map(x => round(x.descriptor));
}

/** The biggest face in a selfie (guest's phone), or null. */
export async function selfieFace(blob) {
  let f = await load(false);
  const c = await toCanvas(blob, 1024);
  let r = await f.detectAllFaces(c, new f.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: 0.4 })).withFaceLandmarks().withFaceDescriptors();
  if (!r.length) { // a photo where the face is small: use the bigger, slower detector
    f = await load(true);
    r = await f.detectAllFaces(c, new f.SsdMobilenetv1Options({ minConfidence: 0.4 })).withFaceLandmarks().withFaceDescriptors();
  }
  if (!r.length) return null;
  r.sort((a, b) => b.detection.box.area - a.detection.box.area);
  return round(r[0].descriptor);
}
export const preloadFaces = full => load(full).catch(() => {});
