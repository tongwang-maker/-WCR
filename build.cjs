// Rebuild the GitHub Pages entry point with Node and sharp 0.35.6.
// node build.cjs [--offline <standalone.html>]
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const sharp = require('sharp');
const read = file => fs.readFileSync(path.join(__dirname, file));
const text = file => read(file).toString('utf8');
const asURL = (type, data) => 'data:' + type + ';base64,' + data.toString('base64');
const art = name => sharp(read('art/' + name));
const faces = [...Array.from({length: 7}, (_, id) => 'cast' + id + '.webp'), 'p7.webp'];
const png = (name, width, colors) => art(name).resize(width).png({
  palette: true, colors, effort: 9, dither: 0.15, compressionLevel: 9
}).toBuffer().then(b => asURL('image/png', b));
const jpeg = (width, quality) => art('cover.jpg').resize(width).jpeg({quality, mozjpeg:true}).toBuffer();

function publish(name, bytes) {
  const file = 'art/mobile/' + name;
  fs.writeFileSync(path.join(__dirname, file), bytes);
  return file + '?v=' + createHash('sha256').update(bytes).digest('hex').slice(0,10);
}

async function build() {
  fs.mkdirSync(path.join(__dirname, 'art/mobile'), {recursive:true});
  // Keep a recognizable, independent copy of every illustration in the entry page.
  // The browser can finish the quiz even when the optional upgrades never arrive.
  const [icon, preview, large, avif, ...thumbnails] = await Promise.all([
    png('icon.png', 32, 16), jpeg(318, 52), jpeg(828, 73),
    art('cover.jpg').resize(828).avif({quality:56, effort:6, chromaSubsampling:'4:2:0'}).toBuffer(),
    ...faces.map(name => png(name, name === 'p7.webp' ? 116 : 90, 16))
  ]);
  const jpg = publish('cover.jpg', large);
  const upgrades = { 'cover.jpg': [publish('cover.avif', avif), jpg] };
  const portraits = await Promise.all(faces.map(name =>
    art(name).resize(name === 'p7.webp' ? 188 : 256)
      .webp({quality:82, alphaQuality:85, effort:6}).toBuffer()));
  faces.forEach((name, i) => { upgrades[name] = [publish(name, portraits[i])]; });

  function page(cover, images, sources) {
    const fields = {
      icon, social: jpg, preview: asURL('image/jpeg', cover),
      sprites: JSON.stringify(Object.fromEntries(faces.map((name, i) => [name, images[i]]))),
      sources: JSON.stringify(sources), styles: text('main.css'), quiz: text('quiz.js'), app: text('main.js')
    };
    return text('page.template').replace(/{{(\w+)}}/g, (_, key) => {
      if (!fields[key]) throw new Error('Unknown template field ' + key);
      return fields[key];
    });
  }
  const html = page(preview, thumbnails, upgrades);
  fs.writeFileSync(path.join(__dirname, 'index.html'), html);
  console.log('Page bytes:', Buffer.byteLength(html), 'gzip:', require('node:zlib').gzipSync(html).length);
  if (process.argv[2] === '--offline' && process.argv[3]) {
    const music = asURL('audio/mpeg', read('music/night-shuffle.mp3'));
    const originals = await Promise.all(faces.map(name => png(name, name === 'p7.webp' ? 188 : 256, 256)));
    fs.writeFileSync(process.argv[3], page(large, originals, {}).replace('music/night-shuffle.mp3', () => music));
  }
}
build().catch(error => { console.error(error); process.exitCode = 1; });
