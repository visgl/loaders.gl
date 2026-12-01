// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** Writes a protobuf varint. */
function encodeVarint(value: number): number[] {
  let remainder = BigInt.asUintN(64, BigInt(value));
  const bytes: number[] = [];
  while (remainder >= 128n) {
    bytes.push(Number(remainder % 128n) + 128);
    remainder /= 128n;
  }
  bytes.push(Number(remainder));
  return bytes;
}

/** Writes a protobuf varint field. */
export function encodeInteger(field: number, value: number): number[] {
  return [...encodeVarint(field * 8), ...encodeVarint(value)];
}

/** Writes a nested protobuf message field. */
export function encodeMessage(field: number, ...fields: number[][]): number[] {
  const bytes = fields.flat();
  return [...encodeVarint(field * 8 + 2), ...encodeVarint(bytes.length), ...bytes];
}

/** Writes a UTF-8 string field. */
export function encodeString(field: number, value: string): number[] {
  return encodeMessage(field, [...new TextEncoder().encode(value)]);
}

/** Writes a little-endian protobuf float field. */
export function encodeFloat(field: number, value: number): number[] {
  const payload = new ArrayBuffer(4);
  new DataView(payload).setFloat32(0, value, true);
  return [...encodeVarint(field * 8 + 5), ...new Uint8Array(payload)];
}

/** Writes a GTFS Realtime `FeedMessage` with version 2.0, extra header fields and entities. */
export function encodeFeed(headerFields: number[][], ...entities: number[][]): Uint8Array {
  return Uint8Array.from([
    ...encodeMessage(1, encodeString(1, '2.0'), ...headerFields),
    ...entities.flat()
  ]);
}
