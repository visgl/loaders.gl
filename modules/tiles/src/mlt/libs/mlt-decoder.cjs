// SPDX-License-Identifier: MIT
// Generated from @maplibre/mlt (MIT) for loaders.gl browser bundling.
// Source: https://github.com/maplibre/mlt

var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../node_modules/@maplibre/mlt/dist/index.mjs
var index_exports = {};
__export(index_exports, {
  FeatureTable: () => FeatureTable,
  GEOMETRY_TYPE: () => GEOMETRY_TYPE,
  GeometryVector: () => GeometryVector,
  GpuVector: () => GpuVector,
  decodeTile: () => decodeTile,
  encodeTile: () => encodeTile
});
module.exports = __toCommonJS(index_exports);

// ../../node_modules/@mapbox/point-geometry/index.js
function Point(x, y) {
  this.x = x;
  this.y = y;
}
Point.prototype = {
  /**
   * Clone this point, returning a new point that can be modified
   * without affecting the old one.
   * @return {Point} the clone
   */
  clone() {
    return new Point(this.x, this.y);
  },
  /**
   * Add this point's x & y coordinates to another point,
   * yielding a new point.
   * @param {Point} p the other point
   * @return {Point} output point
   */
  add(p) {
    return this.clone()._add(p);
  },
  /**
   * Subtract this point's x & y coordinates to from point,
   * yielding a new point.
   * @param {Point} p the other point
   * @return {Point} output point
   */
  sub(p) {
    return this.clone()._sub(p);
  },
  /**
   * Multiply this point's x & y coordinates by point,
   * yielding a new point.
   * @param {Point} p the other point
   * @return {Point} output point
   */
  multByPoint(p) {
    return this.clone()._multByPoint(p);
  },
  /**
   * Divide this point's x & y coordinates by point,
   * yielding a new point.
   * @param {Point} p the other point
   * @return {Point} output point
   */
  divByPoint(p) {
    return this.clone()._divByPoint(p);
  },
  /**
   * Multiply this point's x & y coordinates by a factor,
   * yielding a new point.
   * @param {number} k factor
   * @return {Point} output point
   */
  mult(k) {
    return this.clone()._mult(k);
  },
  /**
   * Divide this point's x & y coordinates by a factor,
   * yielding a new point.
   * @param {number} k factor
   * @return {Point} output point
   */
  div(k) {
    return this.clone()._div(k);
  },
  /**
   * Rotate this point around the 0, 0 origin by an angle a,
   * given in radians
   * @param {number} a angle to rotate around, in radians
   * @return {Point} output point
   */
  rotate(a) {
    return this.clone()._rotate(a);
  },
  /**
   * Rotate this point around p point by an angle a,
   * given in radians
   * @param {number} a angle to rotate around, in radians
   * @param {Point} p Point to rotate around
   * @return {Point} output point
   */
  rotateAround(a, p) {
    return this.clone()._rotateAround(a, p);
  },
  /**
   * Multiply this point by a 4x1 transformation matrix
   * @param {[number, number, number, number]} m transformation matrix
   * @return {Point} output point
   */
  matMult(m) {
    return this.clone()._matMult(m);
  },
  /**
   * Calculate this point but as a unit vector from 0, 0, meaning
   * that the distance from the resulting point to the 0, 0
   * coordinate will be equal to 1 and the angle from the resulting
   * point to the 0, 0 coordinate will be the same as before.
   * @return {Point} unit vector point
   */
  unit() {
    return this.clone()._unit();
  },
  /**
   * Compute a perpendicular point, where the new y coordinate
   * is the old x coordinate and the new x coordinate is the old y
   * coordinate multiplied by -1
   * @return {Point} perpendicular point
   */
  perp() {
    return this.clone()._perp();
  },
  /**
   * Return a version of this point with the x & y coordinates
   * rounded to integers.
   * @return {Point} rounded point
   */
  round() {
    return this.clone()._round();
  },
  /**
   * Return the magnitude of this point: this is the Euclidean
   * distance from the 0, 0 coordinate to this point's x and y
   * coordinates.
   * @return {number} magnitude
   */
  mag() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  },
  /**
   * Judge whether this point is equal to another point, returning
   * true or false.
   * @param {Point} other the other point
   * @return {boolean} whether the points are equal
   */
  equals(other) {
    return this.x === other.x && this.y === other.y;
  },
  /**
   * Calculate the distance from this point to another point
   * @param {Point} p the other point
   * @return {number} distance
   */
  dist(p) {
    return Math.sqrt(this.distSqr(p));
  },
  /**
   * Calculate the distance from this point to another point,
   * without the square root step. Useful if you're comparing
   * relative distances.
   * @param {Point} p the other point
   * @return {number} distance
   */
  distSqr(p) {
    const dx = p.x - this.x, dy = p.y - this.y;
    return dx * dx + dy * dy;
  },
  /**
   * Get the angle from the 0, 0 coordinate to this point, in radians
   * coordinates.
   * @return {number} angle
   */
  angle() {
    return Math.atan2(this.y, this.x);
  },
  /**
   * Get the angle from this point to another point, in radians
   * @param {Point} b the other point
   * @return {number} angle
   */
  angleTo(b) {
    return Math.atan2(this.y - b.y, this.x - b.x);
  },
  /**
   * Get the angle between this point and another point, in radians
   * @param {Point} b the other point
   * @return {number} angle
   */
  angleWith(b) {
    return this.angleWithSep(b.x, b.y);
  },
  /**
   * Find the angle of the two vectors, solving the formula for
   * the cross product a x b = |a||b|sin(θ) for θ.
   * @param {number} x the x-coordinate
   * @param {number} y the y-coordinate
   * @return {number} the angle in radians
   */
  angleWithSep(x, y) {
    return Math.atan2(
      this.x * y - this.y * x,
      this.x * x + this.y * y
    );
  },
  /** @param {[number, number, number, number]} m */
  _matMult(m) {
    const x = m[0] * this.x + m[1] * this.y, y = m[2] * this.x + m[3] * this.y;
    this.x = x;
    this.y = y;
    return this;
  },
  /** @param {Point} p */
  _add(p) {
    this.x += p.x;
    this.y += p.y;
    return this;
  },
  /** @param {Point} p */
  _sub(p) {
    this.x -= p.x;
    this.y -= p.y;
    return this;
  },
  /** @param {number} k */
  _mult(k) {
    this.x *= k;
    this.y *= k;
    return this;
  },
  /** @param {number} k */
  _div(k) {
    this.x /= k;
    this.y /= k;
    return this;
  },
  /** @param {Point} p */
  _multByPoint(p) {
    this.x *= p.x;
    this.y *= p.y;
    return this;
  },
  /** @param {Point} p */
  _divByPoint(p) {
    this.x /= p.x;
    this.y /= p.y;
    return this;
  },
  _unit() {
    this._div(this.mag());
    return this;
  },
  _perp() {
    const y = this.y;
    this.y = this.x;
    this.x = -y;
    return this;
  },
  /** @param {number} angle */
  _rotate(angle) {
    const cos = Math.cos(angle), sin = Math.sin(angle), x = cos * this.x - sin * this.y, y = sin * this.x + cos * this.y;
    this.x = x;
    this.y = y;
    return this;
  },
  /**
   * @param {number} angle
   * @param {Point} p
   */
  _rotateAround(angle, p) {
    const cos = Math.cos(angle), sin = Math.sin(angle), x = p.x + cos * (this.x - p.x) - sin * (this.y - p.y), y = p.y + sin * (this.x - p.x) + cos * (this.y - p.y);
    this.x = x;
    this.y = y;
    return this;
  },
  _round() {
    this.x = Math.round(this.x);
    this.y = Math.round(this.y);
    return this;
  },
  constructor: Point
};
Point.convert = function(p) {
  if (p instanceof Point) {
    return (
      /** @type {Point} */
      p
    );
  }
  if (Array.isArray(p)) {
    return new Point(+p[0], +p[1]);
  }
  if (p.x !== void 0 && p.y !== void 0) {
    return new Point(+p.x, +p.y);
  }
  throw new Error("Expected [x, y] or {x, y} point format");
};

// ../../node_modules/@maplibre/mlt/dist/index.mjs
var Vector = class {
  constructor(_name, dataBuffer, sizeOrNullabilityBuffer) {
    this._name = _name;
    this.dataBuffer = dataBuffer;
    if (typeof sizeOrNullabilityBuffer === "number") this._size = sizeOrNullabilityBuffer;
    else {
      this.nullabilityBuffer = sizeOrNullabilityBuffer;
      this._size = sizeOrNullabilityBuffer.size();
    }
  }
  getValue(index) {
    return this.nullabilityBuffer && !this.nullabilityBuffer.get(index) ? null : this.getValueFromBuffer(index);
  }
  has(index) {
    return this.nullabilityBuffer?.get(index) || !this.nullabilityBuffer;
  }
  get name() {
    return this._name;
  }
  get size() {
    return this._size;
  }
};
var FixedSizeVector = class extends Vector {
};
var Int32FlatVector = class extends FixedSizeVector {
  getValueFromBuffer(index) {
    return this.dataBuffer[index];
  }
};
var DoubleFlatVector = class extends FixedSizeVector {
  getValueFromBuffer(index) {
    return this.dataBuffer[index];
  }
};
var SequenceVector = class extends Vector {
  constructor(name, baseValueBuffer, delta, size) {
    super(name, baseValueBuffer, size);
    this.delta = delta;
  }
};
var Int32SequenceVector = class extends SequenceVector {
  constructor(name, baseValue, delta, size, isSigned) {
    super(name, isSigned ? Int32Array.of(baseValue) : Uint32Array.of(baseValue), delta, size);
  }
  getValueFromBuffer(index) {
    return this.dataBuffer[0] + index * this.delta;
  }
};
var Int32ConstVector = class extends Vector {
  constructor(name, value, sizeOrNullabilityBuffer, isSigned) {
    super(name, isSigned ? Int32Array.of(value) : Uint32Array.of(value), sizeOrNullabilityBuffer);
  }
  getValueFromBuffer(_index) {
    return this.dataBuffer[0];
  }
};
var FeatureTable = class {
  constructor(_name, _geometryVector, _idVector, _propertyVectors, _extent = 4096) {
    this._name = _name;
    this._geometryVector = _geometryVector;
    this._idVector = _idVector;
    this._propertyVectors = _propertyVectors;
    this._extent = _extent;
    if (_name.length === 0) throw new Error("Missing layer name");
  }
  get name() {
    return this._name;
  }
  get idVector() {
    return this._idVector;
  }
  get geometryVector() {
    return this._geometryVector;
  }
  get propertyVectors() {
    return this._propertyVectors ?? [];
  }
  getPropertyVector(name) {
    if (!this.propertyVectorsMap) this.propertyVectorsMap = new Map(this.propertyVectors.map((vector) => [vector.name, vector]));
    return this.propertyVectorsMap.get(name);
  }
  get numFeatures() {
    return this.geometryVector.numGeometries;
  }
  get extent() {
    return this._extent;
  }
  /**
  * Returns all features as an array
  */
  getFeatures() {
    return Array.from({ length: this.numFeatures }, (_, index) => this.getFeature(index));
  }
  /**
  * Returns the feature at `index`, building only its id and properties. The geometries of the layer are decoded
  * together the first time any feature is asked for and kept, since they cost little next to the properties. Reading
  * a few features of a large layer this way skips building an object for every other one.
  *
  * @throws RangeError when the layer has no feature at `index`
  */
  getFeature(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.numFeatures) throw new RangeError(`Feature index ${index} is out of range for ${this.numFeatures} features`);
    this.geometries ?? (this.geometries = this.geometryVector.getGeometries());
    return {
      id: this.getId(index),
      geometry: {
        coordinates: this.geometries[index],
        type: this.geometryVector.geometryType(index)
      },
      properties: this.getProperties(index)
    };
  }
  getId(index) {
    const idValue = this.idVector?.getValue(index);
    if (idValue === null || idValue === void 0) return void 0;
    return this.containsMaxSafeIntegerValues(this.idVector) ? Number(idValue) : idValue;
  }
  getProperties(index) {
    const properties = {};
    for (const propertyColumn of this.propertyVectors) {
      if (!propertyColumn) continue;
      const propertyValue = propertyColumn.getValue(index);
      if (propertyValue !== null) properties[propertyColumn.name] = propertyValue;
    }
    return properties;
  }
  containsMaxSafeIntegerValues(idVector) {
    return idVector instanceof Int32FlatVector || idVector instanceof Int32ConstVector || idVector instanceof Int32SequenceVector || idVector instanceof DoubleFlatVector;
  }
};
var ColumnScope = {
  FEATURE: 0,
  VERTEX: 1
};
var ScalarType = {
  BOOLEAN: 0,
  INT_8: 1,
  UINT_8: 2,
  INT_32: 3,
  UINT_32: 4,
  INT_64: 5,
  UINT_64: 6,
  FLOAT: 7,
  DOUBLE: 8,
  STRING: 9
};
var ComplexType = {
  GEOMETRY: 0,
  STRUCT: 1,
  MAP: 2
};
var LogicalScalarType = { ID: 0 };
var IntWrapper = class {
  constructor(value) {
    this.value = value;
  }
  get() {
    return this.value;
  }
  set(v) {
    this.value = v;
  }
  increment() {
    return this.value++;
  }
  add(v) {
    this.value += v;
  }
};
var LogicalLevelTechnique = /* @__PURE__ */ (function(LogicalLevelTechnique2) {
  LogicalLevelTechnique2["NONE"] = "NONE";
  LogicalLevelTechnique2["DELTA"] = "DELTA";
  LogicalLevelTechnique2["COMPONENTWISE_DELTA"] = "COMPONENTWISE_DELTA";
  LogicalLevelTechnique2["RLE"] = "RLE";
  LogicalLevelTechnique2["MORTON"] = "MORTON";
  return LogicalLevelTechnique2;
})({});
var PhysicalLevelTechnique = /* @__PURE__ */ (function(PhysicalLevelTechnique2) {
  PhysicalLevelTechnique2["NONE"] = "NONE";
  PhysicalLevelTechnique2["FAST_PFOR"] = "FAST_PFOR";
  PhysicalLevelTechnique2["VARINT"] = "VARINT";
  return PhysicalLevelTechnique2;
})({});
var PhysicalStreamType = /* @__PURE__ */ (function(PhysicalStreamType2) {
  PhysicalStreamType2["PRESENT"] = "PRESENT";
  PhysicalStreamType2["DATA"] = "DATA";
  PhysicalStreamType2["OFFSET"] = "OFFSET";
  PhysicalStreamType2["LENGTH"] = "LENGTH";
  return PhysicalStreamType2;
})({});
var DictionaryType = /* @__PURE__ */ (function(DictionaryType2) {
  DictionaryType2["NONE"] = "NONE";
  DictionaryType2["SINGLE"] = "SINGLE";
  DictionaryType2["SHARED"] = "SHARED";
  DictionaryType2["VERTEX"] = "VERTEX";
  DictionaryType2["MORTON"] = "MORTON";
  DictionaryType2["FSST"] = "FSST";
  return DictionaryType2;
})({});
var OffsetType = /* @__PURE__ */ (function(OffsetType2) {
  OffsetType2["VERTEX"] = "VERTEX";
  OffsetType2["INDEX"] = "INDEX";
  OffsetType2["STRING"] = "STRING";
  OffsetType2["KEY"] = "KEY";
  return OffsetType2;
})({});
var LengthType = /* @__PURE__ */ (function(LengthType2) {
  LengthType2["VAR_BINARY"] = "VAR_BINARY";
  LengthType2["GEOMETRIES"] = "GEOMETRIES";
  LengthType2["PARTS"] = "PARTS";
  LengthType2["RINGS"] = "RINGS";
  LengthType2["TRIANGLES"] = "TRIANGLES";
  LengthType2["SYMBOL"] = "SYMBOL";
  LengthType2["DICTIONARY"] = "DICTIONARY";
  return LengthType2;
})({});
function decodeZigZagInt32Value(encoded) {
  return encoded >>> 1 ^ -(encoded & 1);
}
function decodeZigZagInt64Value(encoded) {
  return encoded >> 1n ^ -(encoded & 1n);
}
function decodeZigZagFloat64Value(encoded) {
  return encoded % 2 === 1 ? (encoded + 1) / -2 : encoded / 2;
}
function decodeZigZagInt32(encodedData) {
  const decodedValues = new Int32Array(encodedData.length);
  for (let i = 0; i < encodedData.length; i++) decodedValues[i] = decodeZigZagInt32Value(encodedData[i]);
  return decodedValues;
}
function decodeZigZagInt64(encodedData) {
  const decodedValues = new BigInt64Array(encodedData.length);
  for (let i = 0; i < encodedData.length; i++) decodedValues[i] = decodeZigZagInt64Value(encodedData[i]);
  return decodedValues;
}
function decodeZigZagFloat64(encodedData) {
  for (let i = 0; i < encodedData.length; i++) encodedData[i] = decodeZigZagFloat64Value(encodedData[i]);
}
function encodeZigZagInt32Value(value) {
  return value << 1 ^ value >> 31;
}
function encodeZigZagInt64Value(value) {
  return value << 1n ^ value >> 63n;
}
function encodeZigZagInt32(data) {
  const result = new Uint32Array(data.length);
  for (let i = 0; i < data.length; i++) result[i] = encodeZigZagInt32Value(data[i]);
  return result;
}
function decodeVarintInt32(buf, bufferOffset, numValues) {
  const dst = new Uint32Array(numValues);
  let dstOffset = 0;
  let offset = bufferOffset.get();
  for (let i = 0; i < dst.length; i++) {
    let b = buf[offset++];
    let val = b & 127;
    if (b < 128) {
      dst[dstOffset++] = val;
      continue;
    }
    b = buf[offset++];
    val |= (b & 127) << 7;
    if (b < 128) {
      dst[dstOffset++] = val;
      continue;
    }
    b = buf[offset++];
    val |= (b & 127) << 14;
    if (b < 128) {
      dst[dstOffset++] = val;
      continue;
    }
    b = buf[offset++];
    val |= (b & 127) << 21;
    if (b < 128) {
      dst[dstOffset++] = val;
      continue;
    }
    b = buf[offset++];
    val |= (b & 15) << 28;
    dst[dstOffset++] = val;
  }
  bufferOffset.set(offset);
  return dst;
}
function decodeVarintInt64(src, offset, numValues) {
  const dst = new BigUint64Array(numValues);
  for (let i = 0; i < dst.length; i++) dst[i] = decodeVarintInt64Value(src, offset);
  return dst;
}
function decodeVarintInt64Value(bytes, pos) {
  let value = 0n;
  let shift = 0;
  let index = pos.get();
  while (index < bytes.length) {
    const b = bytes[index++];
    value |= BigInt(b & 127) << BigInt(shift);
    if ((b & 128) === 0) break;
    shift += 7;
    if (shift >= 64) throw new Error("Varint too long");
  }
  pos.set(index);
  return value;
}
function decodeVarintFloat64(src, offset, numValues) {
  let position = offset.get();
  if (numValues > src.length - position) throw truncatedVarintsError(src, numValues);
  const dst = new Float64Array(numValues);
  for (let i = 0; i < numValues; i++) {
    let b = src[position++];
    let low = b & 127;
    if (b < 128) {
      dst[i] = low;
      continue;
    }
    b = src[position++];
    low |= (b & 127) << 7;
    if (b < 128) {
      dst[i] = low;
      continue;
    }
    b = src[position++];
    low |= (b & 127) << 14;
    if (b < 128) {
      dst[i] = low;
      continue;
    }
    b = src[position++];
    low |= (b & 127) << 21;
    if (b < 128) {
      dst[i] = low;
      continue;
    }
    b = src[position++];
    low |= (b & 15) << 28;
    let high = (b & 112) >> 4;
    for (let shift = 3; b >= 128; shift += 7) {
      if (shift > 31) throw new Error("Expected varint not more than 10 bytes");
      b = src[position++];
      high |= (b & 127) << shift;
    }
    dst[i] = (high >>> 0) * 4294967296 + (low >>> 0);
  }
  if (position > src.length) throw truncatedVarintsError(src, numValues);
  offset.set(position);
  return dst;
}
function truncatedVarintsError(src, numValues) {
  return /* @__PURE__ */ new Error(`Unexpected end of buffer while decoding varints (expected ${numValues} values, buffer length ${src.length})`);
}
function encodeVarintInt32Value(value, dst, offset) {
  let v = value;
  while (v > 127) {
    dst[offset.get()] = v & 127 | 128;
    offset.increment();
    v >>>= 7;
  }
  dst[offset.get()] = v & 127;
  offset.increment();
}
function encodeVarintInt32(values) {
  const buffer = new Uint8Array(values.length * 5);
  const offset = new IntWrapper(0);
  for (const value of values) encodeVarintInt32Value(value, buffer, offset);
  return buffer.slice(0, offset.get());
}
function encodeVarintInt64(values) {
  const buffer = new Uint8Array(values.length * 10);
  const offset = new IntWrapper(0);
  for (const value of values) encodeVarintInt64Value(value, buffer, offset);
  return buffer.slice(0, offset.get());
}
var MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
function encodeVarintInt64Value(value, dst, offset) {
  if (value <= MAX_SAFE_BIGINT) {
    encodeVarintFloat64Value(Number(value), dst, offset);
    return;
  }
  let v = value;
  while (v > 127n) {
    dst[offset.get()] = Number(v & 127n) | 128;
    offset.increment();
    v >>= 7n;
  }
  dst[offset.get()] = Number(v & 127n);
  offset.increment();
}
function encodeVarintFloat64Value(val, buf, offset) {
  val = Math.floor(val);
  if (val === 0) {
    buf[offset.get()] = 0;
    offset.increment();
    return;
  }
  while (val >= 128) {
    buf[offset.get()] = val % 128 | 128;
    offset.increment();
    val = Math.floor(val / 128);
  }
  buf[offset.get()] = val;
  offset.increment();
}
function encodeZigZagVarintInt32(values) {
  const buffer = new Uint8Array(values.length * 5);
  const offset = new IntWrapper(0);
  for (let i = 0; i < values.length; i++) encodeVarintInt32Value(encodeZigZagInt32Value(values[i]) >>> 0, buffer, offset);
  return buffer.slice(0, offset.get());
}
var PHYSICAL_STREAM_TYPE_BY_ID = [
  "PRESENT",
  "DATA",
  "OFFSET",
  "LENGTH"
];
var LOGICAL_LEVEL_TECHNIQUE_BY_ID = [
  "NONE",
  "DELTA",
  "COMPONENTWISE_DELTA",
  "RLE",
  "MORTON"
];
var PHYSICAL_LEVEL_TECHNIQUE_BY_ID = [
  "NONE",
  "FAST_PFOR",
  "VARINT"
];
var DICTIONARY_TYPE_BY_ID = [
  "NONE",
  "SINGLE",
  "SHARED",
  "VERTEX",
  "MORTON",
  "FSST"
];
var OFFSET_TYPE_BY_ID = [
  "VERTEX",
  "INDEX",
  "STRING",
  "KEY"
];
var LENGTH_TYPE_BY_ID = [
  "VAR_BINARY",
  "GEOMETRIES",
  "PARTS",
  "RINGS",
  "TRIANGLES",
  "SYMBOL",
  "DICTIONARY"
];
function decodeStreamMetadata(tile, offset) {
  const streamMetadata = decodeStreamMetadataInternal(tile, offset);
  if (streamMetadata.logicalLevelTechnique1 === "MORTON") return decodePartialMortonEncodedStreamMetadata(streamMetadata, tile, offset);
  if (("RLE" === streamMetadata.logicalLevelTechnique1 || "RLE" === streamMetadata.logicalLevelTechnique2) && "NONE" !== streamMetadata.physicalLevelTechnique) return decodePartialRleEncodedStreamMetadata(streamMetadata, tile, offset);
  return streamMetadata;
}
function decodePartialMortonEncodedStreamMetadata(streamMetadata, tile, offset) {
  const mortonInfo = decodeVarintInt32(tile, offset, 2);
  return {
    physicalStreamType: streamMetadata.physicalStreamType,
    logicalStreamType: streamMetadata.logicalStreamType,
    logicalLevelTechnique1: streamMetadata.logicalLevelTechnique1,
    logicalLevelTechnique2: streamMetadata.logicalLevelTechnique2,
    physicalLevelTechnique: streamMetadata.physicalLevelTechnique,
    numValues: streamMetadata.numValues,
    byteLength: streamMetadata.byteLength,
    decompressedCount: streamMetadata.decompressedCount,
    numBits: mortonInfo[0],
    coordinateShift: mortonInfo[1]
  };
}
function decodePartialRleEncodedStreamMetadata(streamMetadata, tile, offset) {
  const rleInfo = decodeVarintInt32(tile, offset, 2);
  return {
    physicalStreamType: streamMetadata.physicalStreamType,
    logicalStreamType: streamMetadata.logicalStreamType,
    logicalLevelTechnique1: streamMetadata.logicalLevelTechnique1,
    logicalLevelTechnique2: streamMetadata.logicalLevelTechnique2,
    physicalLevelTechnique: streamMetadata.physicalLevelTechnique,
    numValues: streamMetadata.numValues,
    byteLength: streamMetadata.byteLength,
    decompressedCount: rleInfo[1],
    runs: rleInfo[0],
    numRleValues: rleInfo[1]
  };
}
function decodeStreamMetadataInternal(tile, offset) {
  const stream_type = tile[offset.get()];
  const physicalStreamType = PHYSICAL_STREAM_TYPE_BY_ID[stream_type >> 4];
  let logicalStreamType = {};
  switch (physicalStreamType) {
    case "DATA":
      logicalStreamType = { dictionaryType: DICTIONARY_TYPE_BY_ID[stream_type & 15] };
      break;
    case "OFFSET":
      logicalStreamType = { offsetType: OFFSET_TYPE_BY_ID[stream_type & 15] };
      break;
    case "LENGTH":
      logicalStreamType = { lengthType: LENGTH_TYPE_BY_ID[stream_type & 15] };
  }
  offset.increment();
  const encodings_header = tile[offset.get()];
  const llt1 = LOGICAL_LEVEL_TECHNIQUE_BY_ID[encodings_header >> 5];
  const llt2 = LOGICAL_LEVEL_TECHNIQUE_BY_ID[encodings_header >> 2 & 7];
  const plt = PHYSICAL_LEVEL_TECHNIQUE_BY_ID[encodings_header & 3];
  offset.increment();
  const sizeInfo = decodeVarintInt32(tile, offset, 2);
  const numValues = sizeInfo[0];
  const byteLength = sizeInfo[1];
  return {
    physicalStreamType,
    logicalStreamType,
    logicalLevelTechnique1: llt1,
    logicalLevelTechnique2: llt2,
    physicalLevelTechnique: plt,
    numValues,
    byteLength,
    decompressedCount: numValues
  };
}
var BitVector = class {
  /**
  * @param values The byte buffer containing the bit values in least-significant bit (LSB)
  *     numbering
  */
  constructor(values, size) {
    this.values = values;
    this._size = size;
  }
  get(index) {
    const byteIndex = Math.floor(index / 8);
    const bitIndex = index % 8;
    return (this.values[byteIndex] >> bitIndex & 1) === 1;
  }
  set(index, value) {
    const byteIndex = Math.floor(index / 8);
    const bitIndex = index % 8;
    this.values[byteIndex] = this.values[byteIndex] | (value ? 1 : 0) << bitIndex;
  }
  getInt(index) {
    const byteIndex = Math.floor(index / 8);
    const bitIndex = index % 8;
    return this.values[byteIndex] >> bitIndex & 1;
  }
  size() {
    return this._size;
  }
  getBuffer() {
    return this.values;
  }
};
function unpackNullable(dataStream, presentBits, defaultValue) {
  if (!presentBits) return dataStream;
  const size = presentBits.size();
  const result = new dataStream.constructor(size);
  if (defaultValue !== 0 && defaultValue !== 0n) result.fill(defaultValue);
  const presence = presentBits.getBuffer();
  const numBytes = size + 7 >> 3;
  const lastByteMask = 255 >> (numBytes << 3) - size;
  let counter = 0;
  for (let byteIndex = 0; byteIndex < numBytes; byteIndex++) {
    const position = byteIndex << 3;
    let bits = presence[byteIndex] & (byteIndex === numBytes - 1 ? lastByteMask : 255);
    while (bits !== 0) {
      const bit = 31 - Math.clz32(bits & -bits);
      result[position + bit] = dataStream[counter++];
      bits &= bits - 1;
    }
  }
  return result;
}
function unpackNullableBoolean(dataStream, dataStreamSize, presentBits) {
  if (!presentBits) return dataStream;
  const numFeatures = presentBits.size();
  const bitVector = new BitVector(dataStream, dataStreamSize);
  const result = new BitVector(new Uint8Array(Math.ceil(numFeatures / 8)), numFeatures);
  let counter = 0;
  for (let i = 0; i < numFeatures; i++) {
    const value = presentBits.get(i) ? bitVector.get(counter++) : false;
    result.set(i, value);
  }
  return result.getBuffer();
}
function decodeByteRle(buffer, numBytes, byteLength, pos) {
  const values = new Uint8Array(numBytes);
  let valueOffset = 0;
  const streamEndPos = pos.get() + byteLength;
  while (valueOffset < numBytes) {
    if (pos.get() >= streamEndPos) break;
    const header = buffer[pos.increment()];
    if (header <= 127) {
      const numRuns = header + 3;
      const value = buffer[pos.increment()];
      const endValueOffset = Math.min(valueOffset + numRuns, numBytes);
      values.fill(value, valueOffset, endValueOffset);
      valueOffset = endValueOffset;
    } else {
      const numLiterals = 256 - header;
      for (let i = 0; i < numLiterals && valueOffset < numBytes; i++) values[valueOffset++] = buffer[pos.increment()];
    }
  }
  pos.set(streamEndPos);
  return values;
}
function encodeByteRle(values) {
  const result = [];
  let i = 0;
  while (i < values.length) {
    const currentByte = values[i];
    let runLength = 1;
    while (i + runLength < values.length && values[i + runLength] === currentByte && runLength < 130) runLength++;
    if (runLength >= 3) {
      const header = runLength - 3;
      result.push(header);
      result.push(currentByte);
      i += runLength;
    } else {
      const literalStart = i;
      while (i < values.length) {
        let nextRunLength = 1;
        if (i + 1 < values.length) while (i + nextRunLength < values.length && values[i + nextRunLength] === values[i] && nextRunLength < 3) nextRunLength++;
        if (nextRunLength >= 3) break;
        i++;
        if (i - literalStart >= 128) break;
      }
      const header = 256 - (i - literalStart);
      result.push(header);
      for (let j = literalStart; j < i; j++) result.push(values[j]);
    }
  }
  return new Uint8Array(result);
}
function skipColumn(numStreams, tile, offset) {
  for (let i = 0; i < numStreams; i++) {
    const streamMetadata = decodeStreamMetadata(tile, offset);
    offset.add(streamMetadata.byteLength);
  }
}
function decodeBooleanRle(buffer, numBooleans, byteLength, pos, nullabilityBuffer) {
  const values = decodeByteRle(buffer, Math.ceil(numBooleans / 8), byteLength, pos);
  if (nullabilityBuffer) return unpackNullableBoolean(values, numBooleans, nullabilityBuffer);
  return values;
}
function decodeFloatsLE(encodedValues, pos, numValues, nullabilityBuffer) {
  const currentPos = pos.get();
  const newOffset = currentPos + numValues * Float32Array.BYTES_PER_ELEMENT;
  const newBuf = new Uint8Array(encodedValues.subarray(currentPos, newOffset)).buffer;
  const fb = new Float32Array(newBuf);
  pos.set(newOffset);
  if (nullabilityBuffer) return unpackNullable(fb, nullabilityBuffer, 0);
  return fb;
}
function decodeDoublesLE(encodedValues, pos, numValues, nullabilityBuffer) {
  const currentPos = pos.get();
  const newOffset = currentPos + numValues * Float64Array.BYTES_PER_ELEMENT;
  const newBuf = new Uint8Array(encodedValues.subarray(currentPos, newOffset)).buffer;
  const fb = new Float64Array(newBuf);
  pos.set(newOffset);
  if (nullabilityBuffer) return unpackNullable(fb, nullabilityBuffer, 0);
  return fb;
}
function decodeUint32sLE(encodedValues, pos, numValues) {
  const currentPos = pos.get();
  const byteLength = numValues * Uint32Array.BYTES_PER_ELEMENT;
  const view = new DataView(encodedValues.buffer, encodedValues.byteOffset, encodedValues.byteLength);
  const values = new Uint32Array(numValues);
  for (let i = 0; i < numValues; i++) values[i] = view.getUint32(currentPos + i * Uint32Array.BYTES_PER_ELEMENT, true);
  pos.add(byteLength);
  return values;
}
function decodeUint64sLE(encodedValues, pos, numValues) {
  const currentPos = pos.get();
  const byteLength = numValues * BigUint64Array.BYTES_PER_ELEMENT;
  const view = new DataView(encodedValues.buffer, encodedValues.byteOffset, encodedValues.byteLength);
  const values = new BigUint64Array(numValues);
  for (let i = 0; i < numValues; i++) values[i] = view.getBigUint64(currentPos + i * BigUint64Array.BYTES_PER_ELEMENT, true);
  pos.add(byteLength);
  return values;
}
var TEXT_DECODER_MIN_LENGTH = 12;
var utf8TextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
function decodeString$2(buf, pos, end) {
  if (end - pos >= TEXT_DECODER_MIN_LENGTH) return utf8TextDecoder.decode(buf.subarray(pos, end));
  return readUtf8(buf, pos, end);
}
function readUtf8(buf, pos, end) {
  let str = "";
  let i = pos;
  while (i < end) {
    const b0 = buf[i];
    let c = null;
    let bytesPerSequence = b0 > 239 ? 4 : b0 > 223 ? 3 : b0 > 191 ? 2 : 1;
    if (i + bytesPerSequence > end) break;
    let b1;
    let b2;
    let b3;
    if (bytesPerSequence === 1) {
      if (b0 < 128) c = b0;
    } else if (bytesPerSequence === 2) {
      b1 = buf[i + 1];
      if ((b1 & 192) === 128) {
        c = (b0 & 31) << 6 | b1 & 63;
        if (c <= 127) c = null;
      }
    } else if (bytesPerSequence === 3) {
      b1 = buf[i + 1];
      b2 = buf[i + 2];
      if ((b1 & 192) === 128 && (b2 & 192) === 128) {
        c = (b0 & 15) << 12 | (b1 & 63) << 6 | b2 & 63;
        if (c <= 2047 || c >= 55296 && c <= 57343) c = null;
      }
    } else if (bytesPerSequence === 4) {
      b1 = buf[i + 1];
      b2 = buf[i + 2];
      b3 = buf[i + 3];
      if ((b1 & 192) === 128 && (b2 & 192) === 128 && (b3 & 192) === 128) {
        c = (b0 & 15) << 18 | (b1 & 63) << 12 | (b2 & 63) << 6 | b3 & 63;
        if (c <= 65535 || c >= 1114112) c = null;
      }
    }
    if (c === null) {
      c = 65533;
      bytesPerSequence = 1;
    } else if (c > 65535) {
      c -= 65536;
      str += String.fromCharCode(c >>> 10 & 1023 | 55296);
      c = 56320 | c & 1023;
    }
    str += String.fromCharCode(c);
    i += bytesPerSequence;
  }
  return str;
}
function decodeZigZagDeltaInt32(data) {
  const decodedValues = new Int32Array(data.length);
  decodedValues[0] = decodeZigZagInt32Value(data[0]);
  const sz0 = data.length / 4 * 4;
  let i = 1;
  if (sz0 >= 4) for (; i < sz0 - 4; i += 4) {
    const data1 = data[i];
    const data2 = data[i + 1];
    const data3 = data[i + 2];
    const data4 = data[i + 3];
    decodedValues[i] = decodeZigZagInt32Value(data1) + decodedValues[i - 1];
    decodedValues[i + 1] = decodeZigZagInt32Value(data2) + decodedValues[i];
    decodedValues[i + 2] = decodeZigZagInt32Value(data3) + decodedValues[i + 1];
    decodedValues[i + 3] = decodeZigZagInt32Value(data4) + decodedValues[i + 2];
  }
  for (; i !== data.length; ++i) decodedValues[i] = decodeZigZagInt32Value(data[i]) + decodedValues[i - 1];
  return decodedValues;
}
function decodeZigZagDeltaInt64(data) {
  const decodedValues = new BigInt64Array(data.length);
  decodedValues[0] = decodeZigZagInt64Value(data[0]);
  const sz0 = data.length / 4 * 4;
  let i = 1;
  if (sz0 >= 4) for (; i < sz0 - 4; i += 4) {
    const data1 = data[i];
    const data2 = data[i + 1];
    const data3 = data[i + 2];
    const data4 = data[i + 3];
    decodedValues[i] = decodeZigZagInt64Value(data1) + decodedValues[i - 1];
    decodedValues[i + 1] = decodeZigZagInt64Value(data2) + decodedValues[i];
    decodedValues[i + 2] = decodeZigZagInt64Value(data3) + decodedValues[i + 1];
    decodedValues[i + 3] = decodeZigZagInt64Value(data4) + decodedValues[i + 2];
  }
  for (; i !== decodedValues.length; ++i) decodedValues[i] = decodeZigZagInt64Value(data[i]) + decodedValues[i - 1];
  return decodedValues;
}
function decodeZigZagDeltaFloat64(data) {
  data[0] = decodeZigZagFloat64Value(data[0]);
  const sz0 = data.length / 4 * 4;
  let i = 1;
  if (sz0 >= 4) for (; i < sz0 - 4; i += 4) {
    const data1 = data[i];
    const data2 = data[i + 1];
    const data3 = data[i + 2];
    const data4 = data[i + 3];
    data[i] = decodeZigZagFloat64Value(data1) + data[i - 1];
    data[i + 1] = decodeZigZagFloat64Value(data2) + data[i];
    data[i + 2] = decodeZigZagFloat64Value(data3) + data[i + 1];
    data[i + 3] = decodeZigZagFloat64Value(data4) + data[i + 2];
  }
  for (; i !== data.length; ++i) data[i] = decodeZigZagFloat64Value(data[i]) + data[i - 1];
}
function fastInverseDelta(data) {
  const sz0 = data.length / 4 * 4;
  let i = 1;
  if (sz0 >= 4) for (let a = data[0]; i < sz0 - 4; i += 4) {
    a = data[i] += a;
    a = data[i + 1] += a;
    a = data[i + 2] += a;
    a = data[i + 3] += a;
  }
  while (i !== data.length) {
    data[i] += data[i - 1];
    ++i;
  }
}
function inverseDelta(data) {
  let prevValue = 0;
  for (let i = 0; i < data.length; i++) {
    data[i] += prevValue;
    prevValue = data[i];
  }
}
function decodeZigZagDeltaOfDeltaInt32(data) {
  const decodedData = new Int32Array(data.length + 1);
  decodedData[0] = 0;
  decodedData[1] = decodeZigZagInt32Value(data[0]);
  let deltaSum = decodedData[1];
  for (let i = 2; i !== decodedData.length; ++i) {
    const delta = decodeZigZagInt32Value(data[i - 1]);
    deltaSum += delta;
    decodedData[i] = decodedData[i - 1] + deltaSum;
  }
  return new Uint32Array(decodedData);
}
function decodeZigZagRleDeltaInt32(data, numRuns, numTotalValues) {
  const decodedValues = new Int32Array(numTotalValues + 1);
  decodedValues[0] = 0;
  let offset = 1;
  let previousValue = decodedValues[0];
  for (let i = 0; i < numRuns; i++) {
    const runLength = data[i];
    let value = data[i + numRuns];
    value = decodeZigZagInt32Value(value);
    for (let j = offset; j < offset + runLength; j++) {
      decodedValues[j] = value + previousValue;
      previousValue = decodedValues[j];
    }
    offset += runLength;
  }
  return decodedValues;
}
function decodeRleDeltaInt32(data, numRuns, numTotalValues) {
  const decodedValues = new Uint32Array(numTotalValues + 1);
  decodedValues[0] = 0;
  let offset = 1;
  let previousValue = decodedValues[0];
  for (let i = 0; i < numRuns; i++) {
    const runLength = data[i];
    const value = data[i + numRuns];
    for (let j = offset; j < offset + runLength; j++) {
      decodedValues[j] = value + previousValue;
      previousValue = decodedValues[j];
    }
    offset += runLength;
  }
  return decodedValues;
}
function decodeDeltaRleInt32(data, numRuns, numValues) {
  const result = new Int32Array(numValues);
  let outPos = 0;
  let previousValue = 0;
  for (let i = 0; i < numRuns; i++) {
    const runLength = data[i];
    const delta = decodeZigZagInt32Value(data[i + numRuns]);
    for (let j = 0; j < runLength; j++) {
      previousValue += delta;
      result[outPos++] = previousValue;
    }
  }
  return result;
}
function decodeDeltaRleInt64(data, numRuns, numValues) {
  const result = new BigInt64Array(numValues);
  let outPos = 0;
  let previousValue = 0n;
  for (let i = 0; i < numRuns; i++) {
    const runLength = Number(data[i]);
    const delta = decodeZigZagInt64Value(data[i + numRuns]);
    for (let j = 0; j < runLength; j++) {
      previousValue += delta;
      result[outPos++] = previousValue;
    }
  }
  return result;
}
function decodeUnsignedZigZagDeltaInt32(data) {
  const decodedValues = new Uint32Array(data.length);
  decodedValues[0] = decodeZigZagInt32Value(data[0]) >>> 0;
  for (let i = 1; i < data.length; i++) decodedValues[i] = decodedValues[i - 1] + decodeZigZagInt32Value(data[i]) >>> 0;
  return decodedValues;
}
function decodeUnsignedZigZagDeltaInt64(data) {
  const decodedValues = new BigUint64Array(data.length);
  decodedValues[0] = BigInt.asUintN(64, decodeZigZagInt64Value(data[0]));
  for (let i = 1; i < data.length; i++) decodedValues[i] = BigInt.asUintN(64, decodedValues[i - 1] + decodeZigZagInt64Value(data[i]));
  return decodedValues;
}
function decodeComponentwiseDeltaVec2(data) {
  if (data.length < 2) return new Int32Array(data);
  const decodedData = new Int32Array(data.length);
  decodedData[0] = decodeZigZagInt32Value(data[0]);
  decodedData[1] = decodeZigZagInt32Value(data[1]);
  const sz0 = data.length / 4 * 4;
  let i = 2;
  if (sz0 >= 4) for (; i < sz0 - 4; i += 4) {
    const x1 = data[i];
    const y1 = data[i + 1];
    const x2 = data[i + 2];
    const y2 = data[i + 3];
    decodedData[i] = decodeZigZagInt32Value(x1) + decodedData[i - 2];
    decodedData[i + 1] = decodeZigZagInt32Value(y1) + decodedData[i - 1];
    decodedData[i + 2] = decodeZigZagInt32Value(x2) + decodedData[i];
    decodedData[i + 3] = decodeZigZagInt32Value(y2) + decodedData[i + 1];
  }
  for (; i !== data.length; i += 2) {
    decodedData[i] = decodeZigZagInt32Value(data[i]) + decodedData[i - 2];
    decodedData[i + 1] = decodeZigZagInt32Value(data[i + 1]) + decodedData[i - 1];
  }
  return decodedData;
}
function decodeComponentwiseDeltaVec2Scaled(data, scale, min, max) {
  if (data.length < 2) return new Int32Array(data);
  const decodedData = new Int32Array(data.length);
  let previousVertexX = decodeZigZagInt32Value(data[0]);
  let previousVertexY = decodeZigZagInt32Value(data[1]);
  decodedData[0] = clamp(Math.round(previousVertexX * scale), min, max);
  decodedData[1] = clamp(Math.round(previousVertexY * scale), min, max);
  const sz0 = data.length / 16;
  let i = 2;
  if (sz0 >= 4) for (; i < sz0 - 4; i += 4) {
    const x1 = data[i];
    const y1 = data[i + 1];
    const currentVertexX = decodeZigZagInt32Value(x1) + previousVertexX;
    const currentVertexY = decodeZigZagInt32Value(y1) + previousVertexY;
    decodedData[i] = clamp(Math.round(currentVertexX * scale), min, max);
    decodedData[i + 1] = clamp(Math.round(currentVertexY * scale), min, max);
    const x2 = data[i + 2];
    const y2 = data[i + 3];
    previousVertexX = decodeZigZagInt32Value(x2) + currentVertexX;
    previousVertexY = decodeZigZagInt32Value(y2) + currentVertexY;
    decodedData[i + 2] = clamp(Math.round(previousVertexX * scale), min, max);
    decodedData[i + 3] = clamp(Math.round(previousVertexY * scale), min, max);
  }
  for (; i !== data.length; i += 2) {
    previousVertexX += decodeZigZagInt32Value(data[i]);
    previousVertexY += decodeZigZagInt32Value(data[i + 1]);
    decodedData[i] = clamp(Math.round(previousVertexX * scale), min, max);
    decodedData[i + 1] = clamp(Math.round(previousVertexY * scale), min, max);
  }
  return decodedData;
}
function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}
function decodeUnsignedComponentwiseDeltaVec2(data) {
  if (data.length < 2) return new Uint32Array(data);
  const decodedData = new Uint32Array(data.length);
  decodedData[0] = decodeZigZagInt32Value(data[0]) >>> 0;
  decodedData[1] = decodeZigZagInt32Value(data[1]) >>> 0;
  for (let i = 2; i < data.length; i += 2) {
    decodedData[i] = decodedData[i - 2] + decodeZigZagInt32Value(data[i]) >>> 0;
    decodedData[i + 1] = decodedData[i - 1] + decodeZigZagInt32Value(data[i + 1]) >>> 0;
  }
  return decodedData;
}
function decodeUnsignedComponentwiseDeltaVec2Scaled(data, scale, min, max) {
  const scaledValues = decodeComponentwiseDeltaVec2Scaled(data, scale, min, max);
  return new Uint32Array(scaledValues);
}
function decodeUnsignedRleInt32(encodedData, numRuns, numTotalValues) {
  if (numTotalValues === void 0) {
    numTotalValues = 0;
    for (let i = 0; i < numRuns; i++) numTotalValues += encodedData[i];
  }
  const decodedValues = new Uint32Array(numTotalValues);
  let offset = 0;
  for (let i = 0; i < numRuns; i++) {
    const runLength = encodedData[i];
    const value = encodedData[i + numRuns];
    decodedValues.fill(value, offset, offset + runLength);
    offset += runLength;
  }
  return decodedValues;
}
function decodeUnsignedRleInt64(encodedData, numRuns, numTotalValues) {
  if (numTotalValues === void 0) {
    numTotalValues = 0;
    for (let i = 0; i < numRuns; i++) numTotalValues += Number(encodedData[i]);
  }
  const decodedValues = new BigUint64Array(numTotalValues);
  let offset = 0;
  for (let i = 0; i < numRuns; i++) {
    const runLength = Number(encodedData[i]);
    const value = encodedData[i + numRuns];
    decodedValues.fill(value, offset, offset + runLength);
    offset += runLength;
  }
  return decodedValues;
}
function decodeUnsignedRleFloat64(encodedData, numRuns, numTotalValues) {
  const decodedValues = new Float64Array(numTotalValues);
  let offset = 0;
  for (let i = 0; i < numRuns; i++) {
    const runLength = encodedData[i];
    const value = encodedData[i + numRuns];
    decodedValues.fill(value, offset, offset + runLength);
    offset += runLength;
  }
  return decodedValues;
}
function decodeZigZagRleInt32(data, numRuns, numTotalValues) {
  if (numTotalValues === void 0) {
    numTotalValues = 0;
    for (let i = 0; i < numRuns; i++) numTotalValues += data[i];
  }
  const decodedValues = new Int32Array(numTotalValues);
  let offset = 0;
  for (let i = 0; i < numRuns; i++) {
    const runLength = data[i];
    let value = data[i + numRuns];
    value = decodeZigZagInt32Value(value);
    decodedValues.fill(value, offset, offset + runLength);
    offset += runLength;
  }
  return decodedValues;
}
function decodeZigZagRleInt64(data, numRuns, numTotalValues) {
  if (numTotalValues === void 0) {
    numTotalValues = 0;
    for (let i = 0; i < numRuns; i++) numTotalValues += Number(data[i]);
  }
  const decodedValues = new BigInt64Array(numTotalValues);
  let offset = 0;
  for (let i = 0; i < numRuns; i++) {
    const runLength = Number(data[i]);
    let value = data[i + numRuns];
    value = decodeZigZagInt64Value(value);
    decodedValues.fill(value, offset, offset + runLength);
    offset += runLength;
  }
  return decodedValues;
}
function decodeZigZagRleFloat64(data, numRuns, numTotalValues) {
  const decodedValues = new Float64Array(numTotalValues);
  let offset = 0;
  for (let i = 0; i < numRuns; i++) {
    const runLength = data[i];
    let value = data[i + numRuns];
    value = decodeZigZagFloat64Value(value);
    decodedValues.fill(value, offset, offset + runLength);
    offset += runLength;
  }
  return decodedValues;
}
function decodeUnsignedConstRleInt32(data) {
  return data[1];
}
function decodeZigZagConstRleInt32(data) {
  return decodeZigZagInt32Value(data[1]);
}
function decodeZigZagSequenceRleInt32(data) {
  if (data.length === 2) {
    const value = decodeZigZagInt32Value(data[1]);
    return [value, value];
  }
  return [decodeZigZagInt32Value(data[2]), decodeZigZagInt32Value(data[3])];
}
function decodeUnsignedConstRleInt64(data) {
  return data[1];
}
function decodeZigZagConstRleInt64(data) {
  return decodeZigZagInt64Value(data[1]);
}
function decodeZigZagSequenceRleInt64(data) {
  if (data.length === 2) {
    const value = decodeZigZagInt64Value(data[1]);
    return [value, value];
  }
  return [decodeZigZagInt64Value(data[2]), decodeZigZagInt64Value(data[3])];
}
var masks = /* @__PURE__ */ new Uint32Array(33);
masks[0] = 0;
for (let bitWidth = 1; bitWidth <= 32; bitWidth++) masks[bitWidth] = bitWidth === 32 ? 4294967295 : 4294967295 >>> 32 - bitWidth;
var MASKS = masks;
var DEFAULT_PAGE_SIZE = 65536;
function greatestMultiple(value, factor) {
  return value - value % factor;
}
function roundUpToMultipleOf32(value) {
  return greatestMultiple(value + 31, 32);
}
function normalizePageSize(pageSize) {
  if (!Number.isFinite(pageSize) || pageSize <= 0) return DEFAULT_PAGE_SIZE;
  const aligned = greatestMultiple(Math.floor(pageSize), 256);
  return aligned === 0 ? 256 : aligned;
}
function bswap32(value) {
  const x = value >>> 0;
  return ((x & 255) << 24 | (x & 65280) << 8 | x >>> 8 & 65280 | x >>> 24 & 255) >>> 0;
}
function fastUnpack32_2(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  out[op++] = in0 >>> 0 & 3;
  out[op++] = in0 >>> 2 & 3;
  out[op++] = in0 >>> 4 & 3;
  out[op++] = in0 >>> 6 & 3;
  out[op++] = in0 >>> 8 & 3;
  out[op++] = in0 >>> 10 & 3;
  out[op++] = in0 >>> 12 & 3;
  out[op++] = in0 >>> 14 & 3;
  out[op++] = in0 >>> 16 & 3;
  out[op++] = in0 >>> 18 & 3;
  out[op++] = in0 >>> 20 & 3;
  out[op++] = in0 >>> 22 & 3;
  out[op++] = in0 >>> 24 & 3;
  out[op++] = in0 >>> 26 & 3;
  out[op++] = in0 >>> 28 & 3;
  out[op++] = in0 >>> 30 & 3;
  out[op++] = in1 >>> 0 & 3;
  out[op++] = in1 >>> 2 & 3;
  out[op++] = in1 >>> 4 & 3;
  out[op++] = in1 >>> 6 & 3;
  out[op++] = in1 >>> 8 & 3;
  out[op++] = in1 >>> 10 & 3;
  out[op++] = in1 >>> 12 & 3;
  out[op++] = in1 >>> 14 & 3;
  out[op++] = in1 >>> 16 & 3;
  out[op++] = in1 >>> 18 & 3;
  out[op++] = in1 >>> 20 & 3;
  out[op++] = in1 >>> 22 & 3;
  out[op++] = in1 >>> 24 & 3;
  out[op++] = in1 >>> 26 & 3;
  out[op++] = in1 >>> 28 & 3;
  out[op] = in1 >>> 30 & 3;
}
function fastUnpack32_3(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  out[op++] = in0 >>> 0 & 7;
  out[op++] = in0 >>> 3 & 7;
  out[op++] = in0 >>> 6 & 7;
  out[op++] = in0 >>> 9 & 7;
  out[op++] = in0 >>> 12 & 7;
  out[op++] = in0 >>> 15 & 7;
  out[op++] = in0 >>> 18 & 7;
  out[op++] = in0 >>> 21 & 7;
  out[op++] = in0 >>> 24 & 7;
  out[op++] = in0 >>> 27 & 7;
  out[op++] = (in0 >>> 30 | (in1 & 1) << 2) & 7;
  out[op++] = in1 >>> 1 & 7;
  out[op++] = in1 >>> 4 & 7;
  out[op++] = in1 >>> 7 & 7;
  out[op++] = in1 >>> 10 & 7;
  out[op++] = in1 >>> 13 & 7;
  out[op++] = in1 >>> 16 & 7;
  out[op++] = in1 >>> 19 & 7;
  out[op++] = in1 >>> 22 & 7;
  out[op++] = in1 >>> 25 & 7;
  out[op++] = in1 >>> 28 & 7;
  out[op++] = (in1 >>> 31 | (in2 & 3) << 1) & 7;
  out[op++] = in2 >>> 2 & 7;
  out[op++] = in2 >>> 5 & 7;
  out[op++] = in2 >>> 8 & 7;
  out[op++] = in2 >>> 11 & 7;
  out[op++] = in2 >>> 14 & 7;
  out[op++] = in2 >>> 17 & 7;
  out[op++] = in2 >>> 20 & 7;
  out[op++] = in2 >>> 23 & 7;
  out[op++] = in2 >>> 26 & 7;
  out[op] = in2 >>> 29 & 7;
}
function fastUnpack32_4(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  out[op++] = in0 >>> 0 & 15;
  out[op++] = in0 >>> 4 & 15;
  out[op++] = in0 >>> 8 & 15;
  out[op++] = in0 >>> 12 & 15;
  out[op++] = in0 >>> 16 & 15;
  out[op++] = in0 >>> 20 & 15;
  out[op++] = in0 >>> 24 & 15;
  out[op++] = in0 >>> 28 & 15;
  out[op++] = in1 >>> 0 & 15;
  out[op++] = in1 >>> 4 & 15;
  out[op++] = in1 >>> 8 & 15;
  out[op++] = in1 >>> 12 & 15;
  out[op++] = in1 >>> 16 & 15;
  out[op++] = in1 >>> 20 & 15;
  out[op++] = in1 >>> 24 & 15;
  out[op++] = in1 >>> 28 & 15;
  out[op++] = in2 >>> 0 & 15;
  out[op++] = in2 >>> 4 & 15;
  out[op++] = in2 >>> 8 & 15;
  out[op++] = in2 >>> 12 & 15;
  out[op++] = in2 >>> 16 & 15;
  out[op++] = in2 >>> 20 & 15;
  out[op++] = in2 >>> 24 & 15;
  out[op++] = in2 >>> 28 & 15;
  out[op++] = in3 >>> 0 & 15;
  out[op++] = in3 >>> 4 & 15;
  out[op++] = in3 >>> 8 & 15;
  out[op++] = in3 >>> 12 & 15;
  out[op++] = in3 >>> 16 & 15;
  out[op++] = in3 >>> 20 & 15;
  out[op++] = in3 >>> 24 & 15;
  out[op] = in3 >>> 28 & 15;
}
function fastUnpack32_5(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  out[op++] = in0 >>> 0 & 31;
  out[op++] = in0 >>> 5 & 31;
  out[op++] = in0 >>> 10 & 31;
  out[op++] = in0 >>> 15 & 31;
  out[op++] = in0 >>> 20 & 31;
  out[op++] = in0 >>> 25 & 31;
  out[op++] = (in0 >>> 30 | (in1 & 7) << 2) & 31;
  out[op++] = in1 >>> 3 & 31;
  out[op++] = in1 >>> 8 & 31;
  out[op++] = in1 >>> 13 & 31;
  out[op++] = in1 >>> 18 & 31;
  out[op++] = in1 >>> 23 & 31;
  out[op++] = (in1 >>> 28 | (in2 & 1) << 4) & 31;
  out[op++] = in2 >>> 1 & 31;
  out[op++] = in2 >>> 6 & 31;
  out[op++] = in2 >>> 11 & 31;
  out[op++] = in2 >>> 16 & 31;
  out[op++] = in2 >>> 21 & 31;
  out[op++] = in2 >>> 26 & 31;
  out[op++] = (in2 >>> 31 | (in3 & 15) << 1) & 31;
  out[op++] = in3 >>> 4 & 31;
  out[op++] = in3 >>> 9 & 31;
  out[op++] = in3 >>> 14 & 31;
  out[op++] = in3 >>> 19 & 31;
  out[op++] = in3 >>> 24 & 31;
  out[op++] = (in3 >>> 29 | (in4 & 3) << 3) & 31;
  out[op++] = in4 >>> 2 & 31;
  out[op++] = in4 >>> 7 & 31;
  out[op++] = in4 >>> 12 & 31;
  out[op++] = in4 >>> 17 & 31;
  out[op++] = in4 >>> 22 & 31;
  out[op] = in4 >>> 27 & 31;
}
function fastUnpack32_6(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  out[op++] = in0 >>> 0 & 63;
  out[op++] = in0 >>> 6 & 63;
  out[op++] = in0 >>> 12 & 63;
  out[op++] = in0 >>> 18 & 63;
  out[op++] = in0 >>> 24 & 63;
  out[op++] = (in0 >>> 30 | (in1 & 15) << 2) & 63;
  out[op++] = in1 >>> 4 & 63;
  out[op++] = in1 >>> 10 & 63;
  out[op++] = in1 >>> 16 & 63;
  out[op++] = in1 >>> 22 & 63;
  out[op++] = (in1 >>> 28 | (in2 & 3) << 4) & 63;
  out[op++] = in2 >>> 2 & 63;
  out[op++] = in2 >>> 8 & 63;
  out[op++] = in2 >>> 14 & 63;
  out[op++] = in2 >>> 20 & 63;
  out[op++] = in2 >>> 26 & 63;
  out[op++] = in3 >>> 0 & 63;
  out[op++] = in3 >>> 6 & 63;
  out[op++] = in3 >>> 12 & 63;
  out[op++] = in3 >>> 18 & 63;
  out[op++] = in3 >>> 24 & 63;
  out[op++] = (in3 >>> 30 | (in4 & 15) << 2) & 63;
  out[op++] = in4 >>> 4 & 63;
  out[op++] = in4 >>> 10 & 63;
  out[op++] = in4 >>> 16 & 63;
  out[op++] = in4 >>> 22 & 63;
  out[op++] = (in4 >>> 28 | (in5 & 3) << 4) & 63;
  out[op++] = in5 >>> 2 & 63;
  out[op++] = in5 >>> 8 & 63;
  out[op++] = in5 >>> 14 & 63;
  out[op++] = in5 >>> 20 & 63;
  out[op] = in5 >>> 26 & 63;
}
function fastUnpack32_7(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  const in6 = inValues[inPos + 6] >>> 0;
  out[op++] = in0 >>> 0 & 127;
  out[op++] = in0 >>> 7 & 127;
  out[op++] = in0 >>> 14 & 127;
  out[op++] = in0 >>> 21 & 127;
  out[op++] = (in0 >>> 28 | (in1 & 7) << 4) & 127;
  out[op++] = in1 >>> 3 & 127;
  out[op++] = in1 >>> 10 & 127;
  out[op++] = in1 >>> 17 & 127;
  out[op++] = in1 >>> 24 & 127;
  out[op++] = (in1 >>> 31 | (in2 & 63) << 1) & 127;
  out[op++] = in2 >>> 6 & 127;
  out[op++] = in2 >>> 13 & 127;
  out[op++] = in2 >>> 20 & 127;
  out[op++] = (in2 >>> 27 | (in3 & 3) << 5) & 127;
  out[op++] = in3 >>> 2 & 127;
  out[op++] = in3 >>> 9 & 127;
  out[op++] = in3 >>> 16 & 127;
  out[op++] = in3 >>> 23 & 127;
  out[op++] = (in3 >>> 30 | (in4 & 31) << 2) & 127;
  out[op++] = in4 >>> 5 & 127;
  out[op++] = in4 >>> 12 & 127;
  out[op++] = in4 >>> 19 & 127;
  out[op++] = (in4 >>> 26 | (in5 & 1) << 6) & 127;
  out[op++] = in5 >>> 1 & 127;
  out[op++] = in5 >>> 8 & 127;
  out[op++] = in5 >>> 15 & 127;
  out[op++] = in5 >>> 22 & 127;
  out[op++] = (in5 >>> 29 | (in6 & 15) << 3) & 127;
  out[op++] = in6 >>> 4 & 127;
  out[op++] = in6 >>> 11 & 127;
  out[op++] = in6 >>> 18 & 127;
  out[op] = in6 >>> 25 & 127;
}
function fastUnpack32_8(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  const in6 = inValues[inPos + 6] >>> 0;
  const in7 = inValues[inPos + 7] >>> 0;
  out[op++] = in0 >>> 0 & 255;
  out[op++] = in0 >>> 8 & 255;
  out[op++] = in0 >>> 16 & 255;
  out[op++] = in0 >>> 24 & 255;
  out[op++] = in1 >>> 0 & 255;
  out[op++] = in1 >>> 8 & 255;
  out[op++] = in1 >>> 16 & 255;
  out[op++] = in1 >>> 24 & 255;
  out[op++] = in2 >>> 0 & 255;
  out[op++] = in2 >>> 8 & 255;
  out[op++] = in2 >>> 16 & 255;
  out[op++] = in2 >>> 24 & 255;
  out[op++] = in3 >>> 0 & 255;
  out[op++] = in3 >>> 8 & 255;
  out[op++] = in3 >>> 16 & 255;
  out[op++] = in3 >>> 24 & 255;
  out[op++] = in4 >>> 0 & 255;
  out[op++] = in4 >>> 8 & 255;
  out[op++] = in4 >>> 16 & 255;
  out[op++] = in4 >>> 24 & 255;
  out[op++] = in5 >>> 0 & 255;
  out[op++] = in5 >>> 8 & 255;
  out[op++] = in5 >>> 16 & 255;
  out[op++] = in5 >>> 24 & 255;
  out[op++] = in6 >>> 0 & 255;
  out[op++] = in6 >>> 8 & 255;
  out[op++] = in6 >>> 16 & 255;
  out[op++] = in6 >>> 24 & 255;
  out[op++] = in7 >>> 0 & 255;
  out[op++] = in7 >>> 8 & 255;
  out[op++] = in7 >>> 16 & 255;
  out[op] = in7 >>> 24 & 255;
}
function fastUnpack32_9(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  const in6 = inValues[inPos + 6] >>> 0;
  const in7 = inValues[inPos + 7] >>> 0;
  const in8 = inValues[inPos + 8] >>> 0;
  out[op++] = in0 >>> 0 & 511;
  out[op++] = in0 >>> 9 & 511;
  out[op++] = in0 >>> 18 & 511;
  out[op++] = (in0 >>> 27 | (in1 & 15) << 5) & 511;
  out[op++] = in1 >>> 4 & 511;
  out[op++] = in1 >>> 13 & 511;
  out[op++] = in1 >>> 22 & 511;
  out[op++] = (in1 >>> 31 | (in2 & 255) << 1) & 511;
  out[op++] = in2 >>> 8 & 511;
  out[op++] = in2 >>> 17 & 511;
  out[op++] = (in2 >>> 26 | (in3 & 7) << 6) & 511;
  out[op++] = in3 >>> 3 & 511;
  out[op++] = in3 >>> 12 & 511;
  out[op++] = in3 >>> 21 & 511;
  out[op++] = (in3 >>> 30 | (in4 & 127) << 2) & 511;
  out[op++] = in4 >>> 7 & 511;
  out[op++] = in4 >>> 16 & 511;
  out[op++] = (in4 >>> 25 | (in5 & 3) << 7) & 511;
  out[op++] = in5 >>> 2 & 511;
  out[op++] = in5 >>> 11 & 511;
  out[op++] = in5 >>> 20 & 511;
  out[op++] = (in5 >>> 29 | (in6 & 63) << 3) & 511;
  out[op++] = in6 >>> 6 & 511;
  out[op++] = in6 >>> 15 & 511;
  out[op++] = (in6 >>> 24 | (in7 & 1) << 8) & 511;
  out[op++] = in7 >>> 1 & 511;
  out[op++] = in7 >>> 10 & 511;
  out[op++] = in7 >>> 19 & 511;
  out[op++] = (in7 >>> 28 | (in8 & 31) << 4) & 511;
  out[op++] = in8 >>> 5 & 511;
  out[op++] = in8 >>> 14 & 511;
  out[op] = in8 >>> 23 & 511;
}
function fastUnpack32_10(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  const in6 = inValues[inPos + 6] >>> 0;
  const in7 = inValues[inPos + 7] >>> 0;
  const in8 = inValues[inPos + 8] >>> 0;
  const in9 = inValues[inPos + 9] >>> 0;
  out[op++] = in0 >>> 0 & 1023;
  out[op++] = in0 >>> 10 & 1023;
  out[op++] = in0 >>> 20 & 1023;
  out[op++] = (in0 >>> 30 | (in1 & 255) << 2) & 1023;
  out[op++] = in1 >>> 8 & 1023;
  out[op++] = in1 >>> 18 & 1023;
  out[op++] = (in1 >>> 28 | (in2 & 63) << 4) & 1023;
  out[op++] = in2 >>> 6 & 1023;
  out[op++] = in2 >>> 16 & 1023;
  out[op++] = (in2 >>> 26 | (in3 & 15) << 6) & 1023;
  out[op++] = in3 >>> 4 & 1023;
  out[op++] = in3 >>> 14 & 1023;
  out[op++] = (in3 >>> 24 | (in4 & 3) << 8) & 1023;
  out[op++] = in4 >>> 2 & 1023;
  out[op++] = in4 >>> 12 & 1023;
  out[op++] = in4 >>> 22 & 1023;
  out[op++] = in5 >>> 0 & 1023;
  out[op++] = in5 >>> 10 & 1023;
  out[op++] = in5 >>> 20 & 1023;
  out[op++] = (in5 >>> 30 | (in6 & 255) << 2) & 1023;
  out[op++] = in6 >>> 8 & 1023;
  out[op++] = in6 >>> 18 & 1023;
  out[op++] = (in6 >>> 28 | (in7 & 63) << 4) & 1023;
  out[op++] = in7 >>> 6 & 1023;
  out[op++] = in7 >>> 16 & 1023;
  out[op++] = (in7 >>> 26 | (in8 & 15) << 6) & 1023;
  out[op++] = in8 >>> 4 & 1023;
  out[op++] = in8 >>> 14 & 1023;
  out[op++] = (in8 >>> 24 | (in9 & 3) << 8) & 1023;
  out[op++] = in9 >>> 2 & 1023;
  out[op++] = in9 >>> 12 & 1023;
  out[op] = in9 >>> 22 & 1023;
}
function fastUnpack32_11(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  const in6 = inValues[inPos + 6] >>> 0;
  const in7 = inValues[inPos + 7] >>> 0;
  const in8 = inValues[inPos + 8] >>> 0;
  const in9 = inValues[inPos + 9] >>> 0;
  const in10 = inValues[inPos + 10] >>> 0;
  out[op++] = in0 >>> 0 & 2047;
  out[op++] = in0 >>> 11 & 2047;
  out[op++] = (in0 >>> 22 | (in1 & 1) << 10) & 2047;
  out[op++] = in1 >>> 1 & 2047;
  out[op++] = in1 >>> 12 & 2047;
  out[op++] = (in1 >>> 23 | (in2 & 3) << 9) & 2047;
  out[op++] = in2 >>> 2 & 2047;
  out[op++] = in2 >>> 13 & 2047;
  out[op++] = (in2 >>> 24 | (in3 & 7) << 8) & 2047;
  out[op++] = in3 >>> 3 & 2047;
  out[op++] = in3 >>> 14 & 2047;
  out[op++] = (in3 >>> 25 | (in4 & 15) << 7) & 2047;
  out[op++] = in4 >>> 4 & 2047;
  out[op++] = in4 >>> 15 & 2047;
  out[op++] = (in4 >>> 26 | (in5 & 31) << 6) & 2047;
  out[op++] = in5 >>> 5 & 2047;
  out[op++] = in5 >>> 16 & 2047;
  out[op++] = (in5 >>> 27 | (in6 & 63) << 5) & 2047;
  out[op++] = in6 >>> 6 & 2047;
  out[op++] = in6 >>> 17 & 2047;
  out[op++] = (in6 >>> 28 | (in7 & 127) << 4) & 2047;
  out[op++] = in7 >>> 7 & 2047;
  out[op++] = in7 >>> 18 & 2047;
  out[op++] = (in7 >>> 29 | (in8 & 255) << 3) & 2047;
  out[op++] = in8 >>> 8 & 2047;
  out[op++] = in8 >>> 19 & 2047;
  out[op++] = (in8 >>> 30 | (in9 & 511) << 2) & 2047;
  out[op++] = in9 >>> 9 & 2047;
  out[op++] = in9 >>> 20 & 2047;
  out[op++] = (in9 >>> 31 | (in10 & 1023) << 1) & 2047;
  out[op++] = in10 >>> 10 & 2047;
  out[op] = in10 >>> 21 & 2047;
}
function fastUnpack32_12(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  const in6 = inValues[inPos + 6] >>> 0;
  const in7 = inValues[inPos + 7] >>> 0;
  const in8 = inValues[inPos + 8] >>> 0;
  const in9 = inValues[inPos + 9] >>> 0;
  const in10 = inValues[inPos + 10] >>> 0;
  const in11 = inValues[inPos + 11] >>> 0;
  out[op++] = in0 >>> 0 & 4095;
  out[op++] = in0 >>> 12 & 4095;
  out[op++] = (in0 >>> 24 | (in1 & 15) << 8) & 4095;
  out[op++] = in1 >>> 4 & 4095;
  out[op++] = in1 >>> 16 & 4095;
  out[op++] = (in1 >>> 28 | (in2 & 255) << 4) & 4095;
  out[op++] = in2 >>> 8 & 4095;
  out[op++] = in2 >>> 20 & 4095;
  out[op++] = in3 >>> 0 & 4095;
  out[op++] = in3 >>> 12 & 4095;
  out[op++] = (in3 >>> 24 | (in4 & 15) << 8) & 4095;
  out[op++] = in4 >>> 4 & 4095;
  out[op++] = in4 >>> 16 & 4095;
  out[op++] = (in4 >>> 28 | (in5 & 255) << 4) & 4095;
  out[op++] = in5 >>> 8 & 4095;
  out[op++] = in5 >>> 20 & 4095;
  out[op++] = in6 >>> 0 & 4095;
  out[op++] = in6 >>> 12 & 4095;
  out[op++] = (in6 >>> 24 | (in7 & 15) << 8) & 4095;
  out[op++] = in7 >>> 4 & 4095;
  out[op++] = in7 >>> 16 & 4095;
  out[op++] = (in7 >>> 28 | (in8 & 255) << 4) & 4095;
  out[op++] = in8 >>> 8 & 4095;
  out[op++] = in8 >>> 20 & 4095;
  out[op++] = in9 >>> 0 & 4095;
  out[op++] = in9 >>> 12 & 4095;
  out[op++] = (in9 >>> 24 | (in10 & 15) << 8) & 4095;
  out[op++] = in10 >>> 4 & 4095;
  out[op++] = in10 >>> 16 & 4095;
  out[op++] = (in10 >>> 28 | (in11 & 255) << 4) & 4095;
  out[op++] = in11 >>> 8 & 4095;
  out[op] = in11 >>> 20 & 4095;
}
function fastUnpack32_16(inValues, inPos, out, outPos) {
  let op = outPos;
  const in0 = inValues[inPos] >>> 0;
  const in1 = inValues[inPos + 1] >>> 0;
  const in2 = inValues[inPos + 2] >>> 0;
  const in3 = inValues[inPos + 3] >>> 0;
  const in4 = inValues[inPos + 4] >>> 0;
  const in5 = inValues[inPos + 5] >>> 0;
  const in6 = inValues[inPos + 6] >>> 0;
  const in7 = inValues[inPos + 7] >>> 0;
  const in8 = inValues[inPos + 8] >>> 0;
  const in9 = inValues[inPos + 9] >>> 0;
  const in10 = inValues[inPos + 10] >>> 0;
  const in11 = inValues[inPos + 11] >>> 0;
  const in12 = inValues[inPos + 12] >>> 0;
  const in13 = inValues[inPos + 13] >>> 0;
  const in14 = inValues[inPos + 14] >>> 0;
  const in15 = inValues[inPos + 15] >>> 0;
  out[op++] = in0 >>> 0 & 65535;
  out[op++] = in0 >>> 16 & 65535;
  out[op++] = in1 >>> 0 & 65535;
  out[op++] = in1 >>> 16 & 65535;
  out[op++] = in2 >>> 0 & 65535;
  out[op++] = in2 >>> 16 & 65535;
  out[op++] = in3 >>> 0 & 65535;
  out[op++] = in3 >>> 16 & 65535;
  out[op++] = in4 >>> 0 & 65535;
  out[op++] = in4 >>> 16 & 65535;
  out[op++] = in5 >>> 0 & 65535;
  out[op++] = in5 >>> 16 & 65535;
  out[op++] = in6 >>> 0 & 65535;
  out[op++] = in6 >>> 16 & 65535;
  out[op++] = in7 >>> 0 & 65535;
  out[op++] = in7 >>> 16 & 65535;
  out[op++] = in8 >>> 0 & 65535;
  out[op++] = in8 >>> 16 & 65535;
  out[op++] = in9 >>> 0 & 65535;
  out[op++] = in9 >>> 16 & 65535;
  out[op++] = in10 >>> 0 & 65535;
  out[op++] = in10 >>> 16 & 65535;
  out[op++] = in11 >>> 0 & 65535;
  out[op++] = in11 >>> 16 & 65535;
  out[op++] = in12 >>> 0 & 65535;
  out[op++] = in12 >>> 16 & 65535;
  out[op++] = in13 >>> 0 & 65535;
  out[op++] = in13 >>> 16 & 65535;
  out[op++] = in14 >>> 0 & 65535;
  out[op++] = in14 >>> 16 & 65535;
  out[op++] = in15 >>> 0 & 65535;
  out[op] = in15 >>> 16 & 65535;
}
function fastUnpack256_1(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 1;
    out[op++] = in0 >>> 1 & 1;
    out[op++] = in0 >>> 2 & 1;
    out[op++] = in0 >>> 3 & 1;
    out[op++] = in0 >>> 4 & 1;
    out[op++] = in0 >>> 5 & 1;
    out[op++] = in0 >>> 6 & 1;
    out[op++] = in0 >>> 7 & 1;
    out[op++] = in0 >>> 8 & 1;
    out[op++] = in0 >>> 9 & 1;
    out[op++] = in0 >>> 10 & 1;
    out[op++] = in0 >>> 11 & 1;
    out[op++] = in0 >>> 12 & 1;
    out[op++] = in0 >>> 13 & 1;
    out[op++] = in0 >>> 14 & 1;
    out[op++] = in0 >>> 15 & 1;
    out[op++] = in0 >>> 16 & 1;
    out[op++] = in0 >>> 17 & 1;
    out[op++] = in0 >>> 18 & 1;
    out[op++] = in0 >>> 19 & 1;
    out[op++] = in0 >>> 20 & 1;
    out[op++] = in0 >>> 21 & 1;
    out[op++] = in0 >>> 22 & 1;
    out[op++] = in0 >>> 23 & 1;
    out[op++] = in0 >>> 24 & 1;
    out[op++] = in0 >>> 25 & 1;
    out[op++] = in0 >>> 26 & 1;
    out[op++] = in0 >>> 27 & 1;
    out[op++] = in0 >>> 28 & 1;
    out[op++] = in0 >>> 29 & 1;
    out[op++] = in0 >>> 30 & 1;
    out[op++] = in0 >>> 31 & 1;
  }
}
function fastUnpack256_2(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    const in1 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 3;
    out[op++] = in0 >>> 2 & 3;
    out[op++] = in0 >>> 4 & 3;
    out[op++] = in0 >>> 6 & 3;
    out[op++] = in0 >>> 8 & 3;
    out[op++] = in0 >>> 10 & 3;
    out[op++] = in0 >>> 12 & 3;
    out[op++] = in0 >>> 14 & 3;
    out[op++] = in0 >>> 16 & 3;
    out[op++] = in0 >>> 18 & 3;
    out[op++] = in0 >>> 20 & 3;
    out[op++] = in0 >>> 22 & 3;
    out[op++] = in0 >>> 24 & 3;
    out[op++] = in0 >>> 26 & 3;
    out[op++] = in0 >>> 28 & 3;
    out[op++] = in0 >>> 30 & 3;
    out[op++] = in1 >>> 0 & 3;
    out[op++] = in1 >>> 2 & 3;
    out[op++] = in1 >>> 4 & 3;
    out[op++] = in1 >>> 6 & 3;
    out[op++] = in1 >>> 8 & 3;
    out[op++] = in1 >>> 10 & 3;
    out[op++] = in1 >>> 12 & 3;
    out[op++] = in1 >>> 14 & 3;
    out[op++] = in1 >>> 16 & 3;
    out[op++] = in1 >>> 18 & 3;
    out[op++] = in1 >>> 20 & 3;
    out[op++] = in1 >>> 22 & 3;
    out[op++] = in1 >>> 24 & 3;
    out[op++] = in1 >>> 26 & 3;
    out[op++] = in1 >>> 28 & 3;
    out[op++] = in1 >>> 30 & 3;
  }
}
function fastUnpack256_3(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    const in1 = inValues[ip++] >>> 0;
    const in2 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 7;
    out[op++] = in0 >>> 3 & 7;
    out[op++] = in0 >>> 6 & 7;
    out[op++] = in0 >>> 9 & 7;
    out[op++] = in0 >>> 12 & 7;
    out[op++] = in0 >>> 15 & 7;
    out[op++] = in0 >>> 18 & 7;
    out[op++] = in0 >>> 21 & 7;
    out[op++] = in0 >>> 24 & 7;
    out[op++] = in0 >>> 27 & 7;
    out[op++] = (in0 >>> 30 | (in1 & 1) << 2) & 7;
    out[op++] = in1 >>> 1 & 7;
    out[op++] = in1 >>> 4 & 7;
    out[op++] = in1 >>> 7 & 7;
    out[op++] = in1 >>> 10 & 7;
    out[op++] = in1 >>> 13 & 7;
    out[op++] = in1 >>> 16 & 7;
    out[op++] = in1 >>> 19 & 7;
    out[op++] = in1 >>> 22 & 7;
    out[op++] = in1 >>> 25 & 7;
    out[op++] = in1 >>> 28 & 7;
    out[op++] = (in1 >>> 31 | (in2 & 3) << 1) & 7;
    out[op++] = in2 >>> 2 & 7;
    out[op++] = in2 >>> 5 & 7;
    out[op++] = in2 >>> 8 & 7;
    out[op++] = in2 >>> 11 & 7;
    out[op++] = in2 >>> 14 & 7;
    out[op++] = in2 >>> 17 & 7;
    out[op++] = in2 >>> 20 & 7;
    out[op++] = in2 >>> 23 & 7;
    out[op++] = in2 >>> 26 & 7;
    out[op++] = in2 >>> 29 & 7;
  }
}
function fastUnpack256_4(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    const in1 = inValues[ip++] >>> 0;
    const in2 = inValues[ip++] >>> 0;
    const in3 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 15;
    out[op++] = in0 >>> 4 & 15;
    out[op++] = in0 >>> 8 & 15;
    out[op++] = in0 >>> 12 & 15;
    out[op++] = in0 >>> 16 & 15;
    out[op++] = in0 >>> 20 & 15;
    out[op++] = in0 >>> 24 & 15;
    out[op++] = in0 >>> 28 & 15;
    out[op++] = in1 >>> 0 & 15;
    out[op++] = in1 >>> 4 & 15;
    out[op++] = in1 >>> 8 & 15;
    out[op++] = in1 >>> 12 & 15;
    out[op++] = in1 >>> 16 & 15;
    out[op++] = in1 >>> 20 & 15;
    out[op++] = in1 >>> 24 & 15;
    out[op++] = in1 >>> 28 & 15;
    out[op++] = in2 >>> 0 & 15;
    out[op++] = in2 >>> 4 & 15;
    out[op++] = in2 >>> 8 & 15;
    out[op++] = in2 >>> 12 & 15;
    out[op++] = in2 >>> 16 & 15;
    out[op++] = in2 >>> 20 & 15;
    out[op++] = in2 >>> 24 & 15;
    out[op++] = in2 >>> 28 & 15;
    out[op++] = in3 >>> 0 & 15;
    out[op++] = in3 >>> 4 & 15;
    out[op++] = in3 >>> 8 & 15;
    out[op++] = in3 >>> 12 & 15;
    out[op++] = in3 >>> 16 & 15;
    out[op++] = in3 >>> 20 & 15;
    out[op++] = in3 >>> 24 & 15;
    out[op++] = in3 >>> 28 & 15;
  }
}
function fastUnpack256_5(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    const in1 = inValues[ip++] >>> 0;
    const in2 = inValues[ip++] >>> 0;
    const in3 = inValues[ip++] >>> 0;
    const in4 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 31;
    out[op++] = in0 >>> 5 & 31;
    out[op++] = in0 >>> 10 & 31;
    out[op++] = in0 >>> 15 & 31;
    out[op++] = in0 >>> 20 & 31;
    out[op++] = in0 >>> 25 & 31;
    out[op++] = (in0 >>> 30 | (in1 & 7) << 2) & 31;
    out[op++] = in1 >>> 3 & 31;
    out[op++] = in1 >>> 8 & 31;
    out[op++] = in1 >>> 13 & 31;
    out[op++] = in1 >>> 18 & 31;
    out[op++] = in1 >>> 23 & 31;
    out[op++] = (in1 >>> 28 | (in2 & 1) << 4) & 31;
    out[op++] = in2 >>> 1 & 31;
    out[op++] = in2 >>> 6 & 31;
    out[op++] = in2 >>> 11 & 31;
    out[op++] = in2 >>> 16 & 31;
    out[op++] = in2 >>> 21 & 31;
    out[op++] = in2 >>> 26 & 31;
    out[op++] = (in2 >>> 31 | (in3 & 15) << 1) & 31;
    out[op++] = in3 >>> 4 & 31;
    out[op++] = in3 >>> 9 & 31;
    out[op++] = in3 >>> 14 & 31;
    out[op++] = in3 >>> 19 & 31;
    out[op++] = in3 >>> 24 & 31;
    out[op++] = (in3 >>> 29 | (in4 & 3) << 3) & 31;
    out[op++] = in4 >>> 2 & 31;
    out[op++] = in4 >>> 7 & 31;
    out[op++] = in4 >>> 12 & 31;
    out[op++] = in4 >>> 17 & 31;
    out[op++] = in4 >>> 22 & 31;
    out[op++] = in4 >>> 27 & 31;
  }
}
function fastUnpack256_6(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    const in1 = inValues[ip++] >>> 0;
    const in2 = inValues[ip++] >>> 0;
    const in3 = inValues[ip++] >>> 0;
    const in4 = inValues[ip++] >>> 0;
    const in5 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 63;
    out[op++] = in0 >>> 6 & 63;
    out[op++] = in0 >>> 12 & 63;
    out[op++] = in0 >>> 18 & 63;
    out[op++] = in0 >>> 24 & 63;
    out[op++] = (in0 >>> 30 | (in1 & 15) << 2) & 63;
    out[op++] = in1 >>> 4 & 63;
    out[op++] = in1 >>> 10 & 63;
    out[op++] = in1 >>> 16 & 63;
    out[op++] = in1 >>> 22 & 63;
    out[op++] = (in1 >>> 28 | (in2 & 3) << 4) & 63;
    out[op++] = in2 >>> 2 & 63;
    out[op++] = in2 >>> 8 & 63;
    out[op++] = in2 >>> 14 & 63;
    out[op++] = in2 >>> 20 & 63;
    out[op++] = in2 >>> 26 & 63;
    out[op++] = in3 >>> 0 & 63;
    out[op++] = in3 >>> 6 & 63;
    out[op++] = in3 >>> 12 & 63;
    out[op++] = in3 >>> 18 & 63;
    out[op++] = in3 >>> 24 & 63;
    out[op++] = (in3 >>> 30 | (in4 & 15) << 2) & 63;
    out[op++] = in4 >>> 4 & 63;
    out[op++] = in4 >>> 10 & 63;
    out[op++] = in4 >>> 16 & 63;
    out[op++] = in4 >>> 22 & 63;
    out[op++] = (in4 >>> 28 | (in5 & 3) << 4) & 63;
    out[op++] = in5 >>> 2 & 63;
    out[op++] = in5 >>> 8 & 63;
    out[op++] = in5 >>> 14 & 63;
    out[op++] = in5 >>> 20 & 63;
    out[op++] = in5 >>> 26 & 63;
  }
}
function fastUnpack256_7(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    const in1 = inValues[ip++] >>> 0;
    const in2 = inValues[ip++] >>> 0;
    const in3 = inValues[ip++] >>> 0;
    const in4 = inValues[ip++] >>> 0;
    const in5 = inValues[ip++] >>> 0;
    const in6 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 127;
    out[op++] = in0 >>> 7 & 127;
    out[op++] = in0 >>> 14 & 127;
    out[op++] = in0 >>> 21 & 127;
    out[op++] = (in0 >>> 28 | (in1 & 7) << 4) & 127;
    out[op++] = in1 >>> 3 & 127;
    out[op++] = in1 >>> 10 & 127;
    out[op++] = in1 >>> 17 & 127;
    out[op++] = in1 >>> 24 & 127;
    out[op++] = (in1 >>> 31 | (in2 & 63) << 1) & 127;
    out[op++] = in2 >>> 6 & 127;
    out[op++] = in2 >>> 13 & 127;
    out[op++] = in2 >>> 20 & 127;
    out[op++] = (in2 >>> 27 | (in3 & 3) << 5) & 127;
    out[op++] = in3 >>> 2 & 127;
    out[op++] = in3 >>> 9 & 127;
    out[op++] = in3 >>> 16 & 127;
    out[op++] = in3 >>> 23 & 127;
    out[op++] = (in3 >>> 30 | (in4 & 31) << 2) & 127;
    out[op++] = in4 >>> 5 & 127;
    out[op++] = in4 >>> 12 & 127;
    out[op++] = in4 >>> 19 & 127;
    out[op++] = (in4 >>> 26 | (in5 & 1) << 6) & 127;
    out[op++] = in5 >>> 1 & 127;
    out[op++] = in5 >>> 8 & 127;
    out[op++] = in5 >>> 15 & 127;
    out[op++] = in5 >>> 22 & 127;
    out[op++] = (in5 >>> 29 | (in6 & 15) << 3) & 127;
    out[op++] = in6 >>> 4 & 127;
    out[op++] = in6 >>> 11 & 127;
    out[op++] = in6 >>> 18 & 127;
    out[op++] = in6 >>> 25 & 127;
  }
}
function fastUnpack256_8(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let c = 0; c < 8; c++) {
    const in0 = inValues[ip++] >>> 0;
    const in1 = inValues[ip++] >>> 0;
    const in2 = inValues[ip++] >>> 0;
    const in3 = inValues[ip++] >>> 0;
    const in4 = inValues[ip++] >>> 0;
    const in5 = inValues[ip++] >>> 0;
    const in6 = inValues[ip++] >>> 0;
    const in7 = inValues[ip++] >>> 0;
    out[op++] = in0 >>> 0 & 255;
    out[op++] = in0 >>> 8 & 255;
    out[op++] = in0 >>> 16 & 255;
    out[op++] = in0 >>> 24 & 255;
    out[op++] = in1 >>> 0 & 255;
    out[op++] = in1 >>> 8 & 255;
    out[op++] = in1 >>> 16 & 255;
    out[op++] = in1 >>> 24 & 255;
    out[op++] = in2 >>> 0 & 255;
    out[op++] = in2 >>> 8 & 255;
    out[op++] = in2 >>> 16 & 255;
    out[op++] = in2 >>> 24 & 255;
    out[op++] = in3 >>> 0 & 255;
    out[op++] = in3 >>> 8 & 255;
    out[op++] = in3 >>> 16 & 255;
    out[op++] = in3 >>> 24 & 255;
    out[op++] = in4 >>> 0 & 255;
    out[op++] = in4 >>> 8 & 255;
    out[op++] = in4 >>> 16 & 255;
    out[op++] = in4 >>> 24 & 255;
    out[op++] = in5 >>> 0 & 255;
    out[op++] = in5 >>> 8 & 255;
    out[op++] = in5 >>> 16 & 255;
    out[op++] = in5 >>> 24 & 255;
    out[op++] = in6 >>> 0 & 255;
    out[op++] = in6 >>> 8 & 255;
    out[op++] = in6 >>> 16 & 255;
    out[op++] = in6 >>> 24 & 255;
    out[op++] = in7 >>> 0 & 255;
    out[op++] = in7 >>> 8 & 255;
    out[op++] = in7 >>> 16 & 255;
    out[op++] = in7 >>> 24 & 255;
  }
}
function fastUnpack256_16(inValues, inPos, out, outPos) {
  let op = outPos;
  let ip = inPos;
  for (let i = 0; i < 128; i++) {
    const in0 = inValues[ip++] >>> 0;
    out[op++] = in0 & 65535;
    out[op++] = in0 >>> 16 & 65535;
  }
}
function fastUnpack256_Generic(inValues, inPos, out, outPos, bitWidth) {
  const mask = MASKS[bitWidth] >>> 0;
  let inputWordIndex = inPos;
  let bitOffset = 0;
  let currentWord = inValues[inputWordIndex] >>> 0;
  let op = outPos;
  for (let c = 0; c < 8; c++) {
    for (let i = 0; i < 32; i++) if (bitOffset + bitWidth <= 32) {
      const value = currentWord >>> bitOffset & mask;
      out[op + i] = value | 0;
      bitOffset += bitWidth;
      if (bitOffset === 32) {
        bitOffset = 0;
        inputWordIndex++;
        if (i !== 31) currentWord = inValues[inputWordIndex] >>> 0;
      }
    } else {
      const lowBits = 32 - bitOffset;
      const low = currentWord >>> bitOffset;
      inputWordIndex++;
      currentWord = inValues[inputWordIndex] >>> 0;
      const highBits = bitWidth - lowBits;
      const highMask = -1 >>> 32 - highBits >>> 0;
      const value = (low | (currentWord & highMask) << lowBits) & mask;
      out[op + i] = value | 0;
      bitOffset = highBits;
    }
    op += 32;
    bitOffset = 0;
    if (c < 7) currentWord = inValues[inputWordIndex] >>> 0;
  }
}
var MAX_BIT_WIDTH = 32;
var BIT_WIDTH_SLOTS = 33;
var PAGE_SIZE = normalizePageSize(DEFAULT_PAGE_SIZE);
var BYTE_CONTAINER_SIZE = 3 * PAGE_SIZE / 256 + PAGE_SIZE | 0;
var MAX_VALUES_PER_WORD = 1024;
function createDecoderWorkspace() {
  const byteContainer = new Uint8Array(BYTE_CONTAINER_SIZE);
  return {
    dataToBePacked: new Array(BIT_WIDTH_SLOTS),
    dataPointers: new Int32Array(BIT_WIDTH_SLOTS),
    byteContainer,
    byteContainerI32: new Int32Array(byteContainer.buffer, byteContainer.byteOffset, byteContainer.byteLength >>> 2),
    exceptionSizes: new Int32Array(BIT_WIDTH_SLOTS)
  };
}
function createFastPforWireDecodeWorkspace(initialEncodedWordCapacity = 16) {
  if (initialEncodedWordCapacity < 0) throw new RangeError(`initialEncodedWordCapacity must be >= 0, got ${initialEncodedWordCapacity}`);
  const capacity = Math.max(16, initialEncodedWordCapacity | 0);
  return {
    encodedWords: new Uint32Array(capacity),
    decoderWorkspace: createDecoderWorkspace()
  };
}
function ensureFastPforWireEncodedWordsCapacity(workspace, requiredWordCount) {
  if (requiredWordCount <= workspace.encodedWords.length) return workspace.encodedWords;
  const next = new Uint32Array(Math.max(16, requiredWordCount * 2));
  workspace.encodedWords = next;
  return next;
}
function materializeByteContainer(inValues, byteContainerStart, byteSize, workspace) {
  if (workspace.byteContainer.length < byteSize) {
    workspace.byteContainer = new Uint8Array(byteSize * 2);
    workspace.byteContainerI32 = void 0;
  }
  const byteContainer = workspace.byteContainer;
  const numFullInts = byteSize >>> 2;
  if ((byteContainer.byteOffset & 3) === 0) {
    let intView = workspace.byteContainerI32;
    if (!intView || intView.buffer !== byteContainer.buffer || intView.byteOffset !== byteContainer.byteOffset || intView.length < numFullInts) intView = workspace.byteContainerI32 = new Int32Array(byteContainer.buffer, byteContainer.byteOffset, byteContainer.byteLength >>> 2);
    intView.set(inValues.subarray(byteContainerStart, byteContainerStart + numFullInts));
  } else for (let i = 0; i < numFullInts; i = i + 1 | 0) {
    const val = inValues[byteContainerStart + i | 0] | 0;
    const base = i << 2;
    byteContainer[base] = val & 255;
    byteContainer[base + 1 | 0] = val >>> 8 & 255;
    byteContainer[base + 2 | 0] = val >>> 16 & 255;
    byteContainer[base + 3 | 0] = val >>> 24 & 255;
  }
  const remainder = byteSize & 3;
  if (remainder > 0) {
    const lastVal = inValues[byteContainerStart + numFullInts | 0] | 0;
    const base = numFullInts << 2;
    for (let r = 0; r < remainder; r = r + 1 | 0) byteContainer[base + r | 0] = lastVal >>> (r << 3) & 255;
  }
  return byteContainer;
}
function unpackExceptionStreams(inValues, inExcept, workspace) {
  const bitmap = inValues[inExcept++] | 0;
  const dataToBePacked = workspace.dataToBePacked;
  workspace.exceptionSizes.fill(0);
  for (let bitWidth = 2; bitWidth <= MAX_BIT_WIDTH; bitWidth = bitWidth + 1 | 0) {
    if ((bitmap >>> bitWidth - 1 & 1) === 0) continue;
    if (inExcept >= inValues.length) throw new Error(`FastPFOR decode: truncated exception stream header (bitWidth=${bitWidth}, streamWordIndex=${inExcept}, needWords=1, availableWords=${inValues.length - inExcept}, encodedWords=${inValues.length})`);
    const size = inValues[inExcept++] >>> 0;
    const roundedUp = roundUpToMultipleOf32(size);
    const wordsNeeded = Math.ceil(size * bitWidth / 32);
    if (inExcept + wordsNeeded > inValues.length) throw new Error(`FastPFOR decode: truncated exception stream (bitWidth=${bitWidth}, size=${size}, streamWordIndex=${inExcept}, needWords=${wordsNeeded}, availableWords=${inValues.length - inExcept}, encodedWords=${inValues.length})`);
    if (size > PAGE_SIZE) throw new Error(`FastPFOR decode: exception stream of ${size} values for bitWidth=${bitWidth} exceeds the page size ${PAGE_SIZE}`);
    let exceptionStream = dataToBePacked[bitWidth];
    if (!exceptionStream || exceptionStream.length < roundedUp) exceptionStream = dataToBePacked[bitWidth] = new Uint32Array(roundedUp);
    let j = 0;
    for (; j < size; j = j + 32 | 0) {
      fastUnpack32(inValues, inExcept, exceptionStream, j, bitWidth);
      inExcept = inExcept + bitWidth | 0;
    }
    const overflow = j - size | 0;
    inExcept = inExcept - (overflow * bitWidth >>> 5) | 0;
    workspace.exceptionSizes[bitWidth] = size;
  }
  return inExcept;
}
function unpackBlock256(inValues, inPos, out, outPos, bitWidth) {
  switch (bitWidth) {
    case 1:
      fastUnpack256_1(inValues, inPos, out, outPos);
      break;
    case 2:
      fastUnpack256_2(inValues, inPos, out, outPos);
      break;
    case 3:
      fastUnpack256_3(inValues, inPos, out, outPos);
      break;
    case 4:
      fastUnpack256_4(inValues, inPos, out, outPos);
      break;
    case 5:
      fastUnpack256_5(inValues, inPos, out, outPos);
      break;
    case 6:
      fastUnpack256_6(inValues, inPos, out, outPos);
      break;
    case 7:
      fastUnpack256_7(inValues, inPos, out, outPos);
      break;
    case 8:
      fastUnpack256_8(inValues, inPos, out, outPos);
      break;
    case 16:
      fastUnpack256_16(inValues, inPos, out, outPos);
      break;
    default:
      fastUnpack256_Generic(inValues, inPos, out, outPos, bitWidth);
  }
  return inPos + (bitWidth << 3) | 0;
}
function readBlockHeader(byteContainer, byteContainerLen, bytePosIn, block) {
  if (bytePosIn + 2 > byteContainerLen) throw new Error(`FastPFOR decode: byteContainer underflow at block=${block} (need 2 bytes for [bitWidth, exceptionCount], bytePos=${bytePosIn}, byteSize=${byteContainerLen})`);
  const bitWidth = byteContainer[bytePosIn++];
  const exceptionCount = byteContainer[bytePosIn++];
  if (bitWidth > MAX_BIT_WIDTH) throw new Error(`FastPFOR decode: invalid bitWidth=${bitWidth} at block=${block} (expected 0..${MAX_BIT_WIDTH}). This likely indicates corrupted or truncated input.`);
  return {
    bitWidth,
    exceptionCount,
    bytePosIn
  };
}
function readBlockExceptionHeader(byteContainer, byteContainerLen, bytePosIn, bitWidth, exceptionCount, block) {
  if (bytePosIn + 1 > byteContainerLen) throw new Error(`FastPFOR decode: exception header underflow at block=${block} (need 1 byte for maxBits, bytePos=${bytePosIn}, byteSize=${byteContainerLen})`);
  const maxBits = byteContainer[bytePosIn++];
  if (maxBits < bitWidth || maxBits > MAX_BIT_WIDTH) throw new Error(`FastPFOR decode: invalid maxBits=${maxBits} at block=${block} (bitWidth=${bitWidth}, expected ${bitWidth}..${MAX_BIT_WIDTH})`);
  const exceptionBitWidth = maxBits - bitWidth | 0;
  if (exceptionBitWidth < 1 || exceptionBitWidth > MAX_BIT_WIDTH) throw new Error(`FastPFOR decode: invalid exceptionBitWidth=${exceptionBitWidth} at block=${block} (bitWidth=${bitWidth}, maxBits=${maxBits})`);
  if (bytePosIn + exceptionCount > byteContainerLen) throw new Error(`FastPFOR decode: exception positions underflow at block=${block} (need=${exceptionCount}, have=${byteContainerLen - bytePosIn})`);
  return {
    maxBits,
    exceptionBitWidth,
    bytePosIn
  };
}
function applyBlockExceptions(out, blockOutPos, bitWidth, exceptionCount, byteContainer, byteContainerLen, bytePosIn, workspace, block) {
  const { maxBits, exceptionBitWidth, bytePosIn: afterHeaderPos } = readBlockExceptionHeader(byteContainer, byteContainerLen, bytePosIn, bitWidth, exceptionCount, block);
  bytePosIn = afterHeaderPos;
  if (exceptionBitWidth === 1) {
    const shift = 1 << bitWidth;
    for (let k = 0; k < exceptionCount; k = k + 1 | 0) {
      const pos = byteContainer[bytePosIn++];
      out[pos + blockOutPos | 0] |= shift;
    }
    return bytePosIn;
  }
  const exceptionValues = workspace.dataToBePacked[exceptionBitWidth];
  if (!exceptionValues) throw new Error(`FastPFOR decode: missing exception stream for exceptionBitWidth=${exceptionBitWidth} (bitWidth=${bitWidth}, maxBits=${maxBits}) at block ${block}`);
  const exceptionPointers = workspace.dataPointers;
  let exPtr = exceptionPointers[exceptionBitWidth] | 0;
  const exSize = workspace.exceptionSizes[exceptionBitWidth] | 0;
  if (exPtr + exceptionCount > exSize) throw new Error(`FastPFOR decode: exception stream overflow for exceptionBitWidth=${exceptionBitWidth} (ptr=${exPtr}, need ${exceptionCount}, size=${exSize}) at block ${block}`);
  for (let k = 0; k < exceptionCount; k = k + 1 | 0) {
    const pos = byteContainer[bytePosIn++];
    const val = exceptionValues[exPtr++] | 0;
    out[pos + blockOutPos | 0] |= val << bitWidth;
  }
  exceptionPointers[exceptionBitWidth] = exPtr;
  return bytePosIn;
}
function decodePageBlocks(inValues, pageStart, inPos, packedEnd, out, outPos, blocks, byteContainer, byteContainerLen, workspace) {
  let tmpInPos = inPos | 0;
  let bytePosIn = 0;
  for (let run = 0; run < blocks; run = run + 1 | 0) {
    const header = readBlockHeader(byteContainer, byteContainerLen, bytePosIn, run);
    bytePosIn = header.bytePosIn;
    const bitWidth = header.bitWidth;
    const exceptionCount = header.exceptionCount;
    const blockOutPos = outPos + run * 256 | 0;
    switch (bitWidth) {
      case 0:
        out.fill(0, blockOutPos, blockOutPos + 256);
        break;
      case 32:
        for (let i = 0; i < 256; i = i + 1 | 0) out[blockOutPos + i | 0] = inValues[tmpInPos + i | 0] | 0;
        tmpInPos = tmpInPos + 256 | 0;
        break;
      default:
        tmpInPos = unpackBlock256(inValues, tmpInPos, out, blockOutPos, bitWidth);
    }
    if (exceptionCount > 0) bytePosIn = applyBlockExceptions(out, blockOutPos, bitWidth, exceptionCount, byteContainer, byteContainerLen, bytePosIn, workspace, run);
  }
  if (tmpInPos !== packedEnd) throw new Error(`FastPFOR decode: packed region mismatch (pageStart=${pageStart}, packedStart=${inPos}, consumedPackedEnd=${tmpInPos}, expectedPackedEnd=${packedEnd}, packedWords=${packedEnd - inPos}, encoded.length=${inValues.length})`);
}
function decodePage(inValues, out, inPos, outPos, thisSize, workspace) {
  const pageStart = inPos | 0;
  const whereMeta = inValues[pageStart] | 0;
  if (whereMeta <= 0 || pageStart + whereMeta > inValues.length - 1) throw new Error(`FastPFOR decode: invalid whereMeta=${whereMeta} at pageStart=${pageStart} (expected > 0 and pageStart+whereMeta < encoded.length=${inValues.length})`);
  const packedStart = pageStart + 1 | 0;
  const packedEnd = pageStart + whereMeta | 0;
  const byteSize = inValues[packedEnd] >>> 0;
  const metaInts = Math.ceil(byteSize / 4);
  const byteContainerStart = packedEnd + 1;
  const bitmapPos = byteContainerStart + metaInts;
  if (bitmapPos >= inValues.length) throw new Error(`FastPFOR decode: invalid byteSize=${byteSize} (metaInts=${metaInts}, pageStart=${pageStart}, packedEnd=${packedEnd}, byteContainerStart=${byteContainerStart}) causes bitmapPos=${bitmapPos} out of bounds (encoded.length=${inValues.length})`);
  const byteContainer = materializeByteContainer(inValues, byteContainerStart, byteSize, workspace);
  const byteContainerLen = byteSize;
  const inExcept = unpackExceptionStreams(inValues, bitmapPos, workspace);
  workspace.dataPointers.fill(0);
  decodePageBlocks(inValues, pageStart, packedStart, packedEnd, out, outPos | 0, thisSize / 256 | 0, byteContainer, byteContainerLen, workspace);
  return inExcept;
}
function decodeAlignedPages(inValues, out, inPos, outPos, outLength, workspace) {
  const finalOut = outPos + greatestMultiple(outLength, 256);
  let tmpOutPos = outPos;
  let tmpInPos = inPos;
  while (tmpOutPos !== finalOut) {
    const thisSize = Math.min(PAGE_SIZE, finalOut - tmpOutPos);
    tmpInPos = decodePage(inValues, out, tmpInPos, tmpOutPos, thisSize, workspace);
    tmpOutPos = tmpOutPos + thisSize | 0;
  }
  return tmpInPos;
}
function decodeVByte(inValues, inPos, inLength, out, outPos, expectedCount) {
  const finalWordIndex = inPos + inLength;
  let count = 0;
  let accumulator = 0;
  let accumulatorShift = 0;
  for (let wordIndex = inPos; wordIndex < finalWordIndex; wordIndex++) {
    const word = inValues[wordIndex];
    for (let bitOffset = 0; bitOffset < 32; bitOffset += 8) {
      const byte = word >>> bitOffset & 255;
      accumulator |= (byte & 127) << accumulatorShift;
      if ((byte & 128) !== 0) {
        if (count < expectedCount) out[outPos + count] = accumulator;
        count++;
        accumulator = 0;
        accumulatorShift = 0;
      } else {
        accumulatorShift += 7;
        if (accumulatorShift > 28) throw new Error(`FastPFOR VByte: unterminated value (expected MSB=1 terminator within 5 bytes; shift=${accumulatorShift}, partial=${accumulator}, decoded=${count}/${expectedCount}, inPos=${wordIndex}, inEnd=${finalWordIndex})`);
      }
    }
  }
  if (count !== expectedCount) throw new Error(`FastPFOR VByte: the tail holds ${count} values, expected ${expectedCount} (vbyteStart=${inPos}, vbyteEnd=${finalWordIndex})`);
}
function decodeFastPforInt32(encoded, numValues, workspace) {
  if (numValues > encoded.length * MAX_VALUES_PER_WORD) throw new Error(`FastPFOR decode: ${encoded.length} words cannot hold ${numValues} values (at most ${MAX_VALUES_PER_WORD} per word)`);
  const decoded = new Uint32Array(numValues);
  if (encoded.length === 0) return decoded;
  const decoderWorkspace = workspace ?? createDecoderWorkspace();
  const alignedLength = encoded[0] >>> 0;
  const expectedAlignedLength = greatestMultiple(numValues, 256);
  if (alignedLength !== expectedAlignedLength) throw new Error(`FastPFOR decode: invalid alignedLength=${alignedLength} (expected ${expectedAlignedLength} for ${numValues} values in blocks of 256)`);
  let inPos = 1;
  if (alignedLength > 0) inPos = decodeAlignedPages(encoded, decoded, inPos, 0, alignedLength, decoderWorkspace);
  decodeVByte(encoded, inPos, encoded.length - inPos, decoded, alignedLength, numValues - alignedLength);
  return decoded;
}
function fastUnpack32(inValues, inPos, out, outPos, bitWidth) {
  switch (bitWidth) {
    case 2:
      fastUnpack32_2(inValues, inPos, out, outPos);
      return;
    case 3:
      fastUnpack32_3(inValues, inPos, out, outPos);
      return;
    case 4:
      fastUnpack32_4(inValues, inPos, out, outPos);
      return;
    case 5:
      fastUnpack32_5(inValues, inPos, out, outPos);
      return;
    case 6:
      fastUnpack32_6(inValues, inPos, out, outPos);
      return;
    case 7:
      fastUnpack32_7(inValues, inPos, out, outPos);
      return;
    case 8:
      fastUnpack32_8(inValues, inPos, out, outPos);
      return;
    case 9:
      fastUnpack32_9(inValues, inPos, out, outPos);
      return;
    case 10:
      fastUnpack32_10(inValues, inPos, out, outPos);
      return;
    case 11:
      fastUnpack32_11(inValues, inPos, out, outPos);
      return;
    case 12:
      fastUnpack32_12(inValues, inPos, out, outPos);
      return;
    case 16:
      fastUnpack32_16(inValues, inPos, out, outPos);
      return;
    case 32:
      for (let i = 0; i < 32; i = i + 1 | 0) out[outPos + i | 0] = inValues[inPos + i | 0] | 0;
      return;
  }
  const valueMask = MASKS[bitWidth] >>> 0;
  let inputWordIndex = inPos;
  let bitOffset = 0;
  let currentWord = inValues[inputWordIndex] >>> 0;
  for (let i = 0; i < 32; i++) if (bitOffset + bitWidth <= 32) {
    const value = currentWord >>> bitOffset & valueMask;
    out[outPos + i] = value | 0;
    bitOffset += bitWidth;
    if (bitOffset === 32) {
      bitOffset = 0;
      inputWordIndex++;
      if (i !== 31) currentWord = inValues[inputWordIndex] >>> 0;
    }
  } else {
    const lowBits = 32 - bitOffset;
    const low = currentWord >>> bitOffset;
    inputWordIndex++;
    currentWord = inValues[inputWordIndex] >>> 0;
    const highMask = MASKS[bitWidth - lowBits] >>> 0;
    const value = (low | (currentWord & highMask) << lowBits) & valueMask;
    out[outPos + i] = value | 0;
    bitOffset = bitWidth - lowBits;
  }
}
function decodeBigEndianInt32sInto(bytes, offset, byteLength, out) {
  if (offset < 0 || byteLength < 0 || offset + byteLength > bytes.length) throw new RangeError(`decodeBigEndianInt32sInto: out of bounds (offset=${offset}, byteLength=${byteLength}, bytes.length=${bytes.length})`);
  const numCompleteInts = Math.floor(byteLength / 4);
  const hasTrailingBytes = byteLength % 4 !== 0;
  const numInts = hasTrailingBytes ? numCompleteInts + 1 : numCompleteInts;
  if (out.length < numInts) throw new RangeError(`decodeBigEndianInt32sInto: out.length=${out.length} < ${numInts}`);
  if (numCompleteInts > 0) {
    const absoluteOffset = bytes.byteOffset + offset;
    if ((absoluteOffset & 3) === 0) {
      const u32 = new Uint32Array(bytes.buffer, absoluteOffset, numCompleteInts);
      for (let i = 0; i < numCompleteInts; i++) out[i] = bswap32(u32[i]) | 0;
    } else for (let i = 0; i < numCompleteInts; i++) {
      const base = offset + i * 4;
      out[i] = bytes[base] << 24 | bytes[base + 1] << 16 | bytes[base + 2] << 8 | bytes[base + 3] | 0;
    }
  }
  if (hasTrailingBytes) {
    const base = offset + numCompleteInts * 4;
    const remaining = byteLength - numCompleteInts * 4;
    let v = 0;
    for (let i = 0; i < remaining; i++) v |= bytes[base + i] << 24 - i * 8;
    out[numCompleteInts] = v | 0;
  }
  return numInts;
}
function decodeFastPfor(encodedBytes, expectedValueCount, encodedByteLength, offset) {
  checkEncodedByteLength(encodedBytes, encodedByteLength, offset.get());
  return decodeFastPforWithWorkspace(encodedBytes, expectedValueCount, encodedByteLength, offset, createFastPforWireDecodeWorkspace(encodedByteLength >>> 2));
}
function decodeFastPforWithWorkspace(encodedBytes, expectedValueCount, encodedByteLength, offset, workspace) {
  const inputByteOffset = offset.get();
  checkEncodedByteLength(encodedBytes, encodedByteLength, inputByteOffset);
  if (expectedValueCount === 0 && encodedByteLength !== 0) throw new Error(`FastPFOR: expected no values, but encodedByteLength=${encodedByteLength} at offset=${inputByteOffset}`);
  const encodedWordCount = encodedByteLength >>> 2;
  const encodedWordBuffer = ensureFastPforWireEncodedWordsCapacity(workspace, encodedWordCount);
  decodeBigEndianInt32sInto(encodedBytes, inputByteOffset, encodedByteLength, encodedWordBuffer);
  const decodedValues = decodeFastPforInt32(encodedWordBuffer.subarray(0, encodedWordCount), expectedValueCount, workspace.decoderWorkspace);
  offset.add(encodedByteLength);
  return decodedValues;
}
function checkEncodedByteLength(encodedBytes, encodedByteLength, inputByteOffset) {
  if ((encodedByteLength & 3) !== 0) throw new Error(`FastPFOR: invalid encodedByteLength=${encodedByteLength} at offset=${inputByteOffset} (encodedBytes.length=${encodedBytes.length}; expected a multiple of 4 bytes for an int32 big-endian word stream)`);
  if (encodedByteLength > encodedBytes.length - inputByteOffset) throw new Error(`FastPFOR: encodedByteLength=${encodedByteLength} at offset=${inputByteOffset} runs past the end of encodedBytes (length=${encodedBytes.length})`);
}
function decodeSignedInt32Stream(data, offset, streamMetadata, scalingData, nullabilityBuffer) {
  return decodeSignedInt32(decodePhysicalLevelTechnique(data, offset, streamMetadata), streamMetadata, scalingData, nullabilityBuffer);
}
function decodeUnsignedInt32Stream(data, offset, streamMetadata, scalingData, nullabilityBuffer) {
  return decodeUnsignedInt32(decodePhysicalLevelTechnique(data, offset, streamMetadata), streamMetadata, scalingData, nullabilityBuffer);
}
function decodeLengthStreamToOffsetBuffer(data, offset, streamMetadata) {
  return decodeLengthToOffsetBuffer(decodePhysicalLevelTechnique(data, offset, streamMetadata), streamMetadata);
}
function decodePhysicalLevelTechnique(data, offset, streamMetadata) {
  const physicalLevelTechnique = streamMetadata.physicalLevelTechnique;
  switch (physicalLevelTechnique) {
    case "FAST_PFOR":
      return decodeFastPfor(data, streamMetadata.numValues, streamMetadata.byteLength, offset);
    case "VARINT":
      return decodeVarintInt32(data, offset, streamMetadata.numValues);
    case "NONE":
      return decodeUint32sLE(data, offset, streamMetadata.numValues);
    default:
      throw new Error(`Specified physicalLevelTechnique ${physicalLevelTechnique} is not supported (yet).`);
  }
}
function decodePhysicalLevelTechniqueInt64(data, offset, streamMetadata) {
  const physicalLevelTechnique = streamMetadata.physicalLevelTechnique;
  switch (physicalLevelTechnique) {
    case "VARINT":
      return decodeVarintInt64(data, offset, streamMetadata.numValues);
    case "NONE":
      return decodeUint64sLE(data, offset, streamMetadata.numValues);
    default:
      throw new Error(`Specified physicalLevelTechnique ${physicalLevelTechnique} is not supported (yet).`);
  }
}
function decodeSignedConstInt32Stream(data, offset, streamMetadata) {
  const values = decodePhysicalLevelTechnique(data, offset, streamMetadata);
  if (values.length === 1) return decodeZigZagInt32Value(values[0]);
  return decodeZigZagConstRleInt32(values);
}
function decodeUnsignedConstInt32Stream(data, offset, streamMetadata) {
  const values = decodePhysicalLevelTechnique(data, offset, streamMetadata);
  if (values.length === 1) {
    if (streamMetadata.logicalLevelTechnique1 === "DELTA") return decodeZigZagInt32Value(values[0]);
    return values[0];
  }
  return decodeUnsignedConstRleInt32(values);
}
function decodeSequenceInt32Stream(data, offset, streamMetadata) {
  return decodeZigZagSequenceRleInt32(decodePhysicalLevelTechnique(data, offset, streamMetadata));
}
function decodeSequenceInt64Stream(data, offset, streamMetadata) {
  return decodeZigZagSequenceRleInt64(decodeVarintInt64(data, offset, streamMetadata.numValues));
}
function decodeSignedInt64Stream(data, offset, streamMetadata, nullabilityBuffer) {
  return decodeSignedInt64(decodePhysicalLevelTechniqueInt64(data, offset, streamMetadata), streamMetadata, nullabilityBuffer);
}
function decodeUnsignedInt64Stream(data, offset, streamMetadata, nullabilityBuffer) {
  return decodeUnsignedInt64(decodePhysicalLevelTechniqueInt64(data, offset, streamMetadata), streamMetadata, nullabilityBuffer);
}
function decodeUnsignedInt64AsFloat64Stream(data, offset, streamMetadata, nullabilityBuffer) {
  const values = decodeInt64AsFloat64(data, offset, streamMetadata, false);
  return nullabilityBuffer ? unpackNullable(values, nullabilityBuffer, 0) : values;
}
function decodeInt64AsFloat64(data, offset, streamMetadata, isSigned) {
  if (streamMetadata.physicalLevelTechnique === "VARINT") return decodeFloat64Values(decodeVarintFloat64(data, offset, streamMetadata.numValues), streamMetadata, isSigned);
  const values = decodePhysicalLevelTechniqueInt64(data, offset, streamMetadata);
  const decodedValues = isSigned ? decodeSignedInt64(values, streamMetadata) : decodeUnsignedInt64(values, streamMetadata);
  return Float64Array.from(decodedValues, Number);
}
function decodeSignedConstInt64Stream(data, offset, streamMetadata) {
  const values = decodePhysicalLevelTechniqueInt64(data, offset, streamMetadata);
  if (values.length === 1) return decodeZigZagInt64Value(values[0]);
  return decodeZigZagConstRleInt64(values);
}
function decodeUnsignedConstInt64Stream(data, offset, streamMetadata) {
  const values = decodePhysicalLevelTechniqueInt64(data, offset, streamMetadata);
  if (values.length === 1) {
    if (streamMetadata.logicalLevelTechnique1 === "DELTA") return decodeZigZagInt64Value(values[0]);
    return values[0];
  }
  return decodeUnsignedConstRleInt64(values);
}
function decodeSignedInt32(values, streamMetadata, scalingData, nullabilityBuffer) {
  let decodedValues;
  switch (streamMetadata.logicalLevelTechnique1) {
    case "DELTA":
      if (streamMetadata.logicalLevelTechnique2 === "RLE") {
        const rleMetadata = streamMetadata;
        if (!nullabilityBuffer) return decodeDeltaRleInt32(values, rleMetadata.runs, rleMetadata.numRleValues);
        values = decodeUnsignedRleInt32(values, rleMetadata.runs, rleMetadata.numRleValues);
        decodedValues = decodeZigZagDeltaInt32(values);
      } else decodedValues = decodeZigZagDeltaInt32(values);
      break;
    case "RLE":
      decodedValues = decodeZigZagRleInt32(values, streamMetadata.runs, streamMetadata.numRleValues);
      break;
    case "MORTON":
      fastInverseDelta(values);
      decodedValues = new Int32Array(values);
      break;
    case "COMPONENTWISE_DELTA":
      if (scalingData && !nullabilityBuffer) return decodeComponentwiseDeltaVec2Scaled(values, scalingData.scale, scalingData.min, scalingData.max);
      decodedValues = decodeComponentwiseDeltaVec2(values);
      break;
    case "NONE":
      decodedValues = decodeZigZagInt32(values);
      break;
    default:
      throw new Error(`The specified Logical level technique is not supported: ${streamMetadata.logicalLevelTechnique1}`);
  }
  if (nullabilityBuffer) return unpackNullable(decodedValues, nullabilityBuffer, 0);
  return decodedValues;
}
function decodeUnsignedInt32(values, streamMetadata, scalingData, nullabilityBuffer) {
  let decodedValues;
  switch (streamMetadata.logicalLevelTechnique1) {
    case "DELTA":
      if (streamMetadata.logicalLevelTechnique2 === "RLE") {
        const rleMetadata = streamMetadata;
        decodedValues = decodeUnsignedZigZagDeltaInt32(decodeUnsignedRleInt32(values, rleMetadata.runs, rleMetadata.numRleValues));
      } else decodedValues = decodeUnsignedZigZagDeltaInt32(values);
      break;
    case "RLE":
      decodedValues = decodeUnsignedRleInt32(values, streamMetadata.runs, streamMetadata.numRleValues);
      break;
    case "MORTON":
      fastInverseDelta(values);
      decodedValues = values;
      break;
    case "COMPONENTWISE_DELTA":
      if (scalingData && !nullabilityBuffer) decodedValues = decodeUnsignedComponentwiseDeltaVec2Scaled(values, scalingData.scale, scalingData.min, scalingData.max);
      else decodedValues = decodeUnsignedComponentwiseDeltaVec2(values);
      break;
    case "NONE":
      decodedValues = values;
      break;
    default:
      throw new Error(`The specified Logical level technique is not supported: ${streamMetadata.logicalLevelTechnique1}`);
  }
  if (nullabilityBuffer) return unpackNullable(decodedValues, nullabilityBuffer, 0);
  return decodedValues;
}
function decodeSignedInt64(values, streamMetadata, nullabilityBuffer) {
  let decodedValues;
  switch (streamMetadata.logicalLevelTechnique1) {
    case "DELTA":
      if (streamMetadata.logicalLevelTechnique2 === "RLE") {
        const rleMetadata = streamMetadata;
        if (!nullabilityBuffer) return decodeDeltaRleInt64(values, rleMetadata.runs, rleMetadata.numRleValues);
        values = decodeUnsignedRleInt64(values, rleMetadata.runs, rleMetadata.numRleValues);
        decodedValues = decodeZigZagDeltaInt64(values);
      } else decodedValues = decodeZigZagDeltaInt64(values);
      break;
    case "RLE":
      decodedValues = decodeZigZagRleInt64(values, streamMetadata.runs, streamMetadata.numRleValues);
      break;
    case "NONE":
      decodedValues = decodeZigZagInt64(values);
      break;
    default:
      throw new Error(`The specified Logical level technique is not supported: ${streamMetadata.logicalLevelTechnique1}`);
  }
  if (nullabilityBuffer) return unpackNullable(decodedValues, nullabilityBuffer, 0n);
  return decodedValues;
}
function decodeUnsignedInt64(values, streamMetadata, nullabilityBuffer) {
  let decodedValues;
  switch (streamMetadata.logicalLevelTechnique1) {
    case "DELTA":
      if (streamMetadata.logicalLevelTechnique2 === "RLE") {
        const rleMetadata = streamMetadata;
        decodedValues = decodeUnsignedZigZagDeltaInt64(decodeUnsignedRleInt64(values, rleMetadata.runs, rleMetadata.numRleValues));
      } else decodedValues = decodeUnsignedZigZagDeltaInt64(values);
      break;
    case "RLE":
      decodedValues = decodeUnsignedRleInt64(values, streamMetadata.runs, streamMetadata.numRleValues);
      break;
    case "NONE":
      decodedValues = values;
      break;
    default:
      throw new Error(`The specified Logical level technique is not supported: ${streamMetadata.logicalLevelTechnique1}`);
  }
  if (nullabilityBuffer) return unpackNullable(decodedValues, nullabilityBuffer, 0n);
  return decodedValues;
}
function decodeFloat64Values(values, streamMetadata, isSigned) {
  switch (streamMetadata.logicalLevelTechnique1) {
    case "DELTA":
      if (streamMetadata.logicalLevelTechnique2 === "RLE") {
        const rleMetadata = streamMetadata;
        values = decodeUnsignedRleFloat64(values, rleMetadata.runs, rleMetadata.numRleValues);
      }
      decodeZigZagDeltaFloat64(values);
      return values;
    case "RLE":
      return decodeRleFloat64(values, streamMetadata, isSigned);
    case "NONE":
      if (isSigned) decodeZigZagFloat64(values);
      return values;
    default:
      throw new Error(`The specified Logical level technique is not supported: ${streamMetadata.logicalLevelTechnique1}`);
  }
}
function decodeLengthToOffsetBuffer(values, streamMetadata) {
  if (streamMetadata.logicalLevelTechnique1 === "DELTA" && streamMetadata.logicalLevelTechnique2 === "NONE") return decodeZigZagDeltaOfDeltaInt32(values);
  if (streamMetadata.logicalLevelTechnique1 === "RLE" && streamMetadata.logicalLevelTechnique2 === "NONE") {
    const rleMetadata = streamMetadata;
    return decodeRleDeltaInt32(values, rleMetadata.runs, rleMetadata.numRleValues);
  }
  if (streamMetadata.logicalLevelTechnique1 === "NONE" && streamMetadata.logicalLevelTechnique2 === "NONE") {
    inverseDelta(values);
    const offsets = new Uint32Array(streamMetadata.numValues + 1);
    offsets[0] = 0;
    offsets.set(values, 1);
    return offsets;
  }
  if (streamMetadata.logicalLevelTechnique1 === "DELTA" && streamMetadata.logicalLevelTechnique2 === "RLE") {
    const rleMetadata = streamMetadata;
    const decodedValues = decodeZigZagRleDeltaInt32(values, rleMetadata.runs, rleMetadata.numRleValues);
    fastInverseDelta(decodedValues);
    return new Uint32Array(decodedValues);
  }
  throw new Error("Only delta encoding is supported for transforming length to offset streams yet.");
}
function getVectorType(streamMetadata, sizeOrNullabilityBuffer, data, offset, varintWidth = "int32") {
  const logicalLevelTechnique1 = streamMetadata.logicalLevelTechnique1;
  if (logicalLevelTechnique1 === "RLE") return streamMetadata.runs === 1 ? 1 : 0;
  if (logicalLevelTechnique1 !== "DELTA" || streamMetadata.logicalLevelTechnique2 !== "RLE") return streamMetadata.numValues === 1 ? 1 : 0;
  const numFeatures = sizeOrNullabilityBuffer instanceof BitVector ? sizeOrNullabilityBuffer.size() : sizeOrNullabilityBuffer;
  const rleMetadata = streamMetadata;
  if (rleMetadata.numRleValues !== numFeatures) return 0;
  if (rleMetadata.runs === 1) return 2;
  if (rleMetadata.runs !== 2) return streamMetadata.numValues === 1 ? 1 : 0;
  const savedOffset = offset.get();
  if (streamMetadata.physicalLevelTechnique === "VARINT") {
    if (isDeltaRleSequenceVarintWidth(data, offset, varintWidth)) return 2;
    return streamMetadata.numValues === 1 ? 1 : 0;
  }
  const values = decodePhysicalLevelTechnique(data, offset, streamMetadata);
  offset.set(savedOffset);
  const zigZagOne = 2;
  if (values[2] === zigZagOne && values[3] === zigZagOne) return 2;
  return streamMetadata.numValues === 1 ? 1 : 0;
}
function isDeltaRleSequenceVarintWidth(data, offset, varintWidth) {
  const peekOffset = new IntWrapper(offset.get());
  if (varintWidth === "int64") {
    const values2 = decodeVarintInt64(data, peekOffset, 4);
    return values2[2] === 2n && values2[3] === 2n;
  }
  const values = decodeVarintInt32(data, peekOffset, 4);
  return values[2] === 2 && values[3] === 2;
}
function decodeRleFloat64(data, streamMetadata, isSigned) {
  return isSigned ? decodeZigZagRleFloat64(data, streamMetadata.runs, streamMetadata.numRleValues) : decodeUnsignedRleFloat64(data, streamMetadata.runs, streamMetadata.numRleValues);
}
var Int64FlatVector = class extends FixedSizeVector {
  getValueFromBuffer(index) {
    return this.dataBuffer[index];
  }
};
var Int64SequenceVector = class extends SequenceVector {
  constructor(name, baseValue, delta, size, isSigned) {
    super(name, isSigned ? BigInt64Array.of(baseValue) : BigUint64Array.of(baseValue), delta, size);
  }
  getValueFromBuffer(index) {
    return this.dataBuffer[0] + BigInt(index) * this.delta;
  }
};
function decodeZOrderCurve(mortonCode, numBits, coordinateShift) {
  return {
    x: decodeMorton(mortonCode, numBits) - coordinateShift,
    y: decodeMorton(mortonCode >> 1, numBits) - coordinateShift
  };
}
function decodeMorton(code, numBits) {
  let coordinate = 0;
  for (let i = 0; i < numBits; i++) coordinate |= (code & 1 << 2 * i) >> i;
  return coordinate;
}
var GEOMETRY_TYPE = /* @__PURE__ */ (function(GEOMETRY_TYPE2) {
  GEOMETRY_TYPE2[GEOMETRY_TYPE2["POINT"] = 0] = "POINT";
  GEOMETRY_TYPE2[GEOMETRY_TYPE2["LINESTRING"] = 1] = "LINESTRING";
  GEOMETRY_TYPE2[GEOMETRY_TYPE2["POLYGON"] = 2] = "POLYGON";
  GEOMETRY_TYPE2[GEOMETRY_TYPE2["MULTIPOINT"] = 3] = "MULTIPOINT";
  GEOMETRY_TYPE2[GEOMETRY_TYPE2["MULTILINESTRING"] = 4] = "MULTILINESTRING";
  GEOMETRY_TYPE2[GEOMETRY_TYPE2["MULTIPOLYGON"] = 5] = "MULTIPOLYGON";
  return GEOMETRY_TYPE2;
})({});
var NO_VERTICES = /* @__PURE__ */ new Int32Array(0);
function offsetSpan(offsets, index, name) {
  if (offsets === void 0 || index >= offsets.length) throw new Error(`Invalid geometry: the ${name} offsets have no entry ${index}`);
  const span = offsets[index] - offsets[index - 1];
  if (span < 0) throw new Error(`Invalid geometry: the ${name} offsets decrease at entry ${index}`);
  return span;
}
function checkRange(start, count, available, name) {
  if (start + count > available) throw new Error(`Invalid geometry: ${count} ${name} needed from index ${start}, but there are only ${available}`);
}
function convertGeometryVector(geometryVector) {
  const geometries = new Array(geometryVector.numGeometries);
  let partOffsetCounter = 1;
  let ringOffsetsCounter = 1;
  let geometryOffsetsCounter = 1;
  let geometryCounter = 0;
  let vertexBufferOffset = 0;
  let vertexOffsetsOffset = 0;
  const mortonSettings = geometryVector.mortonSettings;
  const topologyVector = geometryVector.topologyVector;
  const geometryOffsets = topologyVector.geometryOffsets;
  const partOffsets = topologyVector.partOffsets;
  const ringOffsets = topologyVector.ringOffsets;
  const vertexOffsets = geometryVector.vertexOffsets;
  const nonOffset = !vertexOffsets || vertexOffsets.length === 0;
  const containsPolygon = geometryVector.containsPolygonGeometry();
  const vertexBuffer = geometryVector.vertexBuffer ?? NO_VERTICES;
  for (let i = 0; i < geometryVector.numGeometries; i++) {
    const geometryType = geometryVector.geometryType(i);
    switch (geometryType) {
      case 0:
        {
          let x;
          let y;
          if (nonOffset) {
            checkRange(vertexBufferOffset, 2, vertexBuffer.length, "vertex coordinates");
            x = vertexBuffer[vertexBufferOffset++];
            y = vertexBuffer[vertexBufferOffset++];
          } else if (geometryVector.vertexBufferType === 0) {
            checkRange(vertexOffsetsOffset, 1, vertexOffsets.length, "vertex offsets");
            const offset = vertexOffsets[vertexOffsetsOffset++];
            checkRange(offset, 1, vertexBuffer.length, "Morton vertices");
            const vertex = decodeZOrderCurve(vertexBuffer[offset], mortonSettings.numBits, mortonSettings.coordinateShift);
            x = vertex.x;
            y = vertex.y;
          } else {
            checkRange(vertexOffsetsOffset, 1, vertexOffsets.length, "vertex offsets");
            const offset = vertexOffsets[vertexOffsetsOffset++] * 2;
            checkRange(offset, 2, vertexBuffer.length, "vertex coordinates");
            x = vertexBuffer[offset];
            y = vertexBuffer[offset + 1];
          }
          geometries[geometryCounter++] = [[new Point(x, y)]];
          if (geometryOffsets) geometryOffsetsCounter++;
          if (partOffsets) partOffsetCounter++;
          if (ringOffsets) ringOffsetsCounter++;
        }
        break;
      case 3:
        {
          const numPoints = offsetSpan(geometryOffsets, geometryOffsetsCounter, "geometry");
          geometryOffsetsCounter++;
          let points;
          if (nonOffset) {
            checkRange(vertexBufferOffset, numPoints * 2, vertexBuffer.length, "vertex coordinates");
            points = new Array(numPoints);
            for (let j = 0; j < numPoints; j++) {
              const x = vertexBuffer[vertexBufferOffset++];
              const y = vertexBuffer[vertexBufferOffset++];
              points[j] = new Point(x, y);
            }
          } else {
            points = decodeDictionaryEncodedVertices(geometryVector.vertexBufferType, vertexBuffer, vertexOffsets, vertexOffsetsOffset, numPoints, false, mortonSettings);
            vertexOffsetsOffset += numPoints;
          }
          geometries[geometryCounter++] = points.map((point) => [point]);
          partOffsetCounter += numPoints;
          ringOffsetsCounter += numPoints;
        }
        break;
      case 1:
        {
          let numVertices;
          if (containsPolygon) {
            numVertices = offsetSpan(ringOffsets, ringOffsetsCounter, "ring");
            ringOffsetsCounter++;
          } else numVertices = offsetSpan(partOffsets, partOffsetCounter, "part");
          partOffsetCounter++;
          let vertices;
          if (nonOffset) {
            vertices = getLineStringOrRing(vertexBuffer, vertexBufferOffset, numVertices, false);
            vertexBufferOffset += numVertices * 2;
          } else {
            vertices = decodeDictionaryEncodedVertices(geometryVector.vertexBufferType, vertexBuffer, vertexOffsets, vertexOffsetsOffset, numVertices, false, mortonSettings);
            vertexOffsetsOffset += numVertices;
          }
          geometries[geometryCounter++] = [vertices];
          if (geometryOffsets) geometryOffsetsCounter++;
        }
        break;
      case 2:
        {
          const numRings = offsetSpan(partOffsets, partOffsetCounter, "part");
          if (numRings === 0) throw new Error("Invalid geometry: a polygon has no rings");
          partOffsetCounter++;
          const rings = [];
          let shell;
          let numVertices = offsetSpan(ringOffsets, ringOffsetsCounter, "ring");
          ringOffsetsCounter++;
          if (nonOffset) {
            shell = getLineStringOrRing(vertexBuffer, vertexBufferOffset, numVertices, true);
            vertexBufferOffset += numVertices * 2;
            for (let j = 0; j < numRings - 1; j++) {
              numVertices = offsetSpan(ringOffsets, ringOffsetsCounter, "ring");
              ringOffsetsCounter++;
              rings[j] = getLineStringOrRing(vertexBuffer, vertexBufferOffset, numVertices, true);
              vertexBufferOffset += numVertices * 2;
            }
          } else {
            shell = decodeDictionaryEncodedVertices(geometryVector.vertexBufferType, vertexBuffer, vertexOffsets, vertexOffsetsOffset, numVertices, true, mortonSettings);
            vertexOffsetsOffset += numVertices;
            for (let j = 0; j < numRings - 1; j++) {
              numVertices = offsetSpan(ringOffsets, ringOffsetsCounter, "ring");
              ringOffsetsCounter++;
              rings[j] = decodeDictionaryEncodedVertices(geometryVector.vertexBufferType, vertexBuffer, vertexOffsets, vertexOffsetsOffset, numVertices, true, mortonSettings);
              vertexOffsetsOffset += numVertices;
            }
          }
          geometries[geometryCounter++] = [shell].concat(rings);
          if (geometryOffsets) geometryOffsetsCounter++;
        }
        break;
      case 4:
        {
          const numLineStrings = offsetSpan(geometryOffsets, geometryOffsetsCounter, "geometry");
          geometryOffsetsCounter++;
          const lineStrings = [];
          for (let j = 0; j < numLineStrings; j++) {
            let numVertices;
            if (containsPolygon) {
              numVertices = offsetSpan(ringOffsets, ringOffsetsCounter, "ring");
              ringOffsetsCounter++;
            } else numVertices = offsetSpan(partOffsets, partOffsetCounter, "part");
            partOffsetCounter++;
            if (nonOffset) {
              lineStrings[j] = getLineStringOrRing(vertexBuffer, vertexBufferOffset, numVertices, false);
              vertexBufferOffset += numVertices * 2;
            } else {
              const vertices = decodeDictionaryEncodedVertices(geometryVector.vertexBufferType, vertexBuffer, vertexOffsets, vertexOffsetsOffset, numVertices, false, mortonSettings);
              lineStrings[j] = vertices;
              vertexOffsetsOffset += numVertices;
            }
          }
          geometries[geometryCounter++] = lineStrings;
        }
        break;
      case 5:
        {
          const numPolygons = offsetSpan(geometryOffsets, geometryOffsetsCounter, "geometry");
          geometryOffsetsCounter++;
          const polygons = [];
          for (let j = 0; j < numPolygons; j++) {
            const numRings = offsetSpan(partOffsets, partOffsetCounter, "part");
            if (numRings === 0) throw new Error("Invalid geometry: a polygon has no rings");
            partOffsetCounter++;
            let shell;
            const rings = [];
            const numVertices = offsetSpan(ringOffsets, ringOffsetsCounter, "ring");
            ringOffsetsCounter++;
            if (nonOffset) {
              shell = getLineStringOrRing(vertexBuffer, vertexBufferOffset, numVertices, true);
              vertexBufferOffset += numVertices * 2;
            } else {
              shell = decodeDictionaryEncodedVertices(geometryVector.vertexBufferType, vertexBuffer, vertexOffsets, vertexOffsetsOffset, numVertices, true, mortonSettings);
              vertexOffsetsOffset += numVertices;
            }
            for (let k = 0; k < numRings - 1; k++) {
              const numRingVertices = offsetSpan(ringOffsets, ringOffsetsCounter, "ring");
              ringOffsetsCounter++;
              if (nonOffset) {
                rings[k] = getLineStringOrRing(vertexBuffer, vertexBufferOffset, numRingVertices, true);
                vertexBufferOffset += numRingVertices * 2;
              } else {
                rings[k] = decodeDictionaryEncodedVertices(geometryVector.vertexBufferType, vertexBuffer, vertexOffsets, vertexOffsetsOffset, numRingVertices, true, mortonSettings);
                vertexOffsetsOffset += numRingVertices;
              }
            }
            polygons[j] = [shell].concat(rings);
          }
          geometries[geometryCounter++] = polygons.flat();
        }
        break;
      default:
        throw new Error(`The specified geometry type (${geometryType}) is currently not supported.`);
    }
  }
  return geometries;
}
function decodeDictionaryEncodedVertices(vertexBufferType, vertexBuffer, vertexOffsets, vertexOffset, numVertices, isRing, mortonSettings) {
  checkRange(vertexOffset, numVertices, vertexOffsets.length, "vertex offsets");
  if (vertexBufferType === 0) return decodeMortonDictionaryEncodedVertices(vertexBuffer, vertexOffsets, vertexOffset, numVertices, isRing, mortonSettings);
  else return decodeVec2DictionaryEncodedVertices(vertexBuffer, vertexOffsets, vertexOffset, numVertices, isRing);
}
function getLineStringOrRing(vertexBuffer, startIndex, numVertices, isRing) {
  checkRange(startIndex, numVertices * 2, vertexBuffer.length, "vertex coordinates");
  const closed = isRing && numVertices > 0;
  const vertices = new Array(closed ? numVertices + 1 : numVertices);
  for (let i = 0; i < numVertices * 2; i += 2) {
    const x = vertexBuffer[startIndex + i];
    const y = vertexBuffer[startIndex + i + 1];
    vertices[i / 2] = new Point(x, y);
  }
  if (closed) vertices[vertices.length - 1] = vertices[0];
  return vertices;
}
function decodeVec2DictionaryEncodedVertices(vertexBuffer, vertexOffsets, vertexOffset, numVertices, isRing) {
  const closed = isRing && numVertices > 0;
  const vertices = new Array(closed ? numVertices + 1 : numVertices);
  for (let i = 0; i < numVertices * 2; i += 2) {
    const offset = vertexOffsets[vertexOffset + i / 2] * 2;
    checkRange(offset, 2, vertexBuffer.length, "vertex coordinates");
    const x = vertexBuffer[offset];
    const y = vertexBuffer[offset + 1];
    vertices[i / 2] = new Point(x, y);
  }
  if (closed) vertices[vertices.length - 1] = vertices[0];
  return vertices;
}
function decodeMortonDictionaryEncodedVertices(vertexBuffer, vertexOffsets, vertexOffset, numVertices, isRing, mortonSettings) {
  const closed = isRing && numVertices > 0;
  const vertices = new Array(closed ? numVertices + 1 : numVertices);
  for (let i = 0; i < numVertices; i++) {
    const offset = vertexOffsets[vertexOffset + i];
    checkRange(offset, 1, vertexBuffer.length, "Morton vertices");
    const vertex = decodeZOrderCurve(vertexBuffer[offset], mortonSettings.numBits, mortonSettings.coordinateShift);
    vertices[i] = new Point(vertex.x, vertex.y);
  }
  if (closed) vertices[vertices.length - 1] = vertices[0];
  return vertices;
}
var GeometryVector = class {
  constructor(_vertexBufferType, _topologyVector, _vertexOffsets, _vertexBuffer, _mortonSettings) {
    this._vertexBufferType = _vertexBufferType;
    this._topologyVector = _topologyVector;
    this._vertexOffsets = _vertexOffsets;
    this._vertexBuffer = _vertexBuffer;
    this._mortonSettings = _mortonSettings;
  }
  get vertexBufferType() {
    return this._vertexBufferType;
  }
  get topologyVector() {
    return this._topologyVector;
  }
  get vertexOffsets() {
    return this._vertexOffsets;
  }
  get vertexBuffer() {
    return this._vertexBuffer;
  }
  getSimpleEncodedVertex(index) {
    const offset = this.vertexOffsets ? this.vertexOffsets[index] * 2 : index * 2;
    return [this.vertexBuffer[offset], this.vertexBuffer[offset + 1]];
  }
  getVertex(index) {
    if (this.vertexOffsets && this.mortonSettings) {
      const vertexOffset = this.vertexOffsets[index];
      const vertex = decodeZOrderCurve(this.vertexBuffer[vertexOffset], this.mortonSettings.numBits, this.mortonSettings.coordinateShift);
      return [vertex.x, vertex.y];
    }
    const offset = this.vertexOffsets ? this.vertexOffsets[index] * 2 : index * 2;
    return [this.vertexBuffer[offset], this.vertexBuffer[offset + 1]];
  }
  getGeometries() {
    return convertGeometryVector(this);
  }
  get mortonSettings() {
    return this._mortonSettings;
  }
};
function createConstGeometryVector(numGeometries, geometryType, topologyVector, vertexOffsets, vertexBuffer) {
  return new ConstGeometryVector(numGeometries, geometryType, 1, topologyVector, vertexOffsets, vertexBuffer);
}
function createMortonEncodedConstGeometryVector(numGeometries, geometryType, topologyVector, vertexOffsets, vertexBuffer, mortonInfo) {
  return new ConstGeometryVector(numGeometries, geometryType, 0, topologyVector, vertexOffsets, vertexBuffer, mortonInfo);
}
var ConstGeometryVector = class extends GeometryVector {
  constructor(_numGeometries, _geometryType, vertexBufferType, topologyVector, vertexOffsets, vertexBuffer, mortonSettings) {
    super(vertexBufferType, topologyVector, vertexOffsets, vertexBuffer, mortonSettings);
    this._numGeometries = _numGeometries;
    this._geometryType = _geometryType;
  }
  geometryType(_index) {
    return this._geometryType;
  }
  get numGeometries() {
    return this._numGeometries;
  }
  containsPolygonGeometry() {
    return this._geometryType === 2 || this._geometryType === 5;
  }
  containsSingleGeometryType() {
    return true;
  }
};
function createFlatGeometryVector(geometryTypes, topologyVector, vertexOffsets, vertexBuffer) {
  return new FlatGeometryVector(1, geometryTypes, topologyVector, vertexOffsets, vertexBuffer);
}
function createFlatGeometryVectorMortonEncoded(geometryTypes, topologyVector, vertexOffsets, vertexBuffer, mortonInfo) {
  return new FlatGeometryVector(0, geometryTypes, topologyVector, vertexOffsets, vertexBuffer, mortonInfo);
}
var FlatGeometryVector = class extends GeometryVector {
  constructor(vertexBufferType, _geometryTypes, topologyVector, vertexOffsets, vertexBuffer, mortonSettings) {
    super(vertexBufferType, topologyVector, vertexOffsets, vertexBuffer, mortonSettings);
    this._geometryTypes = _geometryTypes;
  }
  geometryType(index) {
    return this._geometryTypes[index];
  }
  get numGeometries() {
    return this._geometryTypes.length;
  }
  containsPolygonGeometry() {
    for (let i = 0; i < this.numGeometries; i++) if (this.geometryType(i) === 2 || this.geometryType(i) === 5) return true;
    return false;
  }
  containsSingleGeometryType() {
    return false;
  }
};
var GpuVector = class {
  constructor(_triangleOffsets, _indexBuffer, _vertexBuffer, _topologyVector) {
    this._triangleOffsets = _triangleOffsets;
    this._indexBuffer = _indexBuffer;
    this._vertexBuffer = _vertexBuffer;
    this._topologyVector = _topologyVector;
  }
  get triangleOffsets() {
    return this._triangleOffsets;
  }
  get indexBuffer() {
    return this._indexBuffer;
  }
  get vertexBuffer() {
    return this._vertexBuffer;
  }
  get topologyVector() {
    return this._topologyVector;
  }
  getGeometries() {
    if (!this._topologyVector) throw new Error("Cannot convert GpuVector to coordinates without topology information");
    const types = new Uint32Array(this.numGeometries);
    for (let i = 0; i < this.numGeometries; i++) types[i] = this.geometryType(i);
    return createFlatGeometryVector(types, this._topologyVector, void 0, this._vertexBuffer).getGeometries();
  }
  [Symbol.iterator]() {
    return null;
  }
};
function createConstGpuVector(numGeometries, geometryType, triangleOffsets, indexBuffer, vertexBuffer, topologyVector) {
  return new ConstGpuVector(numGeometries, geometryType, triangleOffsets, indexBuffer, vertexBuffer, topologyVector);
}
var ConstGpuVector = class extends GpuVector {
  constructor(_numGeometries, _geometryType, triangleOffsets, indexBuffer, vertexBuffer, topologyVector) {
    super(triangleOffsets, indexBuffer, vertexBuffer, topologyVector);
    this._numGeometries = _numGeometries;
    this._geometryType = _geometryType;
  }
  geometryType(_index) {
    return this._geometryType;
  }
  get numGeometries() {
    return this._numGeometries;
  }
  containsSingleGeometryType() {
    return true;
  }
};
function createFlatGpuVector(geometryTypes, triangleOffsets, indexBuffer, vertexBuffer, topologyVector) {
  return new FlatGpuVector(geometryTypes, triangleOffsets, indexBuffer, vertexBuffer, topologyVector);
}
var FlatGpuVector = class extends GpuVector {
  constructor(_geometryTypes, triangleOffsets, indexBuffer, vertexBuffer, topologyVector) {
    super(triangleOffsets, indexBuffer, vertexBuffer, topologyVector);
    this._geometryTypes = _geometryTypes;
  }
  geometryType(index) {
    return this._geometryTypes[index];
  }
  get numGeometries() {
    return this._geometryTypes.length;
  }
  containsSingleGeometryType() {
    return false;
  }
};
function decodeGeometryColumn(tile, numStreams, offset, numFeatures, scalingData) {
  const geometryTypeMetadata = decodeStreamMetadata(tile, offset);
  const geometryTypesVectorType = getVectorType(geometryTypeMetadata, numFeatures, tile, offset);
  let vertexOffsets;
  let vertexBuffer;
  let mortonSettings;
  let indexBuffer;
  if (geometryTypesVectorType === 1) {
    const geometryType = decodeUnsignedConstInt32Stream(tile, offset, geometryTypeMetadata);
    let geometryOffsets2;
    let partOffsets2;
    let ringOffsets2;
    let triangleOffsets2;
    for (let i = 0; i < numStreams - 1; i++) {
      const geometryStreamMetadata = decodeStreamMetadata(tile, offset);
      switch (geometryStreamMetadata.physicalStreamType) {
        case "LENGTH":
          switch (geometryStreamMetadata.logicalStreamType.lengthType) {
            case "GEOMETRIES":
              geometryOffsets2 = decodeLengthStreamToOffsetBuffer(tile, offset, geometryStreamMetadata);
              break;
            case "PARTS":
              partOffsets2 = decodeLengthStreamToOffsetBuffer(tile, offset, geometryStreamMetadata);
              break;
            case "RINGS":
              ringOffsets2 = decodeLengthStreamToOffsetBuffer(tile, offset, geometryStreamMetadata);
              break;
            case "TRIANGLES":
              triangleOffsets2 = decodeLengthStreamToOffsetBuffer(tile, offset, geometryStreamMetadata);
          }
          break;
        case "OFFSET":
          switch (geometryStreamMetadata.logicalStreamType.offsetType) {
            case "VERTEX":
              vertexOffsets = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata);
              break;
            case "INDEX":
              indexBuffer = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata);
          }
          break;
        case "DATA":
          if ("VERTEX" === geometryStreamMetadata.logicalStreamType.dictionaryType) vertexBuffer = decodeSignedInt32Stream(tile, offset, geometryStreamMetadata, scalingData);
          else {
            const mortonMetadata = geometryStreamMetadata;
            mortonSettings = {
              numBits: mortonMetadata.numBits,
              coordinateShift: mortonMetadata.coordinateShift
            };
            vertexBuffer = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata, scalingData);
          }
      }
    }
    if (indexBuffer) {
      if (geometryOffsets2 !== void 0 || partOffsets2 !== void 0) return createConstGpuVector(numFeatures, geometryType, triangleOffsets2, indexBuffer, vertexBuffer, {
        geometryOffsets: geometryOffsets2,
        partOffsets: partOffsets2,
        ringOffsets: ringOffsets2
      });
      return createConstGpuVector(numFeatures, geometryType, triangleOffsets2, indexBuffer, vertexBuffer);
    }
    return mortonSettings === void 0 ? createConstGeometryVector(numFeatures, geometryType, {
      geometryOffsets: geometryOffsets2,
      partOffsets: partOffsets2,
      ringOffsets: ringOffsets2
    }, vertexOffsets, vertexBuffer) : createMortonEncodedConstGeometryVector(numFeatures, geometryType, {
      geometryOffsets: geometryOffsets2,
      partOffsets: partOffsets2,
      ringOffsets: ringOffsets2
    }, vertexOffsets, vertexBuffer, mortonSettings);
  }
  const geometryTypeVector = decodeUnsignedInt32Stream(tile, offset, geometryTypeMetadata);
  let geometryLengths;
  let partLengths;
  let ringLengths;
  let triangleOffsets;
  for (let i = 0; i < numStreams - 1; i++) {
    const geometryStreamMetadata = decodeStreamMetadata(tile, offset);
    switch (geometryStreamMetadata.physicalStreamType) {
      case "LENGTH":
        switch (geometryStreamMetadata.logicalStreamType.lengthType) {
          case "GEOMETRIES":
            geometryLengths = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata);
            break;
          case "PARTS":
            partLengths = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata);
            break;
          case "RINGS":
            ringLengths = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata);
            break;
          case "TRIANGLES":
            triangleOffsets = decodeLengthStreamToOffsetBuffer(tile, offset, geometryStreamMetadata);
        }
        break;
      case "OFFSET":
        switch (geometryStreamMetadata.logicalStreamType.offsetType) {
          case "VERTEX":
            vertexOffsets = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata);
            break;
          case "INDEX":
            indexBuffer = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata);
        }
        break;
      case "DATA":
        if ("VERTEX" === geometryStreamMetadata.logicalStreamType.dictionaryType) vertexBuffer = decodeSignedInt32Stream(tile, offset, geometryStreamMetadata, scalingData);
        else {
          const mortonMetadata = geometryStreamMetadata;
          mortonSettings = {
            numBits: mortonMetadata.numBits,
            coordinateShift: mortonMetadata.coordinateShift
          };
          vertexBuffer = decodeUnsignedInt32Stream(tile, offset, geometryStreamMetadata, scalingData);
        }
    }
  }
  let geometryOffsets;
  let partOffsets;
  let ringOffsets;
  if (geometryLengths) {
    geometryOffsets = decodeRootLengthStream(geometryTypeVector, geometryLengths, 2);
    if (partLengths && ringLengths) {
      partOffsets = decodeLevel1LengthStream(geometryTypeVector, geometryOffsets, partLengths, false);
      ringOffsets = decodeLevel2LengthStream(geometryTypeVector, geometryOffsets, partOffsets, ringLengths);
    } else if (partLengths) partOffsets = decodeLevel1WithoutRingBufferLengthStream(geometryTypeVector, geometryOffsets, partLengths);
  } else if (partLengths && ringLengths) {
    partOffsets = decodeRootLengthStream(geometryTypeVector, partLengths, 1);
    ringOffsets = decodeLevel1LengthStream(geometryTypeVector, partOffsets, ringLengths, true);
  } else if (partLengths) partOffsets = decodeRootLengthStream(geometryTypeVector, partLengths, 0);
  if (indexBuffer && !partOffsets) return createFlatGpuVector(geometryTypeVector, triangleOffsets, indexBuffer, vertexBuffer);
  if (indexBuffer) return createFlatGpuVector(geometryTypeVector, triangleOffsets, indexBuffer, vertexBuffer, {
    geometryOffsets,
    partOffsets,
    ringOffsets
  });
  return mortonSettings === void 0 ? createFlatGeometryVector(geometryTypeVector, {
    geometryOffsets,
    partOffsets,
    ringOffsets
  }, vertexOffsets, vertexBuffer) : createFlatGeometryVectorMortonEncoded(geometryTypeVector, {
    geometryOffsets,
    partOffsets,
    ringOffsets
  }, vertexOffsets, vertexBuffer, mortonSettings);
}
function decodeRootLengthStream(geometryTypes, rootLengthStream, bufferId) {
  const rootBufferOffsets = new Uint32Array(geometryTypes.length + 1);
  let previousOffset = 0;
  rootBufferOffsets[0] = previousOffset;
  let rootLengthCounter = 0;
  for (let i = 0; i < geometryTypes.length; i++) previousOffset = rootBufferOffsets[i + 1] = previousOffset + (geometryTypes[i] > bufferId ? rootLengthStream[rootLengthCounter++] : 1);
  return rootBufferOffsets;
}
function decodeLevel1LengthStream(geometryTypes, rootOffsetBuffer, level1LengthBuffer, isLineStringPresent) {
  const level1BufferOffsets = new Uint32Array(rootOffsetBuffer[rootOffsetBuffer.length - 1] + 1);
  let previousOffset = 0;
  level1BufferOffsets[0] = previousOffset;
  let level1BufferCounter = 1;
  let level1LengthBufferCounter = 0;
  for (let i = 0; i < geometryTypes.length; i++) {
    const geometryType = geometryTypes[i];
    const numGeometries = rootOffsetBuffer[i + 1] - rootOffsetBuffer[i];
    if (geometryType === 5 || geometryType === 2 || isLineStringPresent && (geometryType === 4 || geometryType === 1)) for (let j = 0; j < numGeometries; j++) previousOffset = level1BufferOffsets[level1BufferCounter++] = previousOffset + level1LengthBuffer[level1LengthBufferCounter++];
    else for (let j = 0; j < numGeometries; j++) level1BufferOffsets[level1BufferCounter++] = ++previousOffset;
  }
  return level1BufferOffsets;
}
function decodeLevel1WithoutRingBufferLengthStream(geometryTypes, rootOffsetBuffer, level1LengthBuffer) {
  const level1BufferOffsets = new Uint32Array(rootOffsetBuffer[rootOffsetBuffer.length - 1] + 1);
  let previousOffset = 0;
  level1BufferOffsets[0] = previousOffset;
  let level1OffsetBufferCounter = 1;
  let level1LengthCounter = 0;
  for (let i = 0; i < geometryTypes.length; i++) {
    const geometryType = geometryTypes[i];
    const numGeometries = rootOffsetBuffer[i + 1] - rootOffsetBuffer[i];
    if (geometryType === 4 || geometryType === 1) for (let j = 0; j < numGeometries; j++) previousOffset = level1BufferOffsets[level1OffsetBufferCounter++] = previousOffset + level1LengthBuffer[level1LengthCounter++];
    else for (let j = 0; j < numGeometries; j++) level1BufferOffsets[level1OffsetBufferCounter++] = ++previousOffset;
  }
  return level1BufferOffsets;
}
function decodeLevel2LengthStream(geometryTypes, rootOffsetBuffer, level1OffsetBuffer, level2LengthBuffer) {
  const level2BufferOffsets = new Uint32Array(level1OffsetBuffer[level1OffsetBuffer.length - 1] + 1);
  let previousOffset = 0;
  level2BufferOffsets[0] = previousOffset;
  let level1OffsetBufferCounter = 1;
  let level2OffsetBufferCounter = 1;
  let level2LengthBufferCounter = 0;
  for (let i = 0; i < geometryTypes.length; i++) {
    const geometryType = geometryTypes[i];
    const numGeometries = rootOffsetBuffer[i + 1] - rootOffsetBuffer[i];
    if (geometryType !== 0 && geometryType !== 3) for (let j = 0; j < numGeometries; j++) {
      const numParts = level1OffsetBuffer[level1OffsetBufferCounter] - level1OffsetBuffer[level1OffsetBufferCounter - 1];
      level1OffsetBufferCounter++;
      for (let k = 0; k < numParts; k++) previousOffset = level2BufferOffsets[level2OffsetBufferCounter++] = previousOffset + level2LengthBuffer[level2LengthBufferCounter++];
    }
    else for (let j = 0; j < numGeometries; j++) {
      level2BufferOffsets[level2OffsetBufferCounter++] = ++previousOffset;
      level1OffsetBufferCounter++;
    }
  }
  return level2BufferOffsets;
}
var BooleanFlatVector = class extends Vector {
  constructor(name, dataVector, sizeOrNullabilityBuffer) {
    super(name, dataVector.getBuffer(), sizeOrNullabilityBuffer);
    this.dataVector = dataVector;
  }
  getValueFromBuffer(index) {
    return this.dataVector.get(index);
  }
};
var FloatFlatVector = class extends FixedSizeVector {
  getValueFromBuffer(index) {
    return this.dataBuffer[index];
  }
};
var Int64ConstVector = class extends Vector {
  constructor(name, value, sizeOrNullabilityBuffer, isSigned) {
    super(name, isSigned ? BigInt64Array.of(value) : BigUint64Array.of(value), sizeOrNullabilityBuffer);
  }
  getValueFromBuffer(_index) {
    return this.dataBuffer[0];
  }
};
var VariableSizeVector = class extends Vector {
  constructor(name, offsetBuffer, dataBuffer, sizeOrNullabilityBuffer) {
    super(name, dataBuffer, sizeOrNullabilityBuffer);
    this.offsetBuffer = offsetBuffer;
  }
};
var StringFlatVector = class extends VariableSizeVector {
  constructor(name, offsetBuffer, dataBuffer, nullabilityBuffer) {
    super(name, offsetBuffer, dataBuffer, nullabilityBuffer ?? offsetBuffer.length - 1);
  }
  getValueFromBuffer(index) {
    const start = this.offsetBuffer[index];
    const end = this.offsetBuffer[index + 1];
    return decodeString$2(this.dataBuffer, start, end);
  }
};
var StringDictionaryVector = class extends VariableSizeVector {
  constructor(name, indexBuffer, offsetBuffer, dictionaryBuffer, nullabilityBuffer) {
    super(name, offsetBuffer, dictionaryBuffer, nullabilityBuffer ?? indexBuffer.length);
    this.indexBuffer = indexBuffer;
    this.indexBuffer = indexBuffer;
  }
  getValueFromBuffer(index) {
    const offset = this.indexBuffer[index];
    const start = this.offsetBuffer[offset];
    const end = this.offsetBuffer[offset + 1];
    return decodeString$2(this.dataBuffer, start, end);
  }
};
function getDecodedLength(symbolLengths, compressedData) {
  let decodedLength = 0;
  for (let i = 0; i < compressedData.length; i++) {
    const symbolIndex = compressedData[i];
    if (symbolIndex === 255) {
      decodedLength++;
      i++;
    } else decodedLength += symbolLengths[symbolIndex];
  }
  return decodedLength;
}
function decodeFsst(symbols, symbolLengths, compressedData) {
  const symbolOffsets = new Uint32Array(symbolLengths.length);
  for (let i = 1; i < symbolLengths.length; i++) symbolOffsets[i] = symbolOffsets[i - 1] + symbolLengths[i - 1];
  const decodedData = new Uint8Array(getDecodedLength(symbolLengths, compressedData));
  let decodedOffset = 0;
  for (let i = 0; i < compressedData.length; i++) {
    const symbolIndex = compressedData[i];
    if (symbolIndex === 255) {
      i++;
      decodedData[decodedOffset++] = compressedData[i];
    } else {
      let symbolLength = symbolLengths[symbolIndex];
      let symbolOffset = symbolOffsets[symbolIndex];
      while (symbolLength-- > 0) decodedData[decodedOffset++] = symbols[symbolOffset++];
    }
  }
  return decodedData;
}
var StringFsstDictionaryVector = class extends VariableSizeVector {
  constructor(name, indexBuffer, offsetBuffer, dictionaryBuffer, symbolOffsetBuffer, symbolTableBuffer, nullabilityBuffer, sharedDictionaryCache) {
    super(name, offsetBuffer, dictionaryBuffer, nullabilityBuffer ?? indexBuffer.length);
    this.indexBuffer = indexBuffer;
    this.symbolOffsetBuffer = symbolOffsetBuffer;
    this.symbolTableBuffer = symbolTableBuffer;
    this.sharedDictionaryCache = sharedDictionaryCache;
  }
  getValueFromBuffer(index) {
    if (this.decodedDictionary == null) {
      this.decodedDictionary = this.sharedDictionaryCache?.decodedDictionary;
      if (this.decodedDictionary == null) {
        this.decodedDictionary = this.decodeDictionary();
        if (this.sharedDictionaryCache) this.sharedDictionaryCache.decodedDictionary = this.decodedDictionary;
      }
    }
    const offset = this.indexBuffer[index];
    const start = this.offsetBuffer[offset];
    const end = this.offsetBuffer[offset + 1];
    return decodeString$2(this.decodedDictionary, start, end);
  }
  decodeDictionary() {
    if (this.symbolLengthBuffer == null) this.symbolLengthBuffer = this.offsetToLengthBuffer(this.symbolOffsetBuffer);
    return decodeFsst(this.symbolTableBuffer, this.symbolLengthBuffer, this.dataBuffer);
  }
  offsetToLengthBuffer(offsetBuffer) {
    const lengthBuffer = new Uint32Array(offsetBuffer.length - 1);
    let previousOffset = offsetBuffer[0];
    for (let i = 1; i < offsetBuffer.length; i++) {
      const offset = offsetBuffer[i];
      lengthBuffer[i - 1] = offset - previousOffset;
      previousOffset = offset;
    }
    return lengthBuffer;
  }
};
function decodeString$1(name, data, offset, numStreams, bitVector) {
  let dictionaryLengthStream;
  let offsetStream;
  let dictionaryStream;
  let symbolLengthStream;
  let symbolTableStream;
  let nullabilityBuffer = bitVector;
  let plainLengthStream;
  let plainDataStream;
  for (let i = 0; i < numStreams; i++) {
    const streamMetadata = decodeStreamMetadata(data, offset);
    switch (streamMetadata.physicalStreamType) {
      case "PRESENT": {
        const presentStream = new BitVector(decodeBooleanRle(data, streamMetadata.numValues, streamMetadata.byteLength, offset), streamMetadata.numValues);
        nullabilityBuffer = bitVector ?? presentStream;
        break;
      }
      case "OFFSET":
        offsetStream = decodeUnsignedInt32Stream(data, offset, streamMetadata, void 0, nullabilityBuffer);
        break;
      case "LENGTH": {
        const lengthStream2 = decodeLengthStreamToOffsetBuffer(data, offset, streamMetadata);
        if ("DICTIONARY" === streamMetadata.logicalStreamType.lengthType) dictionaryLengthStream = lengthStream2;
        else if ("SYMBOL" === streamMetadata.logicalStreamType.lengthType) symbolLengthStream = lengthStream2;
        else plainLengthStream = lengthStream2;
        break;
      }
      case "DATA": {
        const dataStream = data.subarray(offset.get(), offset.get() + streamMetadata.byteLength);
        offset.add(streamMetadata.byteLength);
        const dictType = streamMetadata.logicalStreamType.dictionaryType;
        if ("FSST" === dictType) symbolTableStream = dataStream;
        else if ("SINGLE" === dictType || "SHARED" === dictType) dictionaryStream = dataStream;
        else if ("NONE" === dictType) plainDataStream = dataStream;
        break;
      }
    }
  }
  return decodeFsstDictionaryVector(name, symbolTableStream, offsetStream, dictionaryLengthStream, dictionaryStream, symbolLengthStream, nullabilityBuffer) ?? decodeDictionaryVector(name, dictionaryStream, offsetStream, dictionaryLengthStream, nullabilityBuffer) ?? decodePlainStringVector(name, plainLengthStream, plainDataStream, offsetStream, nullabilityBuffer);
}
function decodeFsstDictionaryVector(name, symbolTableStream, offsetStream, dictionaryLengthStream, dictionaryStream, symbolLengthStream, nullabilityBuffer) {
  if (!symbolTableStream) return;
  if (!offsetStream || !dictionaryLengthStream || !dictionaryStream || !symbolLengthStream) throw new Error(`Incomplete FSST dictionary string column "${name}"`);
  return new StringFsstDictionaryVector(name, offsetStream, dictionaryLengthStream, dictionaryStream, symbolLengthStream, symbolTableStream, nullabilityBuffer);
}
function decodeDictionaryVector(name, dictionaryStream, offsetStream, dictionaryLengthStream, nullabilityBuffer) {
  if (!dictionaryStream) return;
  if (!offsetStream || !dictionaryLengthStream) throw new Error(`Incomplete dictionary string column "${name}"`);
  return nullabilityBuffer ? new StringDictionaryVector(name, offsetStream, dictionaryLengthStream, dictionaryStream, nullabilityBuffer) : new StringDictionaryVector(name, offsetStream, dictionaryLengthStream, dictionaryStream);
}
function decodePlainStringVector(name, plainLengthStream, plainDataStream, offsetStream, nullabilityBuffer) {
  if (!plainLengthStream || !plainDataStream) return;
  if (offsetStream) return nullabilityBuffer ? new StringDictionaryVector(name, offsetStream, plainLengthStream, plainDataStream, nullabilityBuffer) : new StringDictionaryVector(name, offsetStream, plainLengthStream, plainDataStream);
  if (nullabilityBuffer && nullabilityBuffer.size() !== plainLengthStream.length - 1) {
    const sparseOffsetStream = new Uint32Array(nullabilityBuffer.size());
    let valueIndex = 0;
    for (let i = 0; i < nullabilityBuffer.size(); i++) if (nullabilityBuffer.get(i)) sparseOffsetStream[i] = valueIndex++;
    else sparseOffsetStream[i] = 0;
    return new StringDictionaryVector(name, sparseOffsetStream, plainLengthStream, plainDataStream, nullabilityBuffer);
  }
  return nullabilityBuffer ? new StringFlatVector(name, plainLengthStream, plainDataStream, nullabilityBuffer) : new StringFlatVector(name, plainLengthStream, plainDataStream);
}
function decodeSharedDictionary(data, offset, column, propertyColumnNames) {
  let dictionaryOffsetBuffer;
  let dictionaryBuffer;
  let symbolOffsetBuffer;
  let symbolTableBuffer;
  let dictionaryStreamDecoded = false;
  while (!dictionaryStreamDecoded) {
    const streamMetadata = decodeStreamMetadata(data, offset);
    switch (streamMetadata.physicalStreamType) {
      case "LENGTH":
        if ("DICTIONARY" === streamMetadata.logicalStreamType.lengthType) dictionaryOffsetBuffer = decodeLengthStreamToOffsetBuffer(data, offset, streamMetadata);
        else symbolOffsetBuffer = decodeLengthStreamToOffsetBuffer(data, offset, streamMetadata);
        break;
      case "DATA":
        if ("SINGLE" === streamMetadata.logicalStreamType.dictionaryType || "SHARED" === streamMetadata.logicalStreamType.dictionaryType) {
          dictionaryBuffer = data.subarray(offset.get(), offset.get() + streamMetadata.byteLength);
          dictionaryStreamDecoded = true;
        } else symbolTableBuffer = data.subarray(offset.get(), offset.get() + streamMetadata.byteLength);
        offset.add(streamMetadata.byteLength);
    }
  }
  if (column.type !== "complexType") throw new Error(`Shared dictionary column ${column.name} must be a complex (struct) column.`);
  if (!dictionaryOffsetBuffer || !dictionaryBuffer) throw new Error(`Incomplete shared dictionary for column "${column.name}"`);
  const childFields = column.complexType.children;
  const stringDictionaryVectors = [];
  const sharedDictionaryCache = symbolTableBuffer ? {} : void 0;
  let i = 0;
  for (const childField of childFields) {
    const numStreams = decodeVarintInt32(data, offset, 1)[0];
    if (numStreams === 0) continue;
    const columnName = childField.name ? `${column.name}${childField.name}` : column.name;
    if (propertyColumnNames) {
      if (!propertyColumnNames.has(columnName)) {
        skipColumn(numStreams, data, offset);
        continue;
      }
    }
    if (childField.type !== "scalarField" || childField.scalarField.physicalType !== ScalarType.STRING) throw new Error("Currently only scalar string fields are implemented for a struct.");
    if (numStreams > 1 && !childField.nullable || numStreams === 1 && childField.nullable) throw new Error(`The number of streams for the child field ${childField.name} does not match its nullability. nullibilty: ${childField.nullable}, numStreams: ${numStreams}`);
    let presentStreamBitVector;
    if (childField.nullable) {
      const presentStreamMetadata = decodeStreamMetadata(data, offset);
      presentStreamBitVector = new BitVector(decodeBooleanRle(data, presentStreamMetadata.numValues, presentStreamMetadata.byteLength, offset), presentStreamMetadata.numValues);
    }
    const offsetStream = decodeUnsignedInt32Stream(data, offset, decodeStreamMetadata(data, offset), void 0, presentStreamBitVector);
    if (symbolTableBuffer) {
      if (!symbolOffsetBuffer) throw new Error(`Incomplete shared FSST dictionary for column "${columnName}"`);
      stringDictionaryVectors[i++] = new StringFsstDictionaryVector(columnName, offsetStream, dictionaryOffsetBuffer, dictionaryBuffer, symbolOffsetBuffer, symbolTableBuffer, presentStreamBitVector, sharedDictionaryCache);
    } else stringDictionaryVectors[i++] = new StringDictionaryVector(columnName, offsetStream, dictionaryOffsetBuffer, dictionaryBuffer, presentStreamBitVector);
  }
  return stringDictionaryVectors;
}
var ObjectFlatVector = class extends Vector {
  constructor(name, values, nullabilityBuffer) {
    super(name, /* @__PURE__ */ new Uint8Array(0), nullabilityBuffer ?? values.length);
    this.values = values;
  }
  getValueFromBuffer(index) {
    return this.values[index];
  }
};
function decodeMapPropertyColumn(data, offset, columnMetadata, numStreams) {
  const columnNames = getMapColumnNames(columnMetadata);
  if (numStreams === 0) return columnNames.map((name) => new ObjectFlatVector(name, []));
  const streams = decodeMapStreams(data, offset, numStreams);
  const featureCount = (streams.presentStream ? streams.presentCount : streams.lengthStream.length) / columnNames.length;
  const vectors = [];
  let countsCursor = 0;
  let valuesCursor = 0;
  for (let childIndex = 0; childIndex < columnNames.length; childIndex++) {
    const child = decodeChildColumn(streams, childIndex, featureCount, countsCursor, valuesCursor);
    vectors.push(new ObjectFlatVector(columnNames[childIndex], child.value, child.nullabilityBuffer));
    countsCursor = child.countsEnd;
    valuesCursor = child.valuesEnd;
  }
  return vectors;
}
function getMapColumnNames(columnMetadata) {
  const children = columnMetadata.type === "complexType" ? columnMetadata.complexType.children : void 0;
  if (!children || children.length === 0) return [columnMetadata.name];
  return children.map((child) => columnMetadata.name + (child.name ?? ""));
}
function decodeMapStreams(data, offset, numStreams) {
  const dictionaryMask = data[offset.get()];
  offset.add(1);
  const lengthStream2 = decodeUnsignedInt32Stream(data, offset, decodeStreamMetadata(data, offset));
  let remainingStreams = numStreams - 1;
  const dictionary = [];
  if (dictionaryMask & 1) remainingStreams -= decodeStringDictionary(data, offset, dictionary);
  remainingStreams -= decodeIntegerDictionaries(data, offset, dictionaryMask, dictionary);
  remainingStreams -= decodeFloatingPointDictionaries(data, offset, dictionaryMask, dictionary);
  let presentStream;
  let presentCount = 0;
  if (dictionaryMask & 128) {
    const presence = decodePresenceStream(data, offset);
    presentStream = presence.value;
    presentCount = presence.count;
    remainingStreams--;
  }
  let flattenedValues = /* @__PURE__ */ new Uint32Array(0);
  if (remainingStreams > 0) {
    flattenedValues = decodeUnsignedInt32Stream(data, offset, decodeStreamMetadata(data, offset));
    remainingStreams--;
  }
  if (remainingStreams !== 0) throw new Error(`Unexpected number of remaining streams while decoding map column: ${remainingStreams}`);
  return {
    lengthStream: lengthStream2,
    dictionary,
    presentStream,
    presentCount,
    flattenedValues
  };
}
function decodeStringDictionary(data, offset, dictionary) {
  const stringStreamCount = data[offset.get()];
  offset.add(1);
  const strings = decodeString$1("", data, offset, stringStreamCount);
  if (strings) for (let i = 0; i < strings.size; i++) dictionary.push(strings.getValue(i));
  return stringStreamCount;
}
function decodeIntegerDictionaries(data, offset, dictionaryMask, dictionary) {
  let consumed = 0;
  if (dictionaryMask & 2) {
    pushAll(dictionary, decodeSignedInt32Stream(data, offset, decodeStreamMetadata(data, offset)));
    consumed++;
  } else if (dictionaryMask & 8) {
    pushAll(dictionary, decodeSignedInt64Stream(data, offset, decodeStreamMetadata(data, offset)));
    consumed++;
  }
  if (dictionaryMask & 4) {
    pushAll(dictionary, decodeUnsignedInt32Stream(data, offset, decodeStreamMetadata(data, offset)));
    consumed++;
  } else if (dictionaryMask & 16) {
    pushAll(dictionary, decodeUnsignedInt64Stream(data, offset, decodeStreamMetadata(data, offset)));
    consumed++;
  }
  return consumed;
}
function decodeFloatingPointDictionaries(data, offset, dictionaryMask, dictionary) {
  let consumed = 0;
  if (dictionaryMask & 32) {
    pushAll(dictionary, decodeFloatsLE(data, offset, decodeStreamMetadata(data, offset).numValues));
    consumed++;
  }
  if (dictionaryMask & 64) {
    pushAll(dictionary, decodeDoublesLE(data, offset, decodeStreamMetadata(data, offset).numValues));
    consumed++;
  }
  return consumed;
}
function decodePresenceStream(data, offset) {
  const streamMetadata = decodeStreamMetadata(data, offset);
  if (streamMetadata.physicalStreamType !== "PRESENT") throw new Error(`Expected PRESENT stream for map column but found: ${streamMetadata.physicalStreamType}`);
  const count = streamMetadata.numValues;
  const streamDataStart = offset.get();
  const value = new BitVector(decodeBooleanRle(data, count, streamMetadata.byteLength, offset), count);
  offset.set(streamDataStart + streamMetadata.byteLength);
  return {
    value,
    count
  };
}
function decodeChildColumn(streams, childIndex, featureCount, countsCursor, valuesCursor) {
  const { lengthStream: lengthStream2, flattenedValues, presentStream, dictionary } = streams;
  const presentOffset = childIndex * featureCount;
  let presentInChild = featureCount;
  let nullabilityBuffer;
  if (presentStream) {
    nullabilityBuffer = new BitVector(new Uint8Array(Math.ceil(featureCount / 8)), featureCount);
    presentInChild = 0;
    for (let i = 0; i < featureCount; i++) if (presentStream.get(presentOffset + i)) {
      nullabilityBuffer.set(i, true);
      presentInChild++;
    }
  }
  const countsEnd = countsCursor + presentInChild;
  if (countsEnd > lengthStream2.length) throw new Error("Merged map counts underflow while decoding child streams");
  const value = new Array(featureCount);
  let countCursor = countsCursor;
  let flattenedIndex = valuesCursor;
  for (let featureIndex = 0; featureIndex < featureCount; featureIndex++) {
    if (presentStream && !presentStream.get(presentOffset + featureIndex)) {
      value[featureIndex] = null;
      continue;
    }
    const endIndex = flattenedIndex + lengthStream2[countCursor++];
    if (endIndex > flattenedValues.length) throw new Error("Map value stream underflow while decoding feature payload");
    const decoded = decodeFeatureValue(flattenedValues, flattenedIndex, endIndex, dictionary);
    value[featureIndex] = decoded.value;
    flattenedIndex = decoded.nextIndex;
  }
  let childValueCount = 0;
  for (let i = countsCursor; i < countsEnd; i++) childValueCount += lengthStream2[i];
  const valuesEnd = valuesCursor + childValueCount;
  if (flattenedIndex !== valuesEnd) throw new Error("Unused flattened map values remain after decode");
  return {
    value,
    nullabilityBuffer,
    countsEnd,
    valuesEnd
  };
}
function decodeFeatureValue(flattenedValues, startIndex, endIndex, dictionary) {
  if (endIndex - startIndex === 1 || flattenedValues[startIndex] === 3) return decodeValue(flattenedValues, startIndex, endIndex, dictionary);
  return decodeMapEntries(flattenedValues, startIndex, endIndex, dictionary);
}
function decodeMapEntries(flattenedValues, startIndex, endIndex, dictionary) {
  const value = /* @__PURE__ */ Object.create(null);
  let index = startIndex;
  while (index < endIndex) {
    const key = decodeScalarByIndex(flattenedValues[index++], dictionary);
    if (typeof key !== "string") throw new Error(`Map key dictionary index does not resolve to a string: ${key}`);
    const decoded = decodeValue(flattenedValues, index, endIndex, dictionary);
    value[key] = decoded.value;
    index = decoded.nextIndex;
  }
  return {
    value,
    nextIndex: index
  };
}
function decodeValue(flattenedValues, startIndex, endIndex, dictionary) {
  if (startIndex >= endIndex) throw new Error("Unexpected end of map value stream");
  const token = flattenedValues[startIndex];
  if (token === 0) return {
    value: false,
    nextIndex: startIndex + 1
  };
  if (token === 1) return {
    value: true,
    nextIndex: startIndex + 1
  };
  if (token === 2) {
    const valueEndIndex = decodeNestedPayloadEnd(flattenedValues, startIndex, endIndex);
    return {
      value: decodeMapEntries(flattenedValues, startIndex + 2, valueEndIndex, dictionary).value,
      nextIndex: valueEndIndex
    };
  }
  if (token === 3) {
    const valueEndIndex = decodeNestedPayloadEnd(flattenedValues, startIndex, endIndex);
    const value = [];
    let index = startIndex + 2;
    while (index < valueEndIndex) {
      const nested = decodeValue(flattenedValues, index, valueEndIndex, dictionary);
      value.push(nested.value);
      index = nested.nextIndex;
    }
    return {
      value,
      nextIndex: valueEndIndex
    };
  }
  return {
    value: decodeScalarByIndex(token, dictionary),
    nextIndex: startIndex + 1
  };
}
function decodeNestedPayloadEnd(flattenedValues, startIndex, endIndex) {
  if (startIndex + 1 >= endIndex) throw new Error("Missing length for nested map/list payload");
  const encodedLength = flattenedValues[startIndex + 1];
  if (encodedLength < 2) throw new Error(`Invalid nested payload length: ${encodedLength}`);
  const valueEndIndex = startIndex + encodedLength;
  if (valueEndIndex > endIndex) throw new Error("Nested payload exceeds containing payload bounds");
  return valueEndIndex;
}
function decodeScalarByIndex(token, dictionary) {
  const dictionaryIndex = token - 4;
  if (dictionaryIndex < 0 || dictionaryIndex >= dictionary.length) throw new Error(`Scalar dictionary index out of range: ${token}`);
  return dictionary[dictionaryIndex];
}
function pushAll(dictionary, values) {
  for (const value of values) dictionary.push(value);
}
function decodePropertyColumn(data, offset, columnMetadata, numStreams, numFeatures, propertyColumnNames) {
  if (columnMetadata.type === "scalarType") {
    if (propertyColumnNames && !propertyColumnNames.has(columnMetadata.name)) {
      skipColumn(numStreams, data, offset);
      return null;
    }
    return decodeScalarPropertyColumn(numStreams, data, offset, numFeatures, columnMetadata.scalarType, columnMetadata);
  }
  if (columnMetadata.complexType?.physicalType === ComplexType.MAP) return decodeMapPropertyColumn(data, offset, columnMetadata, numStreams);
  if (numStreams === 0) return null;
  return decodeSharedDictionary(data, offset, columnMetadata, propertyColumnNames);
}
function decodeScalarPropertyColumn(numStreams, data, offset, numFeatures, column, columnMetadata) {
  let nullabilityBuffer;
  if (numStreams === 0) return null;
  if (columnMetadata.nullable) {
    const presentStreamMetadata = decodeStreamMetadata(data, offset);
    const numValues = presentStreamMetadata.numValues;
    const streamDataStart = offset.get();
    const presentVector = decodeBooleanRle(data, numValues, presentStreamMetadata.byteLength, offset);
    offset.set(streamDataStart + presentStreamMetadata.byteLength);
    nullabilityBuffer = new BitVector(presentVector, presentStreamMetadata.numValues);
  }
  const sizeOrNullabilityBuffer = nullabilityBuffer ?? numFeatures;
  switch (column.physicalType) {
    case ScalarType.UINT_32:
    case ScalarType.INT_32:
      return decodeInt32Column(data, offset, columnMetadata, column, sizeOrNullabilityBuffer);
    case ScalarType.STRING: {
      const stringDataStreams = columnMetadata.nullable ? numStreams - 1 : numStreams;
      return decodeString$1(columnMetadata.name, data, offset, stringDataStreams, nullabilityBuffer) ?? null;
    }
    case ScalarType.BOOLEAN:
      return decodeBooleanColumn(data, offset, columnMetadata, numFeatures, sizeOrNullabilityBuffer);
    case ScalarType.UINT_64:
    case ScalarType.INT_64:
      return decodeInt64Column(data, offset, columnMetadata, sizeOrNullabilityBuffer, column);
    case ScalarType.FLOAT:
      return decodeFloatColumn(data, offset, columnMetadata, sizeOrNullabilityBuffer);
    case ScalarType.DOUBLE:
      return decodeDoubleColumn(data, offset, columnMetadata, sizeOrNullabilityBuffer);
    default:
      throw new Error(`The specified data type for the field is currently not supported: ${column}`);
  }
}
function decodeBooleanColumn(data, offset, column, _numFeatures, sizeOrNullabilityBuffer) {
  const dataStreamMetadata = decodeStreamMetadata(data, offset);
  const numValues = dataStreamMetadata.numValues;
  const streamDataStart = offset.get();
  const nullabilityBuffer = isNullabilityBuffer(sizeOrNullabilityBuffer) ? sizeOrNullabilityBuffer : void 0;
  const dataStream = decodeBooleanRle(data, numValues, dataStreamMetadata.byteLength, offset, nullabilityBuffer);
  offset.set(streamDataStart + dataStreamMetadata.byteLength);
  const dataVector = new BitVector(dataStream, numValues);
  return new BooleanFlatVector(column.name, dataVector, sizeOrNullabilityBuffer);
}
function decodeFloatColumn(data, offset, column, sizeOrNullabilityBuffer) {
  const dataStreamMetadata = decodeStreamMetadata(data, offset);
  const nullabilityBuffer = isNullabilityBuffer(sizeOrNullabilityBuffer) ? sizeOrNullabilityBuffer : void 0;
  const dataStream = decodeFloatsLE(data, offset, dataStreamMetadata.numValues, nullabilityBuffer);
  return new FloatFlatVector(column.name, dataStream, sizeOrNullabilityBuffer);
}
function decodeDoubleColumn(data, offset, column, sizeOrNullabilityBuffer) {
  const dataStreamMetadata = decodeStreamMetadata(data, offset);
  const nullabilityBuffer = isNullabilityBuffer(sizeOrNullabilityBuffer) ? sizeOrNullabilityBuffer : void 0;
  const dataStream = decodeDoublesLE(data, offset, dataStreamMetadata.numValues, nullabilityBuffer);
  return new DoubleFlatVector(column.name, dataStream, sizeOrNullabilityBuffer);
}
function decodeInt64Column(data, offset, column, sizeOrNullabilityBuffer, scalarColumn) {
  const dataStreamMetadata = decodeStreamMetadata(data, offset);
  const vectorType = getVectorType(dataStreamMetadata, sizeOrNullabilityBuffer, data, offset, "int64");
  const isSigned = scalarColumn.physicalType === ScalarType.INT_64;
  if (vectorType === 0) {
    const nullabilityBuffer = isNullabilityBuffer(sizeOrNullabilityBuffer) ? sizeOrNullabilityBuffer : void 0;
    const dataStream = isSigned ? decodeSignedInt64Stream(data, offset, dataStreamMetadata, nullabilityBuffer) : decodeUnsignedInt64Stream(data, offset, dataStreamMetadata, nullabilityBuffer);
    return new Int64FlatVector(column.name, dataStream, sizeOrNullabilityBuffer);
  }
  if (vectorType === 2) {
    const id = decodeSequenceInt64Stream(data, offset, dataStreamMetadata);
    return new Int64SequenceVector(column.name, id[0], id[1], dataStreamMetadata.numRleValues, isSigned);
  }
  const constValue = isSigned ? decodeSignedConstInt64Stream(data, offset, dataStreamMetadata) : decodeUnsignedConstInt64Stream(data, offset, dataStreamMetadata);
  return new Int64ConstVector(column.name, constValue, sizeOrNullabilityBuffer, isSigned);
}
function decodeInt32Column(data, offset, column, scalarColumn, sizeOrNullabilityBuffer) {
  const dataStreamMetadata = decodeStreamMetadata(data, offset);
  const vectorType = getVectorType(dataStreamMetadata, sizeOrNullabilityBuffer, data, offset);
  const isSigned = scalarColumn.physicalType === ScalarType.INT_32;
  if (vectorType === 0) {
    const nullabilityBuffer = isNullabilityBuffer(sizeOrNullabilityBuffer) ? sizeOrNullabilityBuffer : void 0;
    const dataStream = isSigned ? decodeSignedInt32Stream(data, offset, dataStreamMetadata, void 0, nullabilityBuffer) : decodeUnsignedInt32Stream(data, offset, dataStreamMetadata, void 0, nullabilityBuffer);
    return new Int32FlatVector(column.name, dataStream, sizeOrNullabilityBuffer);
  }
  if (vectorType === 2) {
    const id = decodeSequenceInt32Stream(data, offset, dataStreamMetadata);
    return new Int32SequenceVector(column.name, id[0], id[1], dataStreamMetadata.numRleValues, isSigned);
  }
  const constValue = isSigned ? decodeSignedConstInt32Stream(data, offset, dataStreamMetadata) : decodeUnsignedConstInt32Stream(data, offset, dataStreamMetadata);
  return new Int32ConstVector(column.name, constValue, sizeOrNullabilityBuffer, isSigned);
}
function isNullabilityBuffer(sizeOrNullabilityBuffer) {
  return sizeOrNullabilityBuffer instanceof BitVector;
}
var ColumnTypeCode = {
  /** Id columns occupy 0..3. */
  ID: 0,
  /** Set on an id column whose values can be null. */
  ID_NULLABLE: 1,
  /** Set on an id column holding 64-bit rather than 32-bit ids. */
  ID_LONG: 2,
  GEOMETRY: 4,
  /** Scalar properties are `SCALAR_BASE + scalarType * 2 + (nullable ? 1 : 0)`. */
  SCALAR_BASE: 10,
  STRUCT: 30,
  MAP: 31
};
function decodeColumnType(typeCode) {
  switch (typeCode) {
    case ColumnTypeCode.ID:
    case ColumnTypeCode.ID | ColumnTypeCode.ID_NULLABLE:
    case ColumnTypeCode.ID | ColumnTypeCode.ID_LONG:
    case ColumnTypeCode.ID | ColumnTypeCode.ID_LONG | ColumnTypeCode.ID_NULLABLE:
      return {
        nullable: (typeCode & ColumnTypeCode.ID_NULLABLE) !== 0,
        columnScope: ColumnScope.FEATURE,
        type: "scalarType",
        scalarType: {
          longID: (typeCode & ColumnTypeCode.ID_LONG) !== 0,
          type: "logicalType",
          logicalType: LogicalScalarType.ID
        }
      };
    case ColumnTypeCode.GEOMETRY:
      return {
        nullable: false,
        columnScope: ColumnScope.FEATURE,
        type: "complexType",
        complexType: {
          type: "physicalType",
          physicalType: ComplexType.GEOMETRY,
          children: []
        }
      };
    case ColumnTypeCode.STRUCT:
      return {
        nullable: false,
        columnScope: ColumnScope.FEATURE,
        type: "complexType",
        complexType: {
          type: "physicalType",
          physicalType: ComplexType.STRUCT,
          children: []
        }
      };
    case ColumnTypeCode.MAP:
      return {
        nullable: true,
        columnScope: ColumnScope.FEATURE,
        type: "complexType",
        complexType: {
          type: "physicalType",
          physicalType: ComplexType.MAP,
          children: []
        }
      };
    default:
      return mapScalarType(typeCode);
  }
}
function columnTypeHasName(typeCode) {
  return typeCode >= ColumnTypeCode.SCALAR_BASE;
}
function columnTypeHasChildren(typeCode) {
  return typeCode === ColumnTypeCode.STRUCT || typeCode === ColumnTypeCode.MAP;
}
function hasStreamCount(column) {
  if (column.type === "scalarType") {
    const scalarCol = column.scalarType;
    if (scalarCol.type === "physicalType") switch (scalarCol.physicalType) {
      case ScalarType.BOOLEAN:
      case ScalarType.INT_8:
      case ScalarType.UINT_8:
      case ScalarType.INT_32:
      case ScalarType.UINT_32:
      case ScalarType.INT_64:
      case ScalarType.UINT_64:
      case ScalarType.FLOAT:
      case ScalarType.DOUBLE:
        return false;
      case ScalarType.STRING:
        return true;
      default:
        return false;
    }
    if (scalarCol.type === "logicalType") return false;
  } else if (column.type === "complexType") {
    const complexCol = column.complexType;
    if (complexCol.type === "physicalType") switch (complexCol.physicalType) {
      case ComplexType.GEOMETRY:
      case ComplexType.STRUCT:
      case ComplexType.MAP:
        return true;
      default:
        return false;
    }
  }
  console.warn("Unexpected column type in hasStreamCount", column);
  return false;
}
function isLogicalIdColumn(column) {
  return column.type === "scalarType" && column.scalarType?.type === "logicalType" && column.scalarType.logicalType === LogicalScalarType.ID;
}
function isGeometryColumn(column) {
  return column.type === "complexType" && column.complexType?.type === "physicalType" && column.complexType.physicalType === ComplexType.GEOMETRY;
}
function mapScalarType(typeCode) {
  let physicalType;
  switch (typeCode) {
    case 10:
    case 11:
      physicalType = ScalarType.BOOLEAN;
      break;
    case 12:
    case 13:
      physicalType = ScalarType.INT_8;
      break;
    case 14:
    case 15:
      physicalType = ScalarType.UINT_8;
      break;
    case 16:
    case 17:
      physicalType = ScalarType.INT_32;
      break;
    case 18:
    case 19:
      physicalType = ScalarType.UINT_32;
      break;
    case 20:
    case 21:
      physicalType = ScalarType.INT_64;
      break;
    case 22:
    case 23:
      physicalType = ScalarType.UINT_64;
      break;
    case 24:
    case 25:
      physicalType = ScalarType.FLOAT;
      break;
    case 26:
    case 27:
      physicalType = ScalarType.DOUBLE;
      break;
    case 28:
    case 29:
      physicalType = ScalarType.STRING;
      break;
    default:
      return null;
  }
  return {
    nullable: (typeCode & 1) !== 0,
    columnScope: ColumnScope.FEATURE,
    type: "scalarType",
    scalarType: {
      longID: false,
      type: "physicalType",
      physicalType
    }
  };
}
var textDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
var SUPPORTED_COLUMN_TYPES = "0-3(ID), 4(GEOMETRY), 10-29(scalars), 30(STRUCT), 31(MAP)";
var SUPPORTED_FIELD_TYPES = "10-29(scalars), 30(STRUCT), 31(MAP)";
function decodeString(src, offset) {
  const length = decodeVarintInt32(src, offset, 1)[0];
  if (length === 0) return "";
  const start = offset.get();
  const end = start + length;
  const view = src.subarray(start, end);
  offset.add(length);
  return textDecoder.decode(view);
}
function columnToField(column) {
  const name = column.name;
  const nullable = column.nullable;
  return column.type === "scalarType" ? {
    type: "scalarField",
    scalarField: column.scalarType,
    name,
    nullable
  } : {
    type: "complexField",
    complexField: column.complexType,
    name,
    nullable
  };
}
function decodeField(src, offset) {
  const typeCode = decodeVarintInt32(src, offset, 1)[0] >>> 0;
  const base = typeCode >= ColumnTypeCode.SCALAR_BASE ? decodeColumnType(typeCode) : null;
  if (!base) throw new Error(`Unsupported field type code ${typeCode}. Supported: ${SUPPORTED_FIELD_TYPES}`);
  const column = {
    ...base,
    name: decodeString(src, offset)
  };
  if (column.type === "complexType" && columnTypeHasChildren(typeCode)) {
    const complexCol = column.complexType;
    const childCount = decodeVarintInt32(src, offset, 1)[0] >>> 0;
    complexCol.children = new Array(childCount);
    for (let i = 0; i < childCount; i++) complexCol.children[i] = decodeField(src, offset);
  }
  return columnToField(column);
}
function decodeColumn(src, offset) {
  const typeCode = decodeVarintInt32(src, offset, 1)[0] >>> 0;
  const base = decodeColumnType(typeCode);
  if (!base) throw new Error(`Unsupported column type code ${typeCode}. Supported: ${SUPPORTED_COLUMN_TYPES}`);
  let name;
  if (columnTypeHasName(typeCode)) name = decodeString(src, offset);
  else if (typeCode < ColumnTypeCode.GEOMETRY) name = "id";
  else if (typeCode === ColumnTypeCode.GEOMETRY) name = "geometry";
  else throw new Error(`Unsupported column type code ${typeCode}. Supported: ${SUPPORTED_COLUMN_TYPES}`);
  const column = {
    ...base,
    name
  };
  if (column.type === "complexType" && columnTypeHasChildren(typeCode)) {
    const childCount = decodeVarintInt32(src, offset, 1)[0] >>> 0;
    const complexCol = column.complexType;
    complexCol.children = new Array(childCount);
    for (let i = 0; i < childCount; i++) complexCol.children[i] = decodeField(src, offset);
  }
  return column;
}
function decodeEmbeddedTileSetMetadata(bytes, offset) {
  const meta = {};
  meta.featureTables = [];
  const table = {};
  table.name = decodeString(bytes, offset);
  if (table.name.length === 0) throw new Error("Missing layer name");
  const extent = decodeVarintInt32(bytes, offset, 1)[0] >>> 0;
  const columnCount = decodeVarintInt32(bytes, offset, 1)[0] >>> 0;
  table.columns = new Array(columnCount);
  for (let j = 0; j < columnCount; j++) table.columns[j] = decodeColumn(bytes, offset);
  meta.featureTables.push(table);
  return [meta, extent];
}
function decodeTile(tile, geometryScaling, idWithinMaxSafeInteger = true) {
  const offset = new IntWrapper(0);
  const featureTables = [];
  while (offset.get() < tile.length) {
    const blockLength = decodeVarintInt32(tile, offset, 1)[0] >>> 0;
    const blockEnd = offset.get() + blockLength;
    if (blockEnd > tile.length) throw new Error(`Block overruns tile: ${blockEnd} > ${tile.length}`);
    if (decodeVarintInt32(tile, offset, 1)[0] >>> 0 !== 1) {
      offset.set(blockEnd);
      continue;
    }
    const [metadata, extent] = decodeEmbeddedTileSetMetadata(tile, offset);
    const featureTableMetadata = metadata.featureTables[0];
    let idVector = null;
    let geometryVector = null;
    const propertyVectors = [];
    let numFeatures = 0;
    for (const columnMetadata of featureTableMetadata.columns) {
      const columnName = columnMetadata.name;
      if (isLogicalIdColumn(columnMetadata)) {
        let nullabilityBuffer = null;
        if (columnMetadata.nullable) {
          const presentStreamMetadata = decodeStreamMetadata(tile, offset);
          const streamDataStart = offset.get();
          const values = decodeBooleanRle(tile, presentStreamMetadata.numValues, presentStreamMetadata.byteLength, offset);
          offset.set(streamDataStart + presentStreamMetadata.byteLength);
          nullabilityBuffer = new BitVector(values, presentStreamMetadata.numValues);
        }
        const idDataStreamMetadata = decodeStreamMetadata(tile, offset);
        numFeatures = nullabilityBuffer ? nullabilityBuffer.size() : idDataStreamMetadata.decompressedCount;
        idVector = decodeIdColumn(tile, columnMetadata, offset, columnName, idDataStreamMetadata, nullabilityBuffer ?? numFeatures, idWithinMaxSafeInteger);
      } else if (isGeometryColumn(columnMetadata)) {
        const numStreams = decodeVarintInt32(tile, offset, 1)[0];
        if (numFeatures === 0) {
          const savedOffset = offset.get();
          numFeatures = decodeStreamMetadata(tile, offset).decompressedCount;
          offset.set(savedOffset);
        }
        if (geometryScaling) geometryScaling.scale = geometryScaling.extent / extent;
        geometryVector = decodeGeometryColumn(tile, numStreams, offset, numFeatures, geometryScaling);
      } else {
        const numStreams = hasStreamCount(columnMetadata) ? decodeVarintInt32(tile, offset, 1)[0] : 1;
        if (numStreams === 0) continue;
        const propertyVector = decodePropertyColumn(tile, offset, columnMetadata, numStreams, numFeatures, void 0);
        if (propertyVector) {
          if (Array.isArray(propertyVector)) for (const property of propertyVector) propertyVectors.push(property);
          else propertyVectors.push(propertyVector);
        }
      }
    }
    const featureTable = new FeatureTable(featureTableMetadata.name, geometryVector, idVector, propertyVectors, extent);
    featureTables.push(featureTable);
    offset.set(blockEnd);
  }
  return featureTables;
}
function decodeIdColumn(tile, columnMetadata, offset, columnName, idDataStreamMetadata, sizeOrNullabilityBuffer, idWithinMaxSafeInteger = false) {
  const idDataType = columnMetadata.scalarType?.longID ? ScalarType.UINT_64 : ScalarType.UINT_32;
  const nullabilityBuffer = typeof sizeOrNullabilityBuffer === "number" ? void 0 : sizeOrNullabilityBuffer;
  const vectorType = getVectorType(idDataStreamMetadata, sizeOrNullabilityBuffer, tile, offset, idDataType === ScalarType.UINT_64 ? "int64" : "int32");
  if (idDataType === ScalarType.UINT_32) switch (vectorType) {
    case 0:
      return new Int32FlatVector(columnName, decodeUnsignedInt32Stream(tile, offset, idDataStreamMetadata, void 0, nullabilityBuffer), sizeOrNullabilityBuffer);
    case 2: {
      const id = decodeSequenceInt32Stream(tile, offset, idDataStreamMetadata);
      return new Int32SequenceVector(columnName, id[0], id[1], idDataStreamMetadata.numRleValues, false);
    }
    case 1:
      return new Int32ConstVector(columnName, decodeUnsignedConstInt32Stream(tile, offset, idDataStreamMetadata), sizeOrNullabilityBuffer, false);
  }
  switch (vectorType) {
    case 0:
      if (idWithinMaxSafeInteger) return new DoubleFlatVector(columnName, decodeUnsignedInt64AsFloat64Stream(tile, offset, idDataStreamMetadata, nullabilityBuffer), sizeOrNullabilityBuffer);
      return new Int64FlatVector(columnName, decodeUnsignedInt64Stream(tile, offset, idDataStreamMetadata, nullabilityBuffer), sizeOrNullabilityBuffer);
    case 2: {
      const id = decodeSequenceInt64Stream(tile, offset, idDataStreamMetadata);
      return new Int64SequenceVector(columnName, id[0], id[1], idDataStreamMetadata.numRleValues, false);
    }
    case 1:
      return new Int64ConstVector(columnName, decodeUnsignedConstInt64Stream(tile, offset, idDataStreamMetadata), sizeOrNullabilityBuffer, false);
  }
  throw new Error("Vector type not supported for id column.");
}
function encodeFloatsLE(values) {
  const buffer = new Uint8Array(values.length * 4);
  const view = new DataView(buffer.buffer);
  for (let i = 0; i < values.length; i++) view.setFloat32(i * 4, values[i], true);
  return buffer;
}
function encodeDoubleLE(values) {
  const buffer = new Uint8Array(values.length * Float64Array.BYTES_PER_ELEMENT);
  const view = new DataView(buffer.buffer);
  for (let i = 0; i < values.length; i++) view.setFloat64(i * Float64Array.BYTES_PER_ELEMENT, values[i], true);
  return buffer;
}
var textEncoder = new TextEncoder();
function encodeUtf8Strings(strings) {
  let capacity = 0;
  for (const string of strings) capacity += string.length * 3;
  const bytes = new Uint8Array(capacity);
  const lengths = new Uint32Array(strings.length);
  let offset = 0;
  for (let i = 0; i < strings.length; i++) {
    const string = strings[i];
    const start = offset;
    let code = 0;
    for (let c = 0; c < string.length && code < 128; c++) {
      code = string.charCodeAt(c);
      bytes[offset++] = code;
    }
    if (code >= 128) offset = start + textEncoder.encodeInto(string, bytes.subarray(start)).written;
    lengths[i] = offset - start;
  }
  return {
    bytes: bytes.slice(0, offset),
    lengths
  };
}
function concatenateBuffers$2(...buffers) {
  const totalLength = buffers.reduce((sum, buf) => sum + buf.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const buffer of buffers) {
    result.set(buffer, offset);
    offset += buffer.length;
  }
  return result;
}
function encodePresence(bits, coding) {
  const bitmap = new Uint8Array(Math.ceil(bits.length / 8));
  for (let i = 0; i < bits.length; i++) if (bits[i]) bitmap[i >> 3] |= 1 << (i & 7);
  return coding === 0 ? bitmap : encodeByteRle(bitmap);
}
function createStream$1(physicalType, data, options = {}) {
  const count = options.count ?? 0;
  return buildEncodedStream$2({
    physicalStreamType: physicalType,
    logicalStreamType: options.logical ?? {},
    logicalLevelTechnique1: "NONE",
    logicalLevelTechnique2: "NONE",
    physicalLevelTechnique: options.technique ?? "NONE",
    numValues: count,
    byteLength: data.length,
    decompressedCount: count
  }, data);
}
function buildEncodedStream$2(streamMetadata, encodedData) {
  const metadataBuffer = encodeStreamMetadata$2({
    ...streamMetadata,
    byteLength: encodedData.length
  });
  const result = new Uint8Array(metadataBuffer.length + encodedData.length);
  result.set(metadataBuffer, 0);
  result.set(encodedData, metadataBuffer.length);
  return result;
}
function encodeStreamMetadata$2(metadata) {
  const buffer = /* @__PURE__ */ new Uint8Array(100);
  let writeOffset = 0;
  buffer[writeOffset++] = encodeStreamTypeByte(metadata);
  buffer[writeOffset++] = encodeEncodingsByte(metadata);
  const offset = new IntWrapper(writeOffset);
  encodeVarintInt32Value(metadata.numValues, buffer, offset);
  encodeVarintInt32Value(metadata.byteLength, buffer, offset);
  if (isRleMetadata$1(metadata)) {
    encodeVarintInt32Value(metadata.runs, buffer, offset);
    encodeVarintInt32Value(metadata.numRleValues, buffer, offset);
  }
  return buffer.slice(0, offset.get());
}
function encodeStreamTypeByte(metadata) {
  const physicalTypeIndex = Object.values(PhysicalStreamType).indexOf(metadata.physicalStreamType);
  const lowerNibble = getLogicalSubtypeValue$1(metadata);
  return physicalTypeIndex << 4 | lowerNibble;
}
function getLogicalSubtypeValue$1(metadata) {
  const { physicalStreamType, logicalStreamType } = metadata;
  switch (physicalStreamType) {
    case "DATA":
      return logicalStreamType.dictionaryType !== void 0 ? Object.values(DictionaryType).indexOf(logicalStreamType.dictionaryType) : 0;
    case "OFFSET":
      return logicalStreamType.offsetType !== void 0 ? Object.values(OffsetType).indexOf(logicalStreamType.offsetType) : 0;
    case "LENGTH":
      return logicalStreamType.lengthType !== void 0 ? Object.values(LengthType).indexOf(logicalStreamType.lengthType) : 0;
    default:
      return 0;
  }
}
function encodeEncodingsByte(metadata) {
  const llt1Index = Object.values(LogicalLevelTechnique).indexOf(metadata.logicalLevelTechnique1);
  const llt2Index = Object.values(LogicalLevelTechnique).indexOf(metadata.logicalLevelTechnique2);
  const pltIndex = Object.values(PhysicalLevelTechnique).indexOf(metadata.physicalLevelTechnique);
  return llt1Index << 5 | llt2Index << 2 | pltIndex;
}
function isRleMetadata$1(metadata) {
  return "runs" in metadata && "numRleValues" in metadata;
}
function concatenateBuffers$1(...buffers) {
  const totalLength = buffers.reduce((sum, buf) => sum + buf.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const buffer of buffers) {
    result.set(buffer, offset);
    offset += buffer.length;
  }
  return result;
}
function encodeTypeCode(typeCode) {
  const buffer = /* @__PURE__ */ new Uint8Array(5);
  const offset = new IntWrapper(0);
  encodeVarintInt32Value(typeCode, buffer, offset);
  return buffer.slice(0, offset.get());
}
function encodeFieldName(name) {
  const nameBytes = new TextEncoder().encode(name);
  const lengthBuf = /* @__PURE__ */ new Uint8Array(5);
  const offset = new IntWrapper(0);
  encodeVarintInt32Value(nameBytes.length, lengthBuf, offset);
  return concatenateBuffers$1(lengthBuf.slice(0, offset.get()), nameBytes);
}
function encodeChildCount(count) {
  const buffer = /* @__PURE__ */ new Uint8Array(5);
  const offset = new IntWrapper(0);
  encodeVarintInt32Value(count, buffer, offset);
  return buffer.slice(0, offset.get());
}
function scalarTypeCode(scalarType, nullable) {
  return ColumnTypeCode.SCALAR_BASE + scalarType * 2 + (nullable ? 1 : 0);
}
function encodeInt32NoneColumn(values) {
  const encodedData = encodeVarintInt32(encodeZigZagInt32(values));
  return buildEncodedStream$1(createStreamMetadata("NONE", "NONE", values.length), encodedData);
}
function encodeInt32NullableColumn(values) {
  return encodeNullableColumn(values, (present) => encodeInt32NoneColumn(Int32Array.from(present)));
}
function encodeUint32Column(values) {
  const encodedData = encodeVarintInt32(values);
  return buildEncodedStream$1(createStreamMetadata("NONE", "NONE", values.length), encodedData);
}
function encodeInt64NoneColumn(values) {
  const encodedData = encodeVarintInt64(new BigUint64Array(Array.from(values, (val) => encodeZigZagInt64Value(val))));
  return buildEncodedStream$1(createStreamMetadata("NONE", "NONE", values.length), encodedData);
}
function encodeInt64NullableColumn(values) {
  return encodeNullableColumn(values, (present) => encodeInt64NoneColumn(BigInt64Array.from(present)));
}
function encodeUint64Column(values) {
  const encodedData = encodeVarintInt64(values);
  return buildEncodedStream$1(createStreamMetadata("NONE", "NONE", values.length), encodedData);
}
function encodeUint64NullableColumn(values) {
  return encodeNullableColumn(values, (present) => encodeUint64Column(BigUint64Array.from(present)));
}
function encodeFloatColumn(values) {
  const encodedData = encodeFloatsLE(values);
  return buildEncodedStream$1(createFixedWidthStreamMetadata(values.length), encodedData);
}
function encodeFloatNullableColumn(values) {
  return encodeNullableColumn(values, (present) => encodeFloatColumn(Float32Array.from(present)));
}
function encodeDoubleColumn(values) {
  const encodedData = encodeDoubleLE(values);
  return buildEncodedStream$1(createFixedWidthStreamMetadata(values.length), encodedData);
}
function encodeDoubleNullableColumn(values) {
  return encodeNullableColumn(values, (present) => encodeDoubleColumn(Float64Array.from(present)));
}
function encodeBooleanColumn(values) {
  const encodedData = encodePresence(values, 1);
  return buildEncodedStream$1(createBooleanStreamMetadata(values.length), encodedData);
}
function encodeBooleanNullableColumn(values) {
  return encodeNullableColumn(values, encodeBooleanColumn);
}
function encodeNullableColumn(values, encodeColumn) {
  return concatenateBuffers(encodePresentStream(values.map((value) => value !== null)), encodeColumn(values.filter((value) => value !== null)));
}
function encodePresentStream(present) {
  return buildEncodedStream$1({
    ...createBooleanStreamMetadata(present.length),
    physicalStreamType: "PRESENT",
    logicalStreamType: {}
  }, encodePresence(present, 1));
}
function createBooleanStreamMetadata(numValues) {
  return createStreamMetadata("RLE", "NONE", numValues, "NONE");
}
function createFixedWidthStreamMetadata(numValues) {
  return createStreamMetadata("NONE", "NONE", numValues, "NONE");
}
function createStreamMetadata(logicalTechnique1, logicalTechnique2 = "NONE", numValues = 3, physicalLevelTechnique = "VARINT") {
  return {
    physicalStreamType: "DATA",
    logicalStreamType: { dictionaryType: "NONE" },
    logicalLevelTechnique1: logicalTechnique1,
    logicalLevelTechnique2: logicalTechnique2,
    physicalLevelTechnique,
    numValues,
    byteLength: 10,
    decompressedCount: numValues
  };
}
function buildEncodedStream$1(streamMetadata, encodedData) {
  const metadataBuffer = encodeStreamMetadata$1({
    ...streamMetadata,
    byteLength: encodedData.length
  });
  const result = new Uint8Array(metadataBuffer.length + encodedData.length);
  result.set(metadataBuffer, 0);
  result.set(encodedData, metadataBuffer.length);
  return result;
}
function encodeStreamMetadata$1(metadata) {
  const buffer = /* @__PURE__ */ new Uint8Array(100);
  let writeOffset = 0;
  const physicalTypeIndex = Object.values(PhysicalStreamType).indexOf(metadata.physicalStreamType);
  const lowerNibble = 0;
  buffer[writeOffset++] = physicalTypeIndex << 4 | lowerNibble;
  const llt1Index = Object.values(LogicalLevelTechnique).indexOf(metadata.logicalLevelTechnique1);
  const llt2Index = Object.values(LogicalLevelTechnique).indexOf(metadata.logicalLevelTechnique2);
  const pltIndex = Object.values(PhysicalLevelTechnique).indexOf(metadata.physicalLevelTechnique);
  buffer[writeOffset++] = llt1Index << 5 | llt2Index << 2 | pltIndex;
  const offset = new IntWrapper(writeOffset);
  encodeVarintInt32Value(metadata.numValues, buffer, offset);
  encodeVarintInt32Value(metadata.byteLength, buffer, offset);
  if (isRleMetadata(metadata)) {
    encodeVarintInt32Value(metadata.runs, buffer, offset);
    encodeVarintInt32Value(metadata.numRleValues, buffer, offset);
  }
  return buffer.slice(0, offset.get());
}
function isRleMetadata(metadata) {
  return "runs" in metadata && "numRleValues" in metadata;
}
function concatenateBuffers(...buffers) {
  const totalLength = buffers.reduce((sum, buf) => sum + buf.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const buffer of buffers) {
    result.set(buffer, offset);
    offset += buffer.length;
  }
  return result;
}
function encodePlainStrings(strings) {
  const hasNull = strings.some((s) => s === null);
  const { bytes: stringBytes, lengths } = encodeUtf8Strings(strings.filter((s) => s !== null));
  const streams = [];
  if (hasNull) streams.push(encodePresentStream(strings.map((s) => s !== null)));
  streams.push(createStream("LENGTH", encodeVarintInt32(lengths), {
    logical: { lengthType: "VAR_BINARY" },
    technique: "VARINT",
    count: lengths.length
  }));
  streams.push(createStream("DATA", stringBytes, { logical: { dictionaryType: "NONE" } }));
  return concatenateBuffers$2(...streams);
}
function encodeDictionaryStrings(strings) {
  const codes = /* @__PURE__ */ new Map();
  const uniqueStrings = [];
  const offsets = new Uint32Array(strings.length);
  let count = 0;
  for (const string of strings) {
    if (string === null) continue;
    let code = codes.get(string);
    if (code === void 0) {
      code = uniqueStrings.length;
      codes.set(string, code);
      uniqueStrings.push(string);
    }
    offsets[count++] = code;
  }
  const hasNull = count < strings.length;
  const { bytes: stringBytes, lengths } = encodeUtf8Strings(uniqueStrings);
  const streams = [];
  if (hasNull) streams.push(encodePresentStream(strings.map((s) => s !== null)));
  streams.push(createStream("LENGTH", encodeVarintInt32(lengths), {
    logical: { lengthType: "DICTIONARY" },
    technique: "VARINT",
    count: lengths.length
  }));
  streams.push(createStream("OFFSET", encodeVarintInt32(offsets.subarray(0, count)), {
    logical: { offsetType: "STRING" },
    technique: "VARINT",
    count
  }));
  streams.push(createStream("DATA", stringBytes, { logical: { dictionaryType: "SINGLE" } }));
  return concatenateBuffers$2(...streams);
}
function createStream(physicalType, data, options = {}) {
  const count = options.count ?? 0;
  return buildEncodedStream({
    physicalStreamType: physicalType,
    logicalStreamType: options.logical ?? {},
    logicalLevelTechnique1: "NONE",
    logicalLevelTechnique2: "NONE",
    physicalLevelTechnique: options.technique ?? "NONE",
    numValues: count,
    byteLength: data.length,
    decompressedCount: count
  }, data);
}
function buildEncodedStream(streamMetadata, encodedData) {
  const metadataBuffer = encodeStreamMetadata({
    ...streamMetadata,
    byteLength: encodedData.length
  });
  const result = new Uint8Array(metadataBuffer.length + encodedData.length);
  result.set(metadataBuffer, 0);
  result.set(encodedData, metadataBuffer.length);
  return result;
}
function encodeStreamMetadata(metadata) {
  const buffer = /* @__PURE__ */ new Uint8Array(100);
  let writeOffset = 0;
  const physicalTypeIndex = Object.values(PhysicalStreamType).indexOf(metadata.physicalStreamType);
  const lowerNibble = getLogicalSubtypeValue(metadata);
  buffer[writeOffset++] = physicalTypeIndex << 4 | lowerNibble;
  const llt1Index = Object.values(LogicalLevelTechnique).indexOf(metadata.logicalLevelTechnique1);
  const llt2Index = Object.values(LogicalLevelTechnique).indexOf(metadata.logicalLevelTechnique2);
  const pltIndex = Object.values(PhysicalLevelTechnique).indexOf(metadata.physicalLevelTechnique);
  buffer[writeOffset++] = llt1Index << 5 | llt2Index << 2 | pltIndex;
  const offset = new IntWrapper(writeOffset);
  encodeVarintInt32Value(metadata.numValues, buffer, offset);
  encodeVarintInt32Value(metadata.byteLength, buffer, offset);
  return buffer.slice(0, offset.get());
}
function getLogicalSubtypeValue(metadata) {
  const { physicalStreamType, logicalStreamType } = metadata;
  switch (physicalStreamType) {
    case "DATA":
      return logicalStreamType.dictionaryType !== void 0 ? Object.values(DictionaryType).indexOf(logicalStreamType.dictionaryType) : 0;
    case "OFFSET":
      return logicalStreamType.offsetType !== void 0 ? Object.values(OffsetType).indexOf(logicalStreamType.offsetType) : 0;
    case "LENGTH":
      return logicalStreamType.lengthType !== void 0 ? Object.values(LengthType).indexOf(logicalStreamType.lengthType) : 0;
    default:
      return 0;
  }
}
var INT32_MIN$1 = -(2 ** 31);
var INT32_MAX$1 = 2 ** 31 - 1;
var UINT32_MAX$1 = 2 ** 32 - 1;
var INT64_MAX$1 = 2n ** 63n - 1n;
function encodeMapPropertyColumn(childColumns, options = {}) {
  if (childColumns.length === 0) throw new Error("A map column needs at least one child column");
  const featureCount = childColumns[0].length;
  if (childColumns.some((column) => column.length !== featureCount)) throw new Error("All child columns must hold the same number of features");
  const streams = {
    lengthStream: [],
    dictionaries: collectDictionaries(childColumns, options),
    presenceBits: [],
    flattenedValues: []
  };
  for (const column of childColumns) encodeChildColumn(column, streams);
  return encodeMapStreams(streams, options);
}
function collectDictionaries(childColumns, options) {
  const strings = [];
  const signedIntegers = [];
  const unsignedIntegers = [];
  const decimals = [];
  const seen = /* @__PURE__ */ new Set();
  const collectInteger = (value) => {
    if (options.unsignedIntegers || value > INT64_MAX$1) unsignedIntegers.push(value);
    else signedIntegers.push(value);
  };
  const collect = (value) => {
    rejectNestedNull(value);
    if (typeof value === "boolean") return;
    if (Array.isArray(value)) {
      for (const entry of value) collect(entry);
      return;
    }
    if (typeof value === "object") {
      for (const [key2, entry] of Object.entries(value)) {
        collect(key2);
        collect(entry);
      }
      return;
    }
    const key = dictionaryKey(value);
    if (seen.has(key)) return;
    seen.add(key);
    if (typeof value === "string") strings.push(value);
    else if (typeof value === "bigint") collectInteger(value);
    else if (isIntegral(value)) collectInteger(BigInt(value));
    else decimals.push(value);
  };
  for (const column of childColumns) for (const value of column) {
    if (value === null) continue;
    collect(value);
  }
  const indexByKey = /* @__PURE__ */ new Map();
  let index = 4;
  for (const value of strings) indexByKey.set(dictionaryKey(value), index++);
  for (const value of signedIntegers) indexByKey.set(dictionaryKey(value), index++);
  for (const value of unsignedIntegers) indexByKey.set(dictionaryKey(value), index++);
  for (const value of decimals) indexByKey.set(dictionaryKey(value), index++);
  return {
    strings,
    signedIntegers,
    unsignedIntegers,
    decimals,
    indexByKey
  };
}
function encodeChildColumn(column, streams) {
  for (const value of column) {
    const present = value !== null;
    streams.presenceBits.push(present);
    if (!present) continue;
    const start = streams.flattenedValues.length;
    encodeFeatureValue(value, streams.flattenedValues, streams.dictionaries.indexByKey);
    streams.lengthStream.push(streams.flattenedValues.length - start);
  }
}
function encodeFeatureValue(value, flattenedValues, indexByKey) {
  if (!Array.isArray(value) && typeof value === "object") {
    encodeMapEntries(value, flattenedValues, indexByKey);
    return;
  }
  encodeValue(value, flattenedValues, indexByKey);
}
function encodeMapEntries(value, flattenedValues, indexByKey) {
  for (const [key, entry] of Object.entries(value)) {
    flattenedValues.push(encodeScalarByIndex(key, indexByKey));
    encodeValue(entry, flattenedValues, indexByKey);
  }
}
function encodeValue(value, flattenedValues, indexByKey) {
  rejectNestedNull(value);
  if (typeof value === "boolean") {
    flattenedValues.push(value ? 1 : 0);
    return;
  }
  if (Array.isArray(value)) {
    const startIndex = flattenedValues.length;
    flattenedValues.push(3, 0);
    for (const entry of value) encodeValue(entry, flattenedValues, indexByKey);
    encodeNestedPayloadLength(flattenedValues, startIndex);
    return;
  }
  if (typeof value === "object") {
    const startIndex = flattenedValues.length;
    flattenedValues.push(2, 0);
    encodeMapEntries(value, flattenedValues, indexByKey);
    encodeNestedPayloadLength(flattenedValues, startIndex);
    return;
  }
  flattenedValues.push(encodeScalarByIndex(value, indexByKey));
}
function encodeNestedPayloadLength(flattenedValues, startIndex) {
  flattenedValues[startIndex + 1] = flattenedValues.length - startIndex;
}
function encodeScalarByIndex(value, indexByKey) {
  return indexByKey.get(dictionaryKey(value));
}
function encodeMapStreams(streams, options) {
  const parts = [];
  let mask = 0;
  let numStreams = 0;
  const write = (written) => {
    mask |= written.mask;
    numStreams += written.count;
  };
  parts.push(encodeUint32Column(new Uint32Array(streams.lengthStream)));
  numStreams++;
  write(encodeStringDictionary(streams.dictionaries.strings, parts));
  write(encodeIntegerDictionaries(streams.dictionaries, parts));
  write(encodeFloatingPointDictionaries(streams.dictionaries.decimals, parts, options));
  write(encodePresenceStream(streams.presenceBits, parts));
  if (streams.flattenedValues.length > 0) {
    parts.push(encodeUint32Column(new Uint32Array(streams.flattenedValues)));
    numStreams++;
  }
  return {
    data: concatenateBuffers$2(new Uint8Array([mask]), ...parts),
    numStreams
  };
}
function encodeStringDictionary(strings, parts) {
  if (strings.length === 0) return {
    mask: 0,
    count: 0
  };
  const stringStreamCount = 2;
  parts.push(new Uint8Array([stringStreamCount]));
  parts.push(encodePlainStrings(strings));
  return {
    mask: 1,
    count: stringStreamCount
  };
}
function encodeIntegerDictionaries(dictionaries, parts) {
  const signed = encodeSignedIntegerDictionary(dictionaries.signedIntegers, parts);
  const unsigned = encodeUnsignedIntegerDictionary(dictionaries.unsignedIntegers, parts);
  return {
    mask: signed.mask | unsigned.mask,
    count: signed.count + unsigned.count
  };
}
function encodeSignedIntegerDictionary(integers, parts) {
  if (integers.length === 0) return {
    mask: 0,
    count: 0
  };
  const wide = integers.some((value) => value < BigInt(INT32_MIN$1) || value > BigInt(INT32_MAX$1));
  parts.push(wide ? encodeInt64NoneColumn(BigInt64Array.from(integers)) : encodeInt32NoneColumn(Int32Array.from(integers, Number)));
  return {
    mask: wide ? 8 : 2,
    count: 1
  };
}
function encodeUnsignedIntegerDictionary(integers, parts) {
  if (integers.length === 0) return {
    mask: 0,
    count: 0
  };
  const wide = integers.some((value) => value > BigInt(UINT32_MAX$1));
  parts.push(wide ? encodeUint64Column(BigUint64Array.from(integers)) : encodeUint32Column(Uint32Array.from(integers, Number)));
  return {
    mask: wide ? 16 : 4,
    count: 1
  };
}
function encodeFloatingPointDictionaries(decimals, parts, options) {
  if (decimals.length === 0) return {
    mask: 0,
    count: 0
  };
  if (options.singlePrecisionFloats) {
    parts.push(encodeFloatColumn(Float32Array.from(decimals)));
    return {
      mask: 32,
      count: 1
    };
  }
  parts.push(encodeDoubleColumn(Float64Array.from(decimals)));
  return {
    mask: 64,
    count: 1
  };
}
function encodePresenceStream(presenceBits, parts) {
  if (!presenceBits.includes(false)) return {
    mask: 0,
    count: 0
  };
  parts.push(encodePresentStream(presenceBits));
  return {
    mask: 128,
    count: 1
  };
}
function rejectNestedNull(value) {
  if (value === null || value === void 0) throw new Error("Nested null values cannot be encoded; null is only valid as a whole feature value");
}
function dictionaryKey(value) {
  if (typeof value === "string") return `s:${value}`;
  if (typeof value === "bigint") return `i:${value}`;
  return isIntegral(value) ? `i:${BigInt(value)}` : `d:${value}`;
}
function isIntegral(value) {
  return Number.isSafeInteger(value);
}
var INT32_MIN = -(2 ** 31);
var INT32_MAX = 2 ** 31 - 1;
var UINT32_MAX = 2 ** 32 - 1;
var INT64_MAX = 2n ** 63n - 1n;
var DEFAULT_EXTENT = 4096;
var TAG = 1;
function encodeTile(layers, options = {}) {
  return concatenateBuffers$2(...layers.map((layer) => encodeLayer(layer, options)));
}
function encodeLayer(layer, options) {
  const extent = layer.extent ?? DEFAULT_EXTENT;
  const propertyNames = collectPropertyNames(layer.features);
  const hasIds = layer.features.some((feature) => feature.id !== void 0);
  const columns = [];
  const metadata = [];
  if (hasIds) {
    const ids = encodeIdColumn(layer.features);
    metadata.push(encodeTypeCode(ids.typeCode));
    columns.push(ids.data);
  }
  metadata.push(encodeTypeCode(ColumnTypeCode.GEOMETRY));
  columns.push(encodeGeometryColumn(layer.features));
  const { stringEncodings } = options;
  for (const name of propertyNames) {
    const values = layer.features.map((feature) => feature.properties?.[name] ?? null);
    const type = options.propertyTypes?.[name] ?? inferPropertyType(name, values);
    if (type === "map") {
      const { data, numStreams } = encodeMapPropertyColumn([values], options.mapOptions);
      metadata.push(encodeTypeCode(ColumnTypeCode.MAP), encodeFieldName(name), encodeChildCount(0));
      columns.push(concatenateBuffers$2(encodeVarintValue(numStreams), data));
      continue;
    }
    const nullable = values.some((value) => value === null);
    metadata.push(encodeTypeCode(scalarTypeCode(scalarTypeOf(type), nullable)), encodeFieldName(name));
    const stringEncoding = typeof stringEncodings === "string" ? stringEncodings : stringEncodings?.[name];
    columns.push(encodePropertyColumn(type, values, nullable, stringEncoding));
  }
  const body = concatenateBuffers$2(encodeVarintValue(TAG), encodeFieldName(layer.name), encodeVarintValue(extent), encodeVarintValue(columns.length), ...metadata, ...columns);
  return concatenateBuffers$2(encodeVarintValue(body.length), body);
}
function collectPropertyNames(features) {
  const names = /* @__PURE__ */ new Set();
  for (const feature of features) for (const name of Object.keys(feature.properties ?? {})) names.add(name);
  return [...names];
}
function inferPropertyType(name, values) {
  const kinds = /* @__PURE__ */ new Set();
  let aboveInt64 = false;
  let allSafeIntegers = true;
  let allInt32 = true;
  for (const value of values) {
    if (value === null) continue;
    if (typeof value === "object") return "map";
    kinds.add(typeof value);
    if (typeof value === "bigint" && value > INT64_MAX) aboveInt64 = true;
    if (typeof value !== "number") continue;
    if (!Number.isSafeInteger(value)) allSafeIntegers = false;
    else if (value < INT32_MIN || value > INT32_MAX) allInt32 = false;
  }
  if (kinds.size === 0) return "string";
  const kind = kinds.size === 1 ? [...kinds][0] : void 0;
  if (kind === "boolean") return "boolean";
  if (kind === "string") return "string";
  if (kind === "bigint") return aboveInt64 ? "uint64" : "int64";
  if (kind === "number" && !allSafeIntegers) return "double";
  if (kind === "number") return allInt32 ? "int32" : "int64";
  throw new Error(`Property "${name}" mixes value types, so no single column type fits it`);
}
function scalarTypeOf(type) {
  switch (type) {
    case "boolean":
      return ScalarType.BOOLEAN;
    case "int32":
      return ScalarType.INT_32;
    case "int64":
      return ScalarType.INT_64;
    case "uint64":
      return ScalarType.UINT_64;
    case "float":
      return ScalarType.FLOAT;
    case "double":
      return ScalarType.DOUBLE;
    case "string":
      return ScalarType.STRING;
  }
}
function encodeIdColumn(features) {
  const ids = features.map((feature) => feature.id);
  if (ids.some((id) => id === void 0)) return {
    typeCode: ColumnTypeCode.ID | ColumnTypeCode.ID_LONG | ColumnTypeCode.ID_NULLABLE,
    data: encodeUint64NullableColumn(ids.map((id) => id === void 0 ? null : BigInt(id)))
  };
  if (ids.some((id) => id !== void 0 && id > UINT32_MAX)) return {
    typeCode: ColumnTypeCode.ID | ColumnTypeCode.ID_LONG,
    data: encodeUint64Column(BigUint64Array.from(ids, (id) => BigInt(id ?? 0)))
  };
  return {
    typeCode: ColumnTypeCode.ID,
    data: encodeUint32Column(Uint32Array.from(ids, (id) => Number(id ?? 0)))
  };
}
function encodePropertyColumn(type, values, nullable, stringEncoding = "plain") {
  if (type === "string") {
    const strings = values.map((value) => value === null ? null : String(value));
    if (stringEncoding === "dictionary") return concatenateBuffers$2(encodeVarintValue(nullable ? 4 : 3), encodeDictionaryStrings(strings));
    return concatenateBuffers$2(encodeVarintValue(nullable ? 3 : 2), encodePlainStrings(strings));
  }
  if (type === "boolean") {
    const booleans = values.map((value) => value === null ? null : Boolean(value));
    return nullable ? encodeBooleanNullableColumn(booleans) : encodeBooleanColumn(booleans);
  }
  if (type === "int64" || type === "uint64") {
    const bigints = values.map((value) => value === null ? null : BigInt(value));
    if (type === "uint64") return nullable ? encodeUint64NullableColumn(bigints) : encodeUint64Column(BigUint64Array.from(bigints));
    return nullable ? encodeInt64NullableColumn(bigints) : encodeInt64NoneColumn(BigInt64Array.from(bigints));
  }
  const numbers = values.map((value) => value === null ? null : Number(value));
  if (type === "int32") return nullable ? encodeInt32NullableColumn(numbers) : encodeInt32NoneColumn(Int32Array.from(numbers));
  if (type === "float") return nullable ? encodeFloatNullableColumn(numbers) : encodeFloatColumn(Float32Array.from(numbers));
  return nullable ? encodeDoubleNullableColumn(numbers) : encodeDoubleColumn(Float64Array.from(numbers));
}
function encodeGeometryColumn(features) {
  const types = features.map((feature) => geometryTypeOf(feature.geometry));
  const hasMulti = types.some((type) => type > 2);
  const hasPolygon = types.some((type) => type === 2 || type === 5);
  const hasLine = types.some((type) => type === 1 || type === 4);
  const geometryLengths = [];
  const partLengths = [];
  const ringLengths = [];
  const vertices = [];
  for (let index = 0; index < features.length; index++) {
    const feature = features[index];
    const type = types[index];
    const polygons = toPolygons(feature.geometry);
    const polygonal = type === 2 || type === 5;
    const linear = type === 1 || type === 4;
    if (hasMulti && type > 2) geometryLengths.push(polygons.length);
    for (const rings of polygons) {
      if (hasMulti && hasPolygon) {
        if (polygonal) partLengths.push(rings.length);
        if (polygonal || linear) for (const ring of rings) ringLengths.push(ring.length);
      } else if (hasMulti) {
        if (linear) partLengths.push(rings[0].length);
      } else if (hasPolygon) {
        if (polygonal) partLengths.push(rings.length);
        if (polygonal || linear) for (const ring of rings) ringLengths.push(ring.length);
      } else if (hasLine && linear) partLengths.push(rings[0].length);
      for (const ring of rings) for (let i = 0; i < ring.length; i++) vertices.push(ring[i][0], ring[i][1]);
    }
  }
  const streams = [createStream$1("LENGTH", encodeVarints(types), {
    technique: "VARINT",
    count: types.length
  })];
  if (hasMulti) streams.push(lengthStream("GEOMETRIES", geometryLengths));
  if (hasMulti || hasPolygon || hasLine) streams.push(lengthStream("PARTS", partLengths));
  if (hasPolygon) streams.push(lengthStream("RINGS", ringLengths));
  streams.push(createStream$1("DATA", encodeZigZagVarintInt32(vertices), {
    logical: { dictionaryType: "VERTEX" },
    technique: "VARINT",
    count: vertices.length
  }));
  return concatenateBuffers$2(encodeVarintValue(streams.length), ...streams);
}
function lengthStream(lengthType, values) {
  return createStream$1("LENGTH", encodeVarints(values), {
    logical: { lengthType },
    technique: "VARINT",
    count: values.length
  });
}
function geometryTypeOf(geometry) {
  switch (geometry.type) {
    case "Point":
      return 0;
    case "LineString":
      return 1;
    case "Polygon":
      return 2;
    case "MultiPoint":
      return 3;
    case "MultiLineString":
      return 4;
    case "MultiPolygon":
      return 5;
  }
}
function toPolygons(geometry) {
  switch (geometry.type) {
    case "Point":
      return [[[geometry.coordinates]]];
    case "MultiPoint":
      return geometry.coordinates.map((position) => [[position]]);
    case "LineString":
      return [[geometry.coordinates]];
    case "MultiLineString":
      return geometry.coordinates.map((line) => [line]);
    case "Polygon":
      return [geometry.coordinates.map(openRing)];
    case "MultiPolygon":
      return geometry.coordinates.map((polygon) => polygon.map(openRing));
  }
}
function openRing(ring) {
  if (ring.length < 2) return ring;
  const [firstX, firstY] = ring[0];
  const [lastX, lastY] = ring[ring.length - 1];
  return firstX === lastX && firstY === lastY ? ring.slice(0, -1) : ring;
}
function encodeVarints(values) {
  return encodeVarintInt32(values instanceof Uint32Array ? values : Uint32Array.from(values));
}
function encodeVarintValue(value) {
  const buffer = /* @__PURE__ */ new Uint8Array(5);
  const offset = new IntWrapper(0);
  encodeVarintInt32Value(value, buffer, offset);
  return buffer.slice(0, offset.get());
}
