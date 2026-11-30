// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import React from "react";
import { createRoot } from "react-dom/client";

/** Placeholder app. A later task replaces it with the deck.gl view. */
function App() {
  return <h1>Sun today</h1>;
}

/** Renders the example into a container. */
export function renderToDOM(container: HTMLElement = document.body): void {
  createRoot(container).render(<App />);
}
