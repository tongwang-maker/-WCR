// Rebuild the static GitHub Pages entry point with Node and sharp 0.35.6.
// Keep critical content in one response. Only opted-in audio uses the network.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const read = file => fs.readFileSync(path.join(__dirname, file));
const text = file => read(file).toString('utf8');
const asURL = (type, data) => 'data:' + type + ';base64,' + data.toString('base64');
const art = name => read('art/' + name);

async function build() {
  const assets = {};
  // PNG keeps transparent edges. The two full-bleed backgrounds are opaque.
  async function image(name, width, isScene = false) {
    const pic = sharp(art(name)).resize({ width, withoutEnlargement: true });
    const encoded = isScene
      ? await pic.jpeg({ quality: 73, mozjpeg: true }).toBuffer()
      : await pic.png({ palette: true, effort: 9, dither: 0.2, compressionLevel: 9 }).toBuffer();
    assets[name] = asURL(isScene ? 'image/jpeg' : 'image/png', encoded);
  }
  const faces = [...Array.from({length: 7}, (_, id) => 'cast' + id + '.webp'), 'p7.webp'];
  await Promise.all([
    image('icon.png', 48), image('show.webp', 468), image('title.webp', 708),
    image('portrait.webp', 830, true), image('wide.webp', 1280, true),
    ...faces.map(name => image(name, name === 'p7.webp' ? 224 : 270))
  ]);
  const sprites = Object.fromEntries(faces.map(name => [name, assets[name]]));
  sprites['quiz.png'] = asURL('image/png', art('quiz.png'));
  const fields = {
    preview: asURL('image/jpeg', await sharp(art('portrait.webp')).resize(160).jpeg({quality: 48, mozjpeg: true}).toBuffer()),
    icon: assets['icon.png'], show: assets['show.webp'], title: assets['title.webp'],
    portrait: assets['portrait.webp'], wide: assets['wide.webp'],
    styles: text('main.css'), sprites: JSON.stringify(sprites),
    quiz: text('quiz.js'), app: text('main.js')
  };
  const html = text('page.template').replace(/{{(\w+)}}/g, (_, key) => {
    if (!fields[key]) throw new Error('Unknown template field ' + key);
    return fields[key];
  });
  fs.writeFileSync(path.join(__dirname, 'index.html'), html);
  console.log('Page bytes:', Buffer.byteLength(html), 'gzip:', require('node:zlib').gzipSync(html).length);
  if (process.argv[2] === '--offline' && process.argv[3]) {
    const music = asURL('audio/mpeg', read('music/night-shuffle.mp3'));
    fs.writeFileSync(process.argv[3], html.replace('music/night-shuffle.mp3', () => music));
  }
}
build().catch(error => { console.error(error); process.exitCode = 1; });
