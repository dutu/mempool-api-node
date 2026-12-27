import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import MempoolDefault, {
  MempoolApiError,
  MempoolClient
} from 'mempool-api-node'

test('exports the same MempoolClient constructor by default and by name', () => {
  assert.equal(MempoolDefault, MempoolClient)
  assert.equal(typeof MempoolApiError, 'function')
})

test('exposes all 61 documented Bitcoin REST endpoint methods', () => {
  const methods = Object.getOwnPropertyNames(MempoolClient.prototype)
    .filter((name) => name !== 'constructor')

  assert.equal(methods.length, 61)
})

test('publishes the runtime and declaration entry points without runtime dependencies', () => {
  const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))

  assert.equal(packageJson.version, '1.0.0')
  assert.equal(packageJson.engines.node, '>=22.13.0')
  assert.deepEqual(packageJson.files, ['src/'])
  assert.equal(packageJson.exports['.'].types, './src/index.d.ts')
  assert.equal(packageJson.exports['.'].default, './src/index.js')
  assert.equal(packageJson.dependencies, undefined)
})
