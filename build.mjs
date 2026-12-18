import { cpSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const pages = process.argv.includes('--pages');
const output = join(root, pages ? 'dist' : 'public');
if (pages) cpSync(join(root, 'public'), output, { recursive: true });

const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 16);
const load = path => readFileSync(join(output, path));
const save = (path, data) => writeFileSync(join(output, path), data);
function versioned(path) {
  const url = path.split('/').map(encodeURIComponent).join('/');
  return './' + url + '?v=' + hash(load(path));
}

const read = name => JSON.parse(readFileSync(join(root, 'content', name + '.json'), 'utf8'));

function photoPath(path) {
  if (!/^\/photos\/(?!.*\.\.\/)[^\\?#]+\.(?:png|jpe?g|webp|avif)$/i.test(path)) {
    throw new Error('Проверьте фотографию — ' + path);
  }
  const file = path.slice(1);
  if (!statSync(join(root, 'public', file)).isFile()) throw new Error(file);
  return pages ? versioned(file) : file;
}

function catalog(name) {
  const items = read(name);
  if (!Array.isArray(items)) throw new Error(name + '.json должен содержать список');
  for (const item of items) {
    if (!item.name?.trim()) throw new Error('Заполните название в ' + name);
    if (!item.photo && name === 'flavors') continue;
    item.photo = photoPath(item.photo);
    for (const view of item.views || []) view.photo = photoPath(view.photo);
  }
  return items;
}

const cover = read('cover');
if (cover.photo) cover.photo = photoPath(cover.photo);
const bakery = { ...read('settings'), cover, cakes: catalog('cakes'), flavors: catalog('flavors') };
save('content.js', 'const bakery = ' + JSON.stringify(bakery) + ';\n');

if (pages) {
  // Сначала вложенные ресурсы, затем их родительские стили, данные и HTML.
  const css = load('style.css').toString().replace(
    /url\(["']?((?:fonts|art)\/[^)"']+)["']?\)/g,
    (_, path) => 'url("' + versioned(path) + '")'
  );
  save('style.css', css);
  const html = load('index.html').toString()
    .replace('<head>', '<head>\n  <meta name="robots" content="noindex">')
    .replace('</head>', '  <script defer src="updates.js" data-release="RELEASE_ID"></script>\n</head>')
    .replace(/(src|href)="([^"#]+)"/g, (attr, key, path) =>
      path.startsWith('http') ? attr : key + '="' + versioned(path) + '"');
  const release = hash(html);
  save('index.html', html.replace('RELEASE_ID', release));
  save('version.txt', release + '\n');
  console.log('Pages release ' + release);
}
