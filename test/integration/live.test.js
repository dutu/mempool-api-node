import assert from 'node:assert/strict'
import test from 'node:test'
import { MempoolApiError, MempoolClient } from 'mempool-api-node'

// Every call in this suite uses implemented GET methods and leaves server state unchanged.
test('live Mempool HTTP API integration', {
  skip: process.env.MEMPOOL_API_URL === undefined && 'Set MEMPOOL_API_URL to run live integration tests',
  timeout: 60000
}, async (context) => {
  const client = new MempoolClient({
    url: process.env.MEMPOOL_API_URL,
    timeout: 10000
  })

  await context.test('reads tip and block data through the Esplora-compatible API', async () => {
    const [height, hash] = await Promise.all([
      client.getTipHeight(),
      client.getTipHash()
    ])

    assert.match(height, /^\d+$/u)
    assert.match(hash, /^[0-9a-f]{64}$/u)

    const block = await client.getBlock(hash)
    const status = await client.getBlockStatus(hash)

    assert.equal(block.id, hash)
    assert.ok(Number.isSafeInteger(block.height))
    assert.equal(status.in_best_chain, true)
  })

  await context.test('reads extended Mempool API data when the server supports it', async (context) => {
    let fees

    try {
      fees = await client.getRecommendedFees()
    } catch (error) {
      if (error instanceof MempoolApiError && (error.status === 404 || error.status === 405)) {
        context.skip('Server does not expose the Mempool extended /v1 API')
        return
      }
      throw error
    }

    for (const name of ['fastestFee', 'halfHourFee', 'hourFee', 'economyFee', 'minimumFee']) {
      assert.equal(typeof fees[name], 'number')
    }
  })
})
