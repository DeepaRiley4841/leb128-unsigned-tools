import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeUnsigned, decodeUnsigned } from '../src/index.js';

test('encodes zero as a single zero byte', () => {
  assert.deepEqual(Array.from(encodeUnsigned(0)), [0x00]);
});

test('encodes small values in one byte', () => {
  assert.deepEqual(Array.from(encodeUnsigned(1)), [0x01]);
  assert.deepEqual(Array.from(encodeUnsigned(127)), [0x7f]);
});

test('encodes values that need continuation bytes', () => {
  assert.deepEqual(Array.from(encodeUnsigned(128)), [0x80, 0x01]);
  assert.deepEqual(Array.from(encodeUnsigned(624485)), [0xe5, 0x8e, 0x26]);
});

test('encodes the largest safe integer', () => {
  const encoded = encodeUnsigned(Number.MAX_SAFE_INTEGER);
  assert.equal(encoded.length, 8);
  assert.equal(encoded[encoded.length - 1], 0x0f);
});

test('decodes a single byte', () => {
  assert.deepEqual(decodeUnsigned(Uint8Array.from([0x00])), { value: 0, bytesRead: 1 });
  assert.deepEqual(decodeUnsigned(Uint8Array.from([0x7f])), { value: 127, bytesRead: 1 });
});

test('decodes a multi-byte value', () => {
  assert.deepEqual(decodeUnsigned(Uint8Array.from([0x80, 0x01])), { value: 128, bytesRead: 2 });
  assert.deepEqual(decodeUnsigned(Uint8Array.from([0xe5, 0x8e, 0x26])), {
    value: 624485,
    bytesRead: 3,
  });
});

test('round-trips a range of values', () => {
  const values = [0, 1, 2, 63, 64, 127, 128, 129, 255, 256, 16383, 16384, 624485, 2 ** 31, 2 ** 32, 2 ** 53 - 1];
  for (const value of values) {
    const encoded = encodeUnsigned(value);
    const decoded = decodeUnsigned(encoded);
    assert.equal(decoded.value, value);
    assert.equal(decoded.bytesRead, encoded.length);
  }
});

test('decodes with a non-zero offset', () => {
  const bytes = Uint8Array.from([0xff, 0x80, 0x01, 0xff]);
  const decoded = decodeUnsigned(bytes, 1);
  assert.equal(decoded.value, 128);
  assert.equal(decoded.bytesRead, 2);
});

test('accepts a plain array of bytes', () => {
  assert.deepEqual(decodeUnsigned([0x80, 0x01]), { value: 128, bytesRead: 2 });
});

test('rejects negative encode input', () => {
  assert.throws(() => encodeUnsigned(-1), RangeError);
});

test('rejects non-integer encode input', () => {
  assert.throws(() => encodeUnsigned(1.5), TypeError);
  assert.throws(() => encodeUnsigned('1'), TypeError);
});

test('rejects encode input above the safe integer range', () => {
  assert.throws(() => encodeUnsigned(Number.MAX_SAFE_INTEGER + 1), RangeError);
});

test('rejects truncated decode input', () => {
  assert.throws(() => decodeUnsigned(Uint8Array.from([0x80])), RangeError);
});

test('rejects decode input that overflows the safe integer range', () => {
  const bytes = Uint8Array.from([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x7f]);
  assert.throws(() => decodeUnsigned(bytes), RangeError);
});

test('rejects a bad decode offset', () => {
  assert.throws(() => decodeUnsigned(Uint8Array.from([0x00]), 2), RangeError);
  assert.throws(() => decodeUnsigned(Uint8Array.from([0x00]), -1), RangeError);
  assert.throws(() => decodeUnsigned(Uint8Array.from([0x00]), 0.5), RangeError);
});

test('rejects a non-byte value in decode input', () => {
  assert.throws(() => decodeUnsigned([256]), TypeError);
  assert.throws(() => decodeUnsigned([-1]), TypeError);
});
