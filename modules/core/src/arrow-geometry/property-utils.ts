// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/**
 * Sets an own enumerable property. A plain assignment to `"__proto__"` changes the
 * prototype and drops the value, but `JSON.parse` can give a property with that name.
 */
export function setOwnProperty(
  target: Record<string, unknown>,
  name: string,
  value: unknown
): void {
  if (name === '__proto__') {
    Object.defineProperty(target, name, {
      value,
      enumerable: true,
      writable: true,
      configurable: true
    });
  } else {
    target[name] = value;
  }
}
