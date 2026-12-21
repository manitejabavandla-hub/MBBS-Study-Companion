const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const code = readFileSync(__dirname+'/sw.js','utf8');

test('activation removes only obsolete shell caches before claiming clients', async () => {
  const handlers = {}, calls = [];
  let finishDelete;
  const deletion = new Promise(resolve => {finishDelete = resolve});
  const scope = 'https://example.org/repo/app/';
  vm.runInNewContext(code, {
    URL, self: {registration: {scope}, addEventListener: (name, fn) => handlers[name] = fn,
      clients: {claim: async () => {calls.push('claim')}}},
    caches: {
      delete: async key => {calls.push(key); await deletion; return true}
    }
  });
  let activation;
  handlers.activate({waitUntil: promise => {activation = promise}});
  assert.deepEqual(calls, ['mbbs-shell-v1','mbbs-shell-v2','mbbs-shell-v3','mbbs-shell-v4','mbbs-shell-v5']);
  finishDelete();
  await activation;
  assert.deepEqual(calls, ['mbbs-shell-v1','mbbs-shell-v2','mbbs-shell-v3','mbbs-shell-v4','mbbs-shell-v5','claim']);
});

test('offline fallback is limited to exact public shell GET requests', async () => {
  const handlers = {}, scope = 'https://example.org/repo/app/';
  const cached = {offline: true};
  vm.runInNewContext(code, {
    URL, Response, self: {registration: {scope}, addEventListener: (name, fn) => handlers[name] = fn},
    fetch: async () => {throw new Error('offline')},
    caches: {open: async key => {
      assert.equal(key, 'mbbs-shell-v6');
      return {match: async req => req.url === scope ? cached : undefined};
    }}
  });
  const dispatch = (url, method = 'GET') => {
    let response;
    handlers.fetch({request: {url, method}, respondWith: promise => {response = promise}});
    return response;
  };
  assert.equal(await dispatch(scope), cached);
  assert.equal((await dispatch(scope+'app.js')).type, 'error');
  for (const path of ['?token=example','api/private','sandbox/','../theory.html']) {
    assert.equal(dispatch(new URL(path,scope).href), undefined);
  }
  assert.equal(dispatch(scope,'POST'), undefined);
});
