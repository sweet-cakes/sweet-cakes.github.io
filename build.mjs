import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const read = name => JSON.parse(readFileSync(join(root, 'content', name + '.json'), 'utf8'));

function photoPath(path) {
  if (!/^\/photos\/(?!.*\.\.\/)[^\\?#]+\.(?:png|jpe?g|webp|avif)$/i.test(path)) {
    throw new Error('Проверьте фотографию — ' + path);
  }
  const file = path.slice(1);
  if (!statSync(join(root, 'public', file)).isFile()) throw new Error(file);
  return file;
}

function catalog(name) {
  const items = read(name);
  if (!Array.isArray(items)) throw new Error(name + '.json должен содержать список');
  for (const item of items) {
    if (!item.name?.trim()) throw new Error('Заполните название в ' + name);
    if (!item.photo && name === 'flavors') continue;
    item.photo = photoPath(item.photo);
  }
  return items;
}

const cover = read('cover');
if (cover.photo) cover.photo = photoPath(cover.photo);
const bakery = { ...read('settings'), cover, cakes: catalog('cakes'), flavors: catalog('flavors') };
writeFileSync(join(root, 'public/content.js'), 'const bakery = ' + JSON.stringify(bakery) + ';\n');
