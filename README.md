# mempool-api-node

[![Tests](https://github.com/dutu/mempool-api-node/actions/workflows/nodejs-ci.yml/badge.svg)](https://github.com/dutu/mempool-api-node/actions/workflows/nodejs-ci.yml)

**mempool-api-node** is a lightweight Node.js client for the Bitcoin REST API served by Mempool, `mempool/electrs` and compatible Esplora servers. It uses native `fetch`, preserves server responses and has no runtime dependencies.

The client is intentionally thin: JSON fields and values are returned unchanged, text is returned as received and raw block or transaction endpoints return `ArrayBuffer`. Bitcoin validation, transaction analysis, pagination, retries and caching belong in the calling application.

## Contents

* [Requirements](#requirements)
* [Installation](#installation)
* [Quick start](#quick-start)
* [Constructor configuration](#constructor-configuration)
* [Public API](#public-api)
* [Response types and errors](#response-types-and-errors)
* [Backend compatibility](#backend-compatibility)
* [Release notes](#release-notes)
* [Documentation](#documentation)
* [License](#license)

## Requirements

Node.js 22.13.0 or later is required. The package uses native ES modules and has no build step.

## Installation

```sh
npm install mempool-api-node
```

Use a `.mjs` file or set `"type": "module"` in your application's `package.json`.

## Quick start

The package exports `MempoolClient` as both the default and a named export. Set `MEMPOOL_API_URL` to the server's HTTP API base URL, for example `https://mempool.space/api` or `http://127.0.0.1:3002` for a local Esplora-compatible API listening on that port. The client preserves the supplied path prefix and does not add `/api` automatically.

```js
import MempoolClient from 'mempool-api-node'

const client = new MempoolClient({
  url: process.env.MEMPOOL_API_URL
})

const height = await client.getTipHeight()
const hash = await client.getTipHash()
const block = await client.getBlock(hash)

console.log(height, hash, block)
```

## Constructor configuration

`new MempoolClient(options)` accepts one options object:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | string | Required | Root HTTP or HTTPS API URL, including any port and reverse-proxy path prefix. URL credentials, query strings and fragments are rejected. |
| `timeout` | integer | `10000` | Request timeout in milliseconds (1 to 2147483647), including response body reading. |
| `headers` | object | `{}` | Additional headers with string values. Names are case-insensitive. `Accept: application/json` is added unless supplied by the caller. |

Connection settings are copied when the client is constructed and cannot be changed afterward.

```js
const client = new MempoolClient({
  url: 'https://mempool.example.com/api/',
  timeout: 20000,
  headers: {
    Authorization: `Bearer ${process.env.MEMPOOL_API_TOKEN}`
  }
})
```

See [ADVANCED_USAGE.md](https://github.com/dutu/mempool-api-node/blob/master/ADVANCED_USAGE.md) for authentication, private certificate authorities, pagination, transaction lookup, binary responses and other examples.

## Public API

The client implements 61 documented Bitcoin REST methods. All methods return Promises and execute independently; one slow request does not queue other requests.

The **Server support** column distinguishes base Esplora-compatible routes from routes that require the extended Mempool backend. Required string arguments must be non-empty, and dynamic path segments are URL-encoded. Numeric heights, timestamps, counts, indices and output positions must be non-negative safe integers. For optional arguments without a default value, only `undefined` omits the corresponding path segment or query parameter. The server validates Bitcoin-specific formats and endpoint-specific limits.

### General

| Method | Official endpoint documentation | Server support | Response |
| --- | --- | --- | --- |
| `getDifficultyAdjustment()` | [GET Difficulty Adjustment](https://mempool.space/docs/api/rest#get-difficulty-adjustment) | Mempool `/v1` | JSON |
| `getPrices()` | [GET Price](https://mempool.space/docs/api/rest#get-price) | Mempool `/v1` | JSON |
| `getHistoricalPrice(options?)` | [GET Historical Price](https://mempool.space/docs/api/rest#get-historical-price) | Mempool `/v1` | JSON |

`getHistoricalPrice()` accepts optional `currency` and `timestamp` fields.

### Addresses

| Method | Official endpoint documentation | Server support | Response |
| --- | --- | --- | --- |
| `getAddress(address)` | [GET Address](https://mempool.space/docs/api/rest#get-address) | Base | JSON |
| `getAddressTransactions(address, afterTxid?)` | [GET Address Transactions](https://mempool.space/docs/api/rest#get-address-transactions) | Base | JSON array |
| `getAddressUtxos(address)` | [GET Address UTXO](https://mempool.space/docs/api/rest#get-address-utxo) | Base | JSON array |
| `getAddressTransactionsChain(address, afterTxid?)` | [GET Address Transactions Chain](https://mempool.space/docs/api/rest#get-address-transactions-chain) | Base | JSON array |
| `getAddressTransactionsMempool(address)` | [GET Address Transactions Mempool](https://mempool.space/docs/api/rest#get-address-transactions-mempool) | Base | JSON array |
| `validateAddress(address)` | [GET Address Validation](https://mempool.space/docs/api/rest#get-address-validate) | Mempool `/v1` | JSON |

### Blocks

| Method | Official endpoint documentation | Server support | Response |
| --- | --- | --- | --- |
| `getBlock(hash)` | [GET Block](https://mempool.space/docs/api/rest#get-block) | Base | JSON |
| `getBlockStatus(hash)` | [GET Block Status](https://mempool.space/docs/api/rest#get-block-status) | Base | JSON |
| `getBlockTransactions(hash, startIndex?)` | [GET Block Transactions](https://mempool.space/docs/api/rest#get-block-transactions) | Base | JSON array |
| `getBlockHash(height)` | [GET Block Height](https://mempool.space/docs/api/rest#get-block-height) | Base | String |
| `getTipHeight()` | [GET Block Tip Height](https://mempool.space/docs/api/rest#get-block-tip-height) | Base | String |
| `getTipHash()` | [GET Block Tip Hash](https://mempool.space/docs/api/rest#get-block-tip-hash) | Base | String |
| `getBlockV1(hash)` | [GET Block (v1)](https://mempool.space/docs/api/rest#get-block-v1) | Mempool `/v1` | JSON |
| `getBlockHeader(hash)` | [GET Block Header](https://mempool.space/docs/api/rest#get-block-header) | Base | String |
| `getBlockTimestamp(timestamp)` | [GET Block Timestamp](https://mempool.space/docs/api/rest#get-block-timestamp) | Mempool `/v1` | JSON |
| `getBlockRaw(hash)` | [GET Block Raw](https://mempool.space/docs/api/rest#get-block-raw) | Base | ArrayBuffer |
| `getBlockTransactionId(hash, index)` | [GET Block Transaction ID](https://mempool.space/docs/api/rest#get-block-transaction-id) | Base | String |
| `getBlockTransactionIds(hash)` | [GET Block Transaction IDs](https://mempool.space/docs/api/rest#get-block-transaction-ids) | Base | JSON array |
| `getBlocks(startHeight?)` | [GET Blocks](https://mempool.space/docs/api/rest#get-blocks) | Base | JSON array |
| `getBlocksV1(startHeight?)` | [GET Blocks (v1)](https://mempool.space/docs/api/rest#get-blocks-v1) | Mempool `/v1` | JSON array |
| `getBlocksBulk(minHeight, maxHeight?)` | [GET Blocks (Bulk)](https://mempool.space/docs/api/rest#get-blocks-bulk) | Mempool `/v1` | JSON array |

### Mining

| Method | Official endpoint documentation | Server support | Response |
| --- | --- | --- | --- |
| `getMiningPools(timePeriod?)` | [GET Mining Pools](https://mempool.space/docs/api/rest#get-mining-pools) | Mempool `/v1` | JSON |
| `getMiningPool(slug)` | [GET Mining Pool](https://mempool.space/docs/api/rest#get-mining-pool) | Mempool `/v1` | JSON |
| `getMiningPoolHashrates(timePeriod?)` | [GET Mining Pool Hashrates](https://mempool.space/docs/api/rest#get-mining-pool-hashrates) | Mempool `/v1` | JSON array |
| `getMiningPoolHashrate(slug)` | [GET Mining Pool Hashrate](https://mempool.space/docs/api/rest#get-mining-pool-hashrate) | Mempool `/v1` | JSON array |
| `getMiningPoolBlocks(slug, blockHeight?)` | [GET Mining Pool Blocks](https://mempool.space/docs/api/rest#get-mining-pool-blocks) | Mempool `/v1` | JSON array |
| `getHashrate(timePeriod?)` | [GET Hashrate](https://mempool.space/docs/api/rest#get-hashrate) | Mempool `/v1` | JSON |
| `getDifficultyAdjustments(interval?)` | [GET Difficulty Adjustments](https://mempool.space/docs/api/rest#get-difficulty-adjustments) | Mempool `/v1` | JSON array |
| `getRewardStats(blockCount)` | [GET Reward Stats](https://mempool.space/docs/api/rest#get-reward-stats) | Mempool `/v1` | JSON |
| `getBlockFees(timePeriod)` | [GET Block Fees](https://mempool.space/docs/api/rest#get-block-fees) | Mempool `/v1` | JSON array |
| `getBlockRewards(timePeriod)` | [GET Block Rewards](https://mempool.space/docs/api/rest#get-block-rewards) | Mempool `/v1` | JSON array |
| `getBlockFeeRates(timePeriod)` | [GET Block Feerates](https://mempool.space/docs/api/rest#get-block-feerates) | Mempool `/v1` | JSON array |
| `getBlockFeeRatesPrecise(timePeriod)` | [GET Block Feerates (Precise)](https://mempool.space/docs/api/rest#get-block-feerates-precise) | Mempool `/v1` | JSON array |
| `getBlockSizesWeights(timePeriod)` | [GET Block Sizes and Weights](https://mempool.space/docs/api/rest#get-sizes-weights) | Mempool `/v1` | JSON |
| `getBlockPredictions(timePeriod)` | [GET Block Predictions](https://mempool.space/docs/api/rest#get-block-predictions) | Mempool `/v1` | JSON array |
| `getBlockAuditScore(hash)` | [GET Block Audit Score](https://mempool.space/docs/api/rest#get-block-audit-score) | Mempool `/v1` | JSON |
| `getBlocksAuditScores(startHeight?)` | [GET Blocks Audit Scores](https://mempool.space/docs/api/rest#get-blocks-audit-scores) | Mempool `/v1` | JSON array |
| `getBlockAuditSummary(hash)` | [GET Block Audit Summary](https://mempool.space/docs/api/rest#get-block-audit-summary) | Mempool `/v1` | JSON |

`getMiningPoolHashrates()` and `getHashrate()` default to `'all'` when `timePeriod` is omitted, requesting the full available history.

### Fees

| Method | Official endpoint documentation | Server support | Response |
| --- | --- | --- | --- |
| `getMempoolBlocksFees()` | [GET Mempool Blocks Fees](https://mempool.space/docs/api/rest#get-mempool-blocks-fees) | Mempool `/v1` | JSON array |
| `getRecommendedFees()` | [GET Recommended Fees](https://mempool.space/docs/api/rest#get-recommended-fees) | Mempool `/v1` | JSON |
| `getRecommendedFeesPrecise()` | [GET Recommended Fees (Precise)](https://mempool.space/docs/api/rest#get-recommended-fees-precise) | Mempool `/v1` | JSON |

Recommended fee rates are expressed in satoshis per virtual byte (sat/vB). Use `getRecommendedFeesPrecise()` to retain fractional rates when the server supports it.

### Mempool

| Method | Official endpoint documentation | Server support | Response |
| --- | --- | --- | --- |
| `getMempool()` | [GET Mempool](https://mempool.space/docs/api/rest#get-mempool) | Base | JSON |
| `getMempoolTransactionIds()` | [GET Mempool Transaction IDs](https://mempool.space/docs/api/rest#get-mempool-transaction-ids) | Base | JSON array |
| `getMempoolRecent()` | [GET Mempool Recent](https://mempool.space/docs/api/rest#get-mempool-recent) | Base | JSON array |
| `getMempoolRbfTransactions()` | [GET Mempool RBF Transactions](https://mempool.space/docs/api/rest#get-mempool-rbf) | Mempool `/v1` | JSON array |
| `getMempoolFullRbfTransactions()` | [GET Mempool Full RBF Transactions](https://mempool.space/docs/api/rest#get-mempool-fullrbf) | Mempool `/v1` | JSON array |

### Transactions

| Method | Official endpoint documentation | Server support | Response |
| --- | --- | --- | --- |
| `getTransaction(txid)` | [GET Transaction](https://mempool.space/docs/api/rest#get-transaction) | Base | JSON |
| `getTransactionStatus(txid)` | [GET Transaction Status](https://mempool.space/docs/api/rest#get-transaction-status) | Base | JSON |
| `getTransactionHex(txid)` | [GET Transaction Hex](https://mempool.space/docs/api/rest#get-transaction-hex) | Base | String |
| `getTransactionOutspends(txid)` | [GET Transaction Outspends](https://mempool.space/docs/api/rest#get-transaction-outspends) | Base | JSON array |
| `getTransactionOutspend(txid, vout)` | [GET Transaction Outspend](https://mempool.space/docs/api/rest#get-transaction-outspend) | Base | JSON |
| `broadcastTransaction(hex)` | [POST Transaction](https://mempool.space/docs/api/rest#post-transaction) | Base | String |
| `getTransactionCpfp(txid)` | [GET Children Pay for Parent](https://mempool.space/docs/api/rest#get-cpfp) | Mempool `/v1` | JSON |
| `getTransactionMerkleblockProof(txid)` | [GET Transaction Merkleblock Proof](https://mempool.space/docs/api/rest#get-transaction-merkleblock-proof) | Base | String |
| `getTransactionMerkleProof(txid)` | [GET Transaction Merkle Proof](https://mempool.space/docs/api/rest#get-transaction-merkle-proof) | Base | JSON |
| `getTransactionRaw(txid)` | [GET Transaction Raw](https://mempool.space/docs/api/rest#get-transaction-raw) | Base | ArrayBuffer |
| `getTransactionRbfTimeline(txid)` | [GET Transaction RBF Timeline](https://mempool.space/docs/api/rest#get-transaction-rbf-timeline) | Mempool `/v1` | JSON |
| `getTransactionTimes(txids)` | [GET Transaction Times](https://mempool.space/docs/api/rest#get-transaction-times) | Mempool `/v1` | JSON array |

`broadcastTransaction()` sends raw transaction hex to `POST /tx` with `Content-Type: text/plain`. This overrides any configured `Content-Type` for that request. Integration tests never call this method.

## Response types and errors

JSON responses are parsed without schema validation. Text responses, including tip height and transaction hex, are returned exactly as received. Raw block and transaction methods return an `ArrayBuffer` containing the unchanged response bytes.

Requests execute concurrently and independently. The client does not paginate, retry failed requests, cache responses or follow HTTP redirects. A redirect is reported as an HTTP error.

The constructor validates its options synchronously. Request methods validate arguments and reject their Promises for invalid input or transport failures.

| Error | Cause | Available details |
| --- | --- | --- |
| `TypeError` | Invalid constructor option or method argument | `message`, and `cause` when available |
| `MempoolApiError` | Non-2xx HTTP response, including an unfollowed redirect | `status`, `statusText`, `method`, `url` and unparsed `body` |
| `MempoolApiError` | Timeout, connection, DNS, TLS or body-read failure | `method`, `url` and the original `cause`; HTTP details when headers were received |
| `MempoolApiError` | Invalid or empty JSON from a JSON endpoint | `method`, `url`, `status`, `statusText`, unparsed `body` and parsing `cause` |

Request URLs and error bodies may contain addresses, transaction IDs or other application data. Avoid logging sensitive error context in production.

```js
import MempoolClient, { MempoolApiError } from 'mempool-api-node'

const client = new MempoolClient({ url: 'http://127.0.0.1:3002' })

try {
  await client.getTransaction('transaction-id')
} catch (error) {
  if (error instanceof MempoolApiError) {
    console.error(error.status, error.method, error.url, error.cause)
  } else {
    throw error
  }
}
```

## Backend compatibility

Methods marked **Base** work with Mempool, `mempool/electrs` and compatible Esplora servers where the endpoint is implemented. Pagination and optional query parameters may vary; use `getAddressTransactionsChain()` for portable confirmed-history pagination.

Methods marked **Mempool `/v1`** require Mempool's backend and may also depend on database indexing, feature configuration or the selected Bitcoin network.

Lightning, Accelerator, Liquid-specific and WebSocket APIs are outside the scope of this package.

## Release notes

See [GitHub Releases](https://github.com/dutu/mempool-api-node/releases) for notable changes and migration notes. A separate changelog is not maintained.

## Documentation

* [Advanced usage](https://github.com/dutu/mempool-api-node/blob/master/ADVANCED_USAGE.md)
* [TypeScript declarations](https://github.com/dutu/mempool-api-node/blob/master/TYPESCRIPT.md)
* [Development and testing](https://github.com/dutu/mempool-api-node/blob/master/DEVELOPMENT.md)
* [Official Mempool REST API documentation](https://mempool.space/docs/api/rest)

## License

[MIT](./LICENSE)
