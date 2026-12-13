// Optional authoring step. Node 24 (native TypeScript imports), FFmpeg + FFprobe.
// Ship the generated files so the website and its CI have no codec dependencies.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { galleryWorks } from '../src/content/galleryManifest.ts';
import { teamMembers } from '../src/content/teamData.ts';
import { events } from '../src/content/eventsData.ts';

const root = 'public/assets/editions';
const editions = {};
mkdirSync(root, { recursive: true });

function render(input, filter, quality, name) {
  const path = root + '/' + name + '.webp';
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-i', input,
    '-vf', filter + ',format=bgra', '-frames:v', '1', '-c:v', 'libwebp',
    '-quality', String(quality), '-compression_level', '5', path,
  ]);
  return path;
}

function picture(src, id, sizes) {
  const source = 'public' + decodeURI(src);
  const versions = [];
  for (const [maxEdge, quality] of sizes) {
    const path = render(source,
      "scale='min(iw," + maxEdge + ")':'min(ih," + maxEdge + ")':force_original_aspect_ratio=decrease:flags=lanczos",
      quality, id + '-' + maxEdge);
    const [width, height] = execFileSync('ffprobe', [
      '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path,
    ], {encoding:'utf8'}).trim().split(',').map(Number);
    if (!(width && height)) throw new Error('Check ' + path);
    versions.push({ path: path.slice(6), width, height });
  }
  editions[src] = versions;
}

for (const work of galleryWorks) {
  picture(work.src, work.id, [[176, 80], [420, 82], [1080, 90]]);
}
for (const member of teamMembers) {
  picture(member.photoSrc, member.id, [[144, 82], [600, 85]]);
}
for (const event of events) {
  event.images.forEach((src, i) => picture(src, event.id + '-' + i, [[640, 80], [1280, 85]]));
}

writeFileSync('src/content/editions.json', '{\n' + Object.entries(editions)
  .map(([src, files]) => '  ' + JSON.stringify(src) + ': ' + JSON.stringify(files))
  .join(',\n') + '\n}\n');

render('public/assets/images/backgrounds/cave-wall-texture.jpg', 'scale=iw:ih', 68, 'stone');

// Keep each decoded sheet inside the mobile frame budget. Only one version is
// fetched per passage. Cell size, stride and grid match linguaSequences.ts.
for (const [name, grid, small] of [['nature_to_sky', '8x8', '7x6'], ['sky_to_city', '10x9', '8x8']]) {
  const input = 'public/assets/videos/' + name + '_frames/frame_%03d.webp';
  render(input, "select='not(mod(n,2))',scale=288:288:flags=lanczos,tile=" + grid, 65, name);
  render(input, "select='not(mod(n,3))',scale=192:192:flags=lanczos,tile=" + small, 52, name + '_small');
}


// Six motion samples per sheet. Decode only the part of the flight
// currently on screen and its neighbour. The player skips unused cells.
for (const name of ['nature_to_sky', 'sky_to_city']) {
  // The dense foliage costs more bytes per pixel than the sky.
  const size = name === 'nature_to_sky' ? 672 : 768;
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-i', 'public/assets/videos/' + name + '_frames/frame_%03d.webp',
    '-vf', `select='not(mod(n,3))',scale=${size}:${size}:flags=lanczos,tile=3x2,format=bgra`,
    '-fps_mode', 'passthrough', '-c:v', 'libwebp', '-quality', '68', '-compression_level', '5',
    '-start_number', '0', root + '/' + name + '_motion_%02d.webp',
  ]);
}
