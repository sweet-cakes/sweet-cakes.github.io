import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const read = name => JSON.parse(readFileSync(join(root, 'content', name + '.json'), 'utf8'));

function catalog(name) {
  const items = read(name);
  if (!Array.isArray(items)) throw new Error(name + '.json должен содержать список');
  for (const item of items) {
    if (!item.name?.trim()) throw new Error('Заполните название в ' + name);
    if (!item.photo && name === 'flavors') continue;
    if (!/^\/photos\/(?!.*\.\.\/)[^\\?#]+\.(?:png|jpe?g|webp|avif)$/i.test(item.photo)) {
      throw new Error('Проверьте фотографию — ' + item.name);
    }
    item.photo = item.photo.slice(1);
    if (!statSync(join(root, 'public', item.photo)).isFile()) throw new Error(item.photo);
  }
  return items;
}

const bakery = { ...read('settings'), cakes: catalog('cakes'), flavors: catalog('flavors') };
writeFileSync(join(root, 'public/content.js'), 'const bakery = ' + JSON.stringify(bakery) + ';\n');
