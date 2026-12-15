const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

function assets(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = dir + '/' + entry.name;
    if (/^[. ]|[\\\r\n]| $/.test(entry.name) || entry.isSymbolicLink()) throw Error('Unexpected asset ' + file);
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
  throw Error('Check the workflow FTP_HOST and the FTP_USER and FTP_PASSWORD secrets');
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
const journal = path.join(process.env.RUNNER_TEMP, 'attempted-files');
if (mode === '--backup') {
  const added = [];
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
      added.push(file);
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
  fs.writeFileSync(marker, JSON.stringify({ files, added }), { flag: 'wx' });
  process.exit(0);
}
const snapshot = JSON.parse(fs.readFileSync(marker, 'utf8'));
if (JSON.stringify(snapshot.files) !== JSON.stringify(files)) {
  throw Error('A successful backup is required');
}
if (mode === '--rollback') {
  const attempted = new Set(fs.readFileSync(journal, 'utf8').split('\n'));
  const failed = [];
  // Restore existing files before removing assets unique to the failed release.
  const touched = files.filter(file => attempted.has(file));
  for (const file of touched.sort((a,b) => Number(snapshot.added.includes(a)) - Number(snapshot.added.includes(b)))) {
    try {
      if (snapshot.added.includes(file)) {
        const dir = file.slice(0, file.lastIndexOf('/') + 1);
        const names = transfer(dir, ['--list-only']).split(/\r?\n/);
        if (names.some(name => path.posix.basename(name) === path.posix.basename(file))) {
          transfer('', ['--quote', 'DELE ' + file, '--list-only']);
        }
      } else {
        const source = path.join(backup, file);
        transfer(file, ['--retry', '2', '--retry-delay', '2', '--upload-file', source]);
        const check = path.join(process.env.RUNNER_TEMP, 'restore-check');
        transfer(file, ['--output', check]);
        if (!fs.readFileSync(check).equals(fs.readFileSync(source))) throw Error('Restored bytes differ');
      }
      console.log('Rolled back ' + file);
    } catch (error) {
      console.error(file, error.message);
      failed.push(file);
    }
  }
  if (failed.length) throw Error('Manual recovery needed for ' + failed.join(', '));
  process.exit(0);
}
if (mode !== '--publish') throw Error('Unknown deployment mode');
for (const file of files) {
  // A failed transfer can truncate its destination before curl reports failure.
  fs.appendFileSync(journal, file + '\n');
  transfer(file, ['--ftp-create-dirs', '--upload-file', file]);
  console.log('Uploaded ' + file);
}
