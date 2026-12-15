const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const { RUNNER_TEMP, MOCK_FTP, FAIL_FILE } = process.env;

// Loaded into the child process instead of making network calls.
if (require.main !== module) {
  cp.spawnSync = (command, args) => {
    assert.equal(command, 'curl');
    const local = file => path.join(MOCK_FTP, file);
    const file = decodeURIComponent(new URL(args.at(-1)).pathname.slice(1));
    const arg = flag => args[args.indexOf(flag) + 1];
    let stdout = '';
    if (args.includes('--quote')) {
      assert.match(arg('--quote'), /^DELE assets\//);
      fs.unlinkSync(local(arg('--quote').slice(5)));
    } else if (args.includes('--list-only')) {
      stdout = fs.readdirSync(local(file)).join('\r\n');
    } else if (args.includes('--output')) {
      fs.copyFileSync(local(file), arg('--output'));
    } else {
      assert(args.includes('--upload-file'));
      if (file === FAIL_FILE) {
        fs.writeFileSync(local(file), 'partial');
        return { status: 1, stderr: 'simulated interruption' };
      }
      fs.copyFileSync(arg('--upload-file'), local(file));
    }
    return { status: 0, stdout };
  };
} else {
  for (const failure of ['styles.css', 'homepage']) {
    const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'rollback-'));
    const remote = path.join(tmp, 'remote');
    try {
      fs.mkdirSync(path.join(remote, 'assets'), { recursive: true });
      const originals = ['styles.css', 'index.html', 'company.js', 'site.js', 'assets/sentravik-brand.jpg', 'assets/unrelated.txt'];
      for (const file of originals) fs.writeFileSync(path.join(remote, file), 'Sentravik old ' + file);
      function run(script, args, expected, fail = '') {
        const result = cp.spawnSync(process.execPath, ['-r', __filename, '.github/' + script + '.cjs', ...args], {
          encoding: 'utf8',
          env: { ...process.env, RUNNER_TEMP: tmp, MOCK_FTP: remote, FAIL_FILE: fail,
            FTP_HOST: 'example.invalid', FTP_USER: 'mock', FTP_PASSWORD: 'mock' }
        });
        assert.equal(result.status, expected, result.stderr);
      }
      run('publish', ['--backup'], 0);
      run('publish', ['--publish'], failure === 'homepage' ? 0 : 1, failure);
      const home = path.join(remote, 'index.html');
      if (failure === 'homepage') {
        fs.appendFileSync(home, 'incorrect response');
        run('verify', [home], 1);
      } else assert.equal(fs.readFileSync(path.join(remote, failure), 'utf8'), 'partial');
      run('publish', ['--rollback'], 0);
      run('verify', [home, path.join(tmp, 'previous-site', 'index.html')], 0);
      for (const file of originals) assert.equal(fs.readFileSync(path.join(remote, file), 'utf8'), 'Sentravik old ' + file);
      assert.deepEqual(fs.readdirSync(path.join(remote, 'assets')).sort(), ['sentravik-brand.jpg', 'unrelated.txt']);
      console.log('Rollback passed for ' + failure);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}
