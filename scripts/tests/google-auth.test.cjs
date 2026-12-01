const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const code = ts.transpileModule(fs.readFileSync(path.resolve(__dirname,
  '../../src/features/auth/hooks/useGoogleAuth.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

function setup({ platform = 'android', environment = 'standalone', clientId = 'web-client',
  response = { type: 'success', data: { idToken: 'id-token' } }, nativeError, missingModule = false,
  rememberedToken = null, signOutError, signOutPending,
  onSuccess = async () => {} } = {}) {
  const calls = [];
  const sdk = {
    GoogleSignin: {
      configure: options => calls.push(['configure', options]),
      hasPlayServices: async () => calls.push(['playServices']),
      signOut: async () => {
        calls.push(['signOut']);
        if (signOutError) throw signOutError;
        if (signOutPending) await signOutPending;
        rememberedToken = null;
      },
      signIn: async () => {
        calls.push(['signIn']);
        if (nativeError) throw nativeError;
        return rememberedToken ? { type: 'success', data: { idToken: rememberedToken } } : response;
      },
    },
    isSuccessResponse: result => result.type === 'success',
    statusCodes: { SIGN_IN_CANCELLED: 'cancelled', PLAY_SERVICES_NOT_AVAILABLE: 'play-services' },
  };
  const mocks = {
    '@/config/env': { ENV: { GOOGLE_WEB_CLIENT_ID: clientId } },
    'expo': { isRunningInExpoGo: () => environment === 'expoGo' },
    'react-native': { Platform: { OS: platform } },
    'react-i18next': { useTranslation: () => ({ t: key => key }) },
  };
  const exports = {};
  vm.runInNewContext(code, { exports, Error, require: id => {
    if (id === '@react-native-google-signin/google-signin') {
      calls.push(['import']);
      if (missingModule) throw new Error('missing native module');
      return sdk;
    }
    if (id in mocks) return mocks[id];
    throw new Error(`Unexpected module: ${id}`);
  } });
  return { auth: exports.useGoogleAuth(onSuccess), calls };
}

test('native Google sign-in passes the ID token and awaits backend/session completion', async () => {
  let complete;
  const pending = new Promise(resolve => { complete = resolve; });
  const tokens = [];
  const { auth, calls } = setup({ onSuccess: async token => { tokens.push(token); await pending; } });
  let finished = false;
  const prompt = auth.promptAsync().then(() => { finished = true; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(finished, false);
  assert.deepEqual(tokens, ['id-token']);
  assert.equal(calls[1][1].webClientId, 'web-client');
  complete();
  await prompt;
  assert.equal(finished, true);
});

test('unsupported runtime or missing configuration never imports the native module', async () => {
  for (const options of [{ environment: 'expoGo' }, { platform: 'web', clientId: '  ' }, { clientId: '  ' }]) {
    const { auth, calls } = setup(options);
    assert.equal(auth.request, false);
    assert.ok(auth.unavailableReason);
    await assert.rejects(auth.promptAsync());
    assert.deepEqual(calls, []);
  }
});

test('web forwards GIS credential to the shared session callback without importing native SDK', async () => {
  const tokens = [];
  const { auth, calls } = setup({ platform: 'web', environment: 'expoGo', onSuccess: token => { tokens.push(token); } });
  assert.equal(auth.request, true);
  await auth.promptAsync('web-google-id-token');
  assert.deepEqual(tokens, ['web-google-id-token']);
  assert.deepEqual(calls, []);
});

test('web refuses missing credentials and propagates backend errors', async () => {
  let called = false;
  const { auth } = setup({ platform: 'web', onSuccess: () => { called = true; } });
  await assert.rejects(auth.promptAsync(), /Google không trả về/);
  await assert.rejects(auth.promptAsync('   '), /Google không trả về/);
  assert.equal(called, false);
  const error = new Error('backend rejected token');
  const failed = setup({ platform: 'web', onSuccess: () => { throw error; } });
  await assert.rejects(failed.auth.promptAsync('token'), candidate => candidate === error);
});

test('custom development builds can use the native SDK', async () => {
  const { auth } = setup({ environment: 'developmentClient' });
  assert.equal(auth.request, true);
  await auth.promptAsync();
});

test('account picker cancellation is silent and never authenticates with backend', async () => {
  for (const options of [{ response: { type: 'cancelled' } }, { nativeError: { code: 'cancelled' } }]) {
    let authenticated = false;
    const { auth } = setup({ ...options, onSuccess: () => { authenticated = true; } });
    await auth.promptAsync();
    assert.equal(authenticated, false);
  }
});

test('native errors and missing ID tokens produce actionable errors', async () => {
  for (const [options, expected] of [
    [{ nativeError: { code: 10 } }, /OAuth Client ID/],
    [{ nativeError: { code: 'play-services' } }, /Google Play/],
    [{ nativeError: { code: 'network' } }, /Không thể mở/],
    [{ missingModule: true }, /bản build mới/],
    [{ response: { type: 'success', data: { idToken: null } } }, /Web Client ID/],
  ]) {
    const { auth } = setup(options);
    await assert.rejects(auth.promptAsync(), expected);
  }
});

test('backend errors propagate without being replaced by a native SDK error', async () => {
  const error = new Error('backend failed');
  const { auth } = setup({ onSuccess: async () => { throw error; } });
  await assert.rejects(auth.promptAsync(), candidate => candidate === error);
});

test('explicit Google login clears remembered account and passes the newly selected account to backend', async () => {
  const tokens = [];
  const { auth, calls } = setup({ rememberedToken: 'old-account-token',
    response: { type: 'success', data: { idToken: 'new-account-token' } },
    onSuccess: token => { tokens.push(token); } });
  await auth.promptAsync();
  assert.deepEqual(tokens, ['new-account-token']);
  assert.deepEqual(calls.map(call => call[0]), ['import', 'configure', 'playServices', 'signOut', 'signIn']);
});

test('account picker waits for native sign-out to complete', async () => {
  let complete;
  const signOutPending = new Promise(resolve => { complete = resolve; });
  const { auth, calls } = setup({ signOutPending });
  const pending = auth.promptAsync();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(calls.some(call => call[0] === 'signOut'));
  assert.equal(calls.some(call => call[0] === 'signIn'), false);
  complete();
  await pending;
  assert.equal(calls.at(-1)[0], 'signIn');
});

test('failed account reset never silently reuses the remembered account', async () => {
  let authenticated = false;
  const { auth, calls } = setup({ rememberedToken: 'old-account-token', signOutError: new Error('reset failed'),
    onSuccess: () => { authenticated = true; } });
  await assert.rejects(auth.promptAsync(), /Không thể mở đăng nhập Google/);
  assert.equal(calls.some(call => call[0] === 'signIn'), false);
  assert.equal(authenticated, false);
});

test('cancelled account selection remains unauthenticated and resets again on retry', async () => {
  let authenticated = false;
  const { auth, calls } = setup({ response: { type: 'cancelled' }, onSuccess: () => { authenticated = true; } });
  await auth.promptAsync();
  await auth.promptAsync();
  assert.equal(calls.filter(call => call[0] === 'signOut').length, 2);
  assert.equal(calls.filter(call => call[0] === 'signIn').length, 2);
  assert.equal(authenticated, false);
});
