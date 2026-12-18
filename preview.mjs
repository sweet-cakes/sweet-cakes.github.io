// Создаёт автономную копию для показа.
import './build.mjs';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';

const read = file => readFileSync(new URL('./public/' + file, import.meta.url));
const text = file => read(file).toString('utf8');
const types = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.avif': 'image/avif', '.woff2': 'font/woff2' };
function embed(source) {
  return source.replace(/(?:art|fonts)\/[^"'()\n]+?\.(?:svg|webp|png|jpe?g|avif|woff2)\b/gi, file => {
    const mime = types[extname(file).toLowerCase()];
    return 'data:' + mime + ';base64,' + read(file).toString('base64');
  });
}
const licenses = readdirSync(new URL('./public/fonts/', import.meta.url))
  .filter(name => name.endsWith('LICENSE.txt')).map(name => text('fonts/' + name)).join('\n');
const code = text('content.js').replace(/"photo":"(photos\/[^"]+)"/g, (_, file) =>
  '"photo":"data:' + types[extname(file).toLowerCase()] + ';base64,' + read(file).toString('base64') + '"'
) + '\n' + text('main.js');
const html = embed(text('index.html'))
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + embed(text('style.css')) + '</style>')
  .replace(/<script defer.*?<\/script>/g, '')
  .replace('</body>', () => '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n</script>\n</body>');
writeFileSync(new URL('./nuzhen-tortik.html', import.meta.url), html + '\n<!--\n' + licenses + '\n-->\n');
