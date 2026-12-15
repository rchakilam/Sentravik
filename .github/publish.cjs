const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

function assets(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = dir + '/' + entry.name;
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) throw Error('Unexpected asset ' + file);
    return entry.isDirectory() ? assets(file) : [file];
  });
}

// Publish the homepage last. Never mirror or delete unrelated hosting files.
const files = [...assets('assets'), 'styles.css', 'company.js', 'site.js', 'index.html'];
for (const file of files) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || !stat.size) throw Error('Invalid file ' + file);
}
const html = fs.readFileSync('index.html', 'utf8');
for (const [, file] of html.matchAll(/(?:src|href)=["'](?:\.\/|\/)?(assets\/[^"'?#]+)/g)) {
  if (!files.includes(file)) throw Error('Missing ' + file);
}
console.log('Checked ' + files.length + ' files');
if (process.argv[2] === '--check') process.exit(0);

const { FTP_HOST: host, FTP_USER: user, FTP_PASSWORD: password } = process.env;
if (!host || !/^[a-z0-9.-]+$/i.test(host) || !user || !password || /[\r\n]/.test(user + password)) {
  throw Error('Set FTP_HOST (hostname only), FTP_USER and FTP_PASSWORD in Actions secrets');
}
function transfer(path, args) {
  const url = 'ftp://' + host + ':21/' + path.split('/').map(encodeURIComponent).join('/');
  const result = spawnSync('curl', ['-q', '--config', '-', '--ssl-reqd', '--silent', '--show-error',
    '--fail', '--connect-timeout', '15', '--max-time', '90', '--globoff', ...args, url],
    { input: 'user = ' + JSON.stringify(user + ':' + password) + '\n', encoding: 'utf8' });
  if (result.status !== 0) throw Error('FTPS failed for ' + path + ': ' + (result.stderr || result.error));
  return result.stdout;
}
const path = require('node:path');
const mode = process.argv[2];
const backup = path.join(process.env.RUNNER_TEMP, 'previous-site');
const marker = path.join(process.env.RUNNER_TEMP, 'backup-complete');
if (mode === '--backup') {
  fs.mkdirSync(backup);
  const listings = new Map();
  function exists(file) {
    const parent = file.slice(0, file.lastIndexOf('/') + 1);
    if (!listings.has(parent)) {
      if (parent && !exists(parent.slice(0, -1))) return false;
      const names = transfer(parent, ['--list-only']).split(/\r?\n/);
      listings.set(parent, new Set(names.map(name => path.posix.basename(name))));
    }
    return listings.get(parent).has(path.posix.basename(file));
  }
  for (const file of files) {
    if (!exists(file)) {
      if (!file.startsWith('assets/')) throw Error('Missing live file ' + file);
      continue;
    }
    const target = path.join(backup, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    transfer(file, ['--output', target]);
    if (!fs.statSync(target).size) throw Error('Empty backup for ' + file);
  }
  if (!/sentravik/i.test(fs.readFileSync(path.join(backup, 'index.html'), 'utf8'))) {
    throw Error('Unexpected FTP directory');
  }
  fs.writeFileSync(marker, JSON.stringify(files), { flag: 'wx' });
  process.exit(0);
}
if (mode !== '--publish' || fs.readFileSync(marker, 'utf8') !== JSON.stringify(files)) {
  throw Error('A successful backup is required');
}
for (const file of files) {
  transfer(file, ['--ftp-create-dirs', '--upload-file', file]);
  console.log('Uploaded ' + file);
}
