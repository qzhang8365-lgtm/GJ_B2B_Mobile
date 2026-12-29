const fs = require('fs');
const path = require('path');
const general = require('./general-icons.cjs');
const http = require('http');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2' };

// 同源加载本地资源，浏览器才能读取 CSSOM。只提供页面目录和 Skill 目录内的文件。
async function preview(filename) {
  const roots = [path.resolve(__dirname, '../..'), path.dirname(path.resolve(filename))].map(p => fs.realpathSync(p));
  const server = http.createServer((request, response) => {
    try {
      const requested = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (general.serve(requested, response)) return;
      const file = fs.realpathSync(requested);
      if (!roots.some(root => file === root || file.startsWith(root + path.sep)) || !MIME[path.extname(file)] || !fs.statSync(file).isFile()) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': MIME[path.extname(file)], 'Cache-Control': 'no-store' });
      const stream = fs.createReadStream(file);
      stream.on('error', () => response.destroy());
      stream.pipe(response);
    } catch (_) { response.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    url: file => 'http://127.0.0.1:' + server.address().port + path.resolve(file).split(path.sep).map(encodeURIComponent).join('/'),
    close: () => new Promise(resolve => server.close(resolve))
  };
}
module.exports = { preview };
