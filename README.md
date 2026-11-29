# leb128-unsigned-tools

Encodes and decodes unsigned LEB128 variable-length integers as used by WebAssembly and DWARF.

```js
import { encodeUnsigned, decodeUnsigned } from './src/index.js';

const bytes = encodeUnsigned(624485);
// Uint8Array [ 0xe5, 0x8e, 0x26 ]

const { value, bytesRead } = decodeUnsigned(bytes);
// value === 624485, bytesRead === 3
```

## Why this exists

LEB128 is a compact encoding for integers where small values take few bytes. The awkward part is that the encoding has no fixed width: a decoder cannot know how many bytes to consume without reading them, and a malicious or corrupt stream can continue forever. This library makes that boundary explicit: `decodeUnsigned` returns both the decoded `value` and the number of `bytesRead`, and it throws when the input ends before a terminating byte or when the value would exceed `Number.MAX_SAFE_INTEGER`.

## The edge you will hit

JavaScript numbers cannot represent every 64-bit unsigned integer exactly. Rather than silently returning a rounded value, `encodeUnsigned` rejects inputs above `Number.MAX_SAFE_INTEGER`, and `decodeUnsigned` rejects byte sequences that would decode above it. If you need full 64-bit range, you will need a BigInt-based variant; this library deliberately stays in the `number` domain so that the common WebAssembly and DWARF cases are simple.

## API

- `encodeUnsigned(value: number): Uint8Array` — encodes a non-negative safe integer.
- `decodeUnsigned(bytes: Uint8Array | number[], offset = 0): { value: number, bytesRead: number }` — decodes starting at `offset`.
