import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const image = process.env.WORKSPACE_IMAGE || 'mise-workspace:test';
test('mise refuses inherited CI auto-approval without executing configuration', () => {
  const result = spawnSync('docker', ['run', '--rm', '--platform', 'linux/amd64', '--network', 'none',
    '-e', 'CI=true', '--entrypoint', '/usr/local/bin/mise', image, '--version'], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /refuses CI/);
});

test('new shims retain the trusted launcher and cannot bypass its CI guard', () => {
  const result = spawnSync('docker', ['run', '--rm', '--platform', 'linux/amd64', '--network', 'none',
    '--entrypoint', '/bin/bash', image, '-euc',
    'mkdir -p /root/.local/share /root/.config/mise; cp -a /opt/workspace-seed/mise-data /root/.local/share/mise; cp -a /opt/workspace-seed/home/.config/mise/. /root/.config/mise/; cd /root; mise reshim; test "$(readlink /root/.local/share/mise/shims/node)" = /usr/local/bin/mise; CI=true /root/.local/share/mise/shims/node --version'],
    { encoding: 'utf8', timeout: 60000 });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /refuses CI/);
});

test('the raw binary recognises itself and mise can re-run its own path', () => {
  // trust --all starts mise again through the path of the running binary.
  const result = spawnSync('docker', ['run', '--rm', '--platform', 'linux/amd64', '--network', 'none',
    '--entrypoint', '/bin/bash', image, '-euc',
    'mkdir -p /root/.local/share /root/.config/mise /root/projects/app/sub; cp -a /opt/workspace-seed/mise-data /root/.local/share/mise; cp -a /opt/workspace-seed/home/.config/mise/. /root/.config/mise/; /usr/local/libexec/mise --version; cd /root/projects/app; printf "[env]\\nA = \\"1\\"\\n" > mise.toml; printf "[env]\\n_.file = \\".env.toml\\"\\n" > sub/mise.toml; echo "B = \\"2\\"" > sub/.env.toml; mise trust --all; cd sub; mise env'],
    { encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^2026\.12\.20 linux-x64/);
  assert.doesNotMatch(result.stderr, /could not trust|not a valid shim/);
  assert.match(result.stdout, /B=2/);
});
