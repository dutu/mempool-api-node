# TypeScript

TypeScript declarations are included in the published package. `MempoolClient` supports both the default and named export.

```ts
import MempoolDefault, {
  MempoolApiError,
  MempoolClient
} from 'mempool-api-node'
import type { MempoolClientOptions } from 'mempool-api-node'

const options: MempoolClientOptions = {
  url: 'http://127.0.0.1:3002',
  timeout: 10000,
  headers: { Authorization: 'Bearer token' }
}

const defaultClient: MempoolClient = new MempoolDefault(options)
const namedClient: MempoolClient = new MempoolClient(options)
```

## JSON response types

JSON methods use `unknown` for untyped results or array items because the client does not validate server response schemas. Supply the expected type when the schema is known:

```ts
interface Transaction {
  txid: string
  status: { confirmed: boolean }
}

const transaction = await defaultClient.getTransaction<Transaction>('txid')
const transactionId: string = transaction.txid
```

For object-returning methods, the generic parameter describes the complete response. For array-returning methods, it describes each array item:

```ts
const page = await defaultClient.getAddressTransactions<Transaction>('address')
const first: Transaction | undefined = page[0]

const fees = await defaultClient.getRecommendedFeesPrecise<Record<string, number>>()
const fastestFee: number | undefined = fees.fastestFee
```

The generic arguments affect only TypeScript. Runtime responses, including additional server fields, are returned unchanged.

Text and binary response types are fixed:

```ts
const height: string = await defaultClient.getTipHeight()
const hex: string = await defaultClient.getTransactionHex('txid')
const raw: ArrayBuffer = await defaultClient.getTransactionRaw('txid')
```

## Exported types

The package exports these additional types:

* `MempoolClientOptions`
* `MempoolHistoricalPriceOptions`
* `MempoolApiErrorOptions`

`MempoolClient` accepts a required options object with a `url` string and optional `timeout` and `headers` fields. `MempoolHistoricalPriceOptions` has optional `currency` and `timestamp` fields.

## Error handling

`MempoolApiError` types the runtime error raised for HTTP, transport, timeout and JSON parsing failures. Its context fields are optional because failures can occur before an HTTP response is received:

```ts
try {
  await defaultClient.getBlockHash(800000)
} catch (error) {
  if (error instanceof MempoolApiError) {
    const status: number | undefined = error.status
    const body: string | undefined = error.body
    const cause: unknown = error.cause
    console.error(status, body, cause)
  } else {
    throw error
  }
}
```

Invalid constructor options and method arguments throw or reject with the native `TypeError`. TypeScript checks catch many invalid call shapes at compile time, but the declarations do not add runtime validation.

See the [README](./README.md) for configuration and the complete API.
