const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;

/**
 * Encodes a non-negative integer as unsigned LEB128.
 *
 * The input must be a non-negative safe integer. Values above
 * Number.MAX_SAFE_INTEGER cannot be represented exactly and are rejected
 * rather than silently truncated.
 *
 * @param {number} value
 * @returns {Uint8Array}
 */
export function encodeUnsigned(value) {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError('encodeUnsigned expects an integer');
  }
  if (value < 0) {
    throw new RangeError('encodeUnsigned expects a non-negative integer');
  }
  if (value > MAX_SAFE_INTEGER) {
    throw new RangeError('encodeUnsigned expects a safe integer');
  }

  const out = [];
  let remaining = value;
  do {
    let byte = remaining % 128;
    remaining = Math.floor(remaining / 128);
    if (remaining > 0) {
      byte |= 0x80;
    }
    out.push(byte);
  } while (remaining > 0);

  return Uint8Array.from(out);
}

/**
 * Decodes an unsigned LEB128 integer from a byte array.
 *
 * @param {Uint8Array|number[]} bytes
 * @param {number} [offset=0]
 * @returns {{value: number, bytesRead: number}}
 */
export function decodeUnsigned(bytes, offset = 0) {
  if (!Array.isArray(bytes) && !(bytes instanceof Uint8Array)) {
    throw new TypeError('decodeUnsigned expects an array or Uint8Array');
  }
  if (!Number.isInteger(offset) || offset < 0 || offset > bytes.length) {
    throw new RangeError('decodeUnsigned offset is out of range');
  }

  let result = 0;
  let shift = 0;
  let index = offset;

  while (index < bytes.length) {
    const byte = bytes[index];
    if (!Number.isInteger(byte) || byte < 0 || byte > 255) {
      throw new TypeError('decodeUnsigned encountered a non-byte value');
    }

    const lowBits = byte & 0x7f;
    // Multiplying by 128^shift directly would lose precision once the result
    // exceeds Number.MAX_SAFE_INTEGER, so reject before that can happen.
    if (shift > 49) {
      throw new RangeError('decodeUnsigned value exceeds safe integer range');
    }

    result += lowBits * Math.pow(2, shift);
    if (result > MAX_SAFE_INTEGER) {
      throw new RangeError('decodeUnsigned value exceeds safe integer range');
    }

    index += 1;
    if ((byte & 0x80) === 0) {
      return { value: result, bytesRead: index - offset };
    }

    shift += 7;
  }

  throw new RangeError('decodeUnsigned reached end of input before terminator');
}
