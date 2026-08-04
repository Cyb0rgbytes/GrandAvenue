/**
 * build-hero.mjs — converts the 31 MB animated WebP hero into web-ready video.
 *
 * Why this exists: ffmpeg's native WebP decoder cannot read ANIMATED WebP
 * containers ("image data not found"). The source file is perfectly valid —
 * it's a RIFF/VP8X/ANIM container holding 750 ANMF frames, each wrapping a
 * self-contained lossy VP8 keyframe. So we walk the chunk list ourselves and
 * re-wrap each frame's VP8 payload as a standalone simple-format WebP, which
 * ffmpeg reads happily as an image sequence.
 *
 * Result (measured): 30.69 MB -> 3.81 MB MP4, identical 1920x1080 / 750f / 25.0s.
 * VP9 WebM came out LARGER (5.24 MB), which is why the <video> lists mp4 first.
 *
 * Usage:  node tools/build-hero.mjs
 * Needs:  ffmpeg on PATH. Reads Assets/Public/Fly Through.webp, writes media/hero/.
 *
 * NOTE on the output dir: web assets deliberately live in media/, NOT assets/.
 * Windows is case-insensitive, so an "assets/" folder collides with the existing
 * "Assets/" originals folder — they resolve to the same inode. That works
 * locally but breaks on case-sensitive Linux hosts (Netlify/Vercel/nginx).
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'Assets', 'Public', 'Fly Through.webp');
const OUT = path.join(ROOT, 'media', 'hero');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ga-hero-'));

const FPS = 30; // source frame duration is 33ms => ~30fps

function extractFrames(srcPath, tmpDir) {
  const b = fs.readFileSync(srcPath);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Not a WebP RIFF file: ' + srcPath);
  }
  let off = 12;
  let idx = 0;
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4);
    const size = b.readUInt32LE(off + 4);
    if (id === 'ANMF') {
      // ANMF payload: 16-byte frame header (x,y,w,h,duration,flags),
      // then a nested VP8 / VP8L / ALPH+VP8 sub-chunk.
      const sub = off + 8 + 16;
      const subId = b.toString('ascii', sub, sub + 4);
      const subSize = b.readUInt32LE(sub + 4);
      const payload = b.subarray(sub + 8, sub + 8 + subSize);
      const pad = subSize % 2;
      const out = Buffer.alloc(12 + 8 + subSize + pad);
      out.write('RIFF', 0, 'ascii');
      out.writeUInt32LE(4 + 8 + subSize + pad, 4);
      out.write('WEBP', 8, 'ascii');
      out.write(subId, 12, 'ascii');
      out.writeUInt32LE(subSize, 16);
      payload.copy(out, 20);
      fs.writeFileSync(path.join(tmpDir, `f_${String(idx).padStart(4, '0')}.webp`), out);
      idx++;
    }
    off += 8 + size + (size % 2);
  }
  return idx;
}

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { stdio: 'inherit' });

console.log('Extracting frames from', path.basename(SRC));
const count = extractFrames(SRC, TMP);
console.log(`  ${count} frames -> ${TMP}`);
if (count === 0) throw new Error('No ANMF frames found — is this a still WebP?');

fs.mkdirSync(OUT, { recursive: true });
const seq = path.join(TMP, 'f_%04d.webp');

console.log('Encoding hero.mp4 (H.264 crf 26)...');
ff(['-framerate', String(FPS), '-i', seq, '-c:v', 'libx264', '-preset', 'slow',
    '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an',
    path.join(OUT, 'hero.mp4'), '-y']);

console.log('Encoding hero.webm (VP9 crf 36)...');
ff(['-framerate', String(FPS), '-i', seq, '-c:v', 'libvpx-vp9', '-crf', '36',
    '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-an',
    path.join(OUT, 'hero.webm'), '-y']);

console.log('Writing hero-poster.jpg...');
ff(['-i', path.join(OUT, 'hero.mp4'), '-frames:v', '1', '-q:v', '3',
    path.join(OUT, 'hero-poster.jpg'), '-y']);

for (const f of ['hero.mp4', 'hero.webm', 'hero-poster.jpg']) {
  const mb = fs.statSync(path.join(OUT, f)).size / 1048576;
  console.log(`  ${f.padEnd(18)} ${mb.toFixed(2)} MB`);
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log('Done.');
