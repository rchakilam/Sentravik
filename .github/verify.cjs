const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trimEnd();
// GoDaddy may inject its traffic monitor after the closing body tag.
const monitor = /<script>'undefined'=== typeof _trfq [^<\n]*'tccl\.baseHost':'secureserver\.net'[^<\n]*<\/script><script src='https:\/\/img1\.wsimg\.com\/traffic-assets\/js\/tccl\.min\.js'><\/script>(?=<\/html>$)/;
const live = read(process.argv[2]);
const expected = read(process.argv[3] || 'index.html');
if (live !== expected && live.replace(monitor, '') !== expected) {
  throw Error('Published homepage differs from index.html');
}
