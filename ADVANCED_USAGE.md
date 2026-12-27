# Advanced usage

## HTTPS and private certificate authorities

The client uses Node.js native `fetch` for HTTP and HTTPS. HTTPS certificates are verified with Node's normal trust settings, and the URL protocol determines the transport.

For a server using a private certificate authority, start Node with the trusted CA certificate in PEM format:

```sh
NODE_EXTRA_CA_CERTS=/path/to/private-ca.pem node app.js
```

Set `NODE_EXTRA_CA_CERTS` before Node starts. The server certificate must match the hostname in the configured URL.

```js
import MempoolClient from 'mempool-api-node'

const client = new MempoolClient({
  url: 'https://bitcoin.example.com/api'
})

console.log(await client.getTipHeight())
```

TLS failures reject with `MempoolApiError`. The original fetch failure is available as `error.cause`, and Node's lower-level error can be available as `error.cause.cause`. The package has no dispatcher, proxy or mutual TLS option.

See [Node.js certificate configuration](https://nodejs.org/api/cli.html#node_extra_ca_certsfile) for environment-specific certificate trust.

## Custom headers and authentication

Headers are copied when the client is constructed. Header names are case-insensitive, and values are sent with every request.

```js
import MempoolClient from 'mempool-api-node'

const client = new MempoolClient({
  url: process.env.MEMPOOL_API_URL,
  headers: {
    Authorization: `Bearer ${process.env.MEMPOOL_API_TOKEN}`,
    'X-Request-Source': 'wallet-backend'
  }
})
```

For a reverse proxy using HTTP Basic Authentication, supply a base64-encoded credential:

```js
const authorization = `Basic ${Buffer.from(
  `${process.env.MEMPOOL_API_USER}:${process.env.MEMPOOL_API_PASSWORD}`
).toString('base64')}`

const client = new MempoolClient({
  url: process.env.MEMPOOL_API_URL,
  headers: { Authorization: authorization }
})
```

The client does not log configured headers. Credentials must still be supplied through secure application configuration and must not be committed to the repository.

## Address transaction pagination

`getAddressTransactions()` returns one mixed-confirmed-and-mempool page and accepts `afterTxid` as an `after_txid` query parameter. `getAddressTransactionsChain()` returns one confirmed-only page and accepts `afterTxid` as a path cursor.

```js
const address = 'your-bitcoin-address'
const firstPage = await client.getAddressTransactionsChain(address)
const lastTransaction = firstPage.at(-1)

const nextPage = lastTransaction === undefined
  ? []
  : await client.getAddressTransactionsChain(address, lastTransaction.txid)

const unconfirmed = await client.getAddressTransactionsMempool(address)
```

The confirmed endpoint normally returns up to 25 transactions per page. Each call makes one request; the caller decides when to stop paginating.

For mixed history, select the last transaction from the page and supply its transaction ID:

```js
const mixedPage = await client.getAddressTransactions(address)
const lastMixedTransaction = mixedPage.at(-1)

const olderMixedPage = lastMixedTransaction === undefined
  ? []
  : await client.getAddressTransactions(address, lastMixedTransaction.txid)
```

## Block transaction pagination

Block transaction page size and valid offsets depend on the server implementation. The client checks only that `startIndex` is a non-negative safe integer and forwards it unchanged; the server enforces page size and alignment rules. Compatible Esplora implementations commonly use 25-transaction pages and multiples of 25.

```js
const hash = await client.getBlockHash(800000)
const firstPage = await client.getBlockTransactions(hash)
const nextPage = await client.getBlockTransactions(hash, 25)

console.log(firstPage.length, nextPage.length)
```

## Transaction lookup and outspends

Transaction outspends expose how the server observes each output. The client does not calculate a transaction graph or decode Bitcoin data.

```js
const txid = 'your-transaction-id'
const transaction = await client.getTransaction(txid)
const status = await client.getTransactionStatus(txid)
const outspends = await client.getTransactionOutspends(txid)
const firstOutput = await client.getTransactionOutspend(txid, 0)

console.log(transaction, status, outspends, firstOutput)
```

## Historical queries

Historical and mining endpoints are Mempool `/v1` APIs. Available periods and required indexing depend on the server configuration.

```js
const price = await client.getHistoricalPrice({
  currency: 'EUR',
  timestamp: 1500000000
})
const hashrates = await client.getHashrate('1y')
const adjustments = await client.getDifficultyAdjustments('1y')
const blockFees = await client.getBlockFees('1m')

console.log(price, hashrates, adjustments, blockFees)
```

`getTransactionTimes()` accepts a non-empty array of transaction IDs and sends `txId[]` parameters in caller order:

```js
const times = await client.getTransactionTimes([
  'first-transaction-id',
  'second-transaction-id'
])
```

## Binary responses

Raw block and raw transaction methods return `ArrayBuffer`. No decoding or content conversion is performed.

```js
const rawTransaction = await client.getTransactionRaw('your-transaction-id')
const rawBlock = await client.getBlockRaw(await client.getTipHash())

const transactionBytes = new Uint8Array(rawTransaction)
const blockBytes = new Uint8Array(rawBlock)

console.log(transactionBytes.length, blockBytes.length)
```

## Broadcasting

`broadcastTransaction()` sends the supplied hex unchanged to `POST /tx` with `Content-Type: text/plain`. The client requires a non-empty string but does not decode or validate the transaction locally.

```js
const transactionId = await client.broadcastTransaction(rawTransactionHex)
console.log(transactionId)
```

Submission is irreversible. After a timeout or transport failure, the transaction may already have reached the server or network, so verify its status before retrying.

## Concurrent requests

Requests from one client run independently and may be started with `Promise.all`:

```js
const [height, hash, fees] = await Promise.all([
  client.getTipHeight(),
  client.getTipHash(),
  client.getRecommendedFees()
])
```

The client does not retry failed requests or cache responses.

See the [README](./README.md) for configuration, supported methods and error handling.
