// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type * as arrow from 'apache-arrow';

/** Nodes and links on the way downstream from one node. */
export type FlowPath = {
  /** Node IDs in flow order. The first is the start node, the last has no outgoing link. */
  nodeIds: string[];
  /** Link IDs in flow order. `edgeIds[i]` connects `nodeIds[i]` to `nodeIds[i + 1]`. */
  edgeIds: string[];
};

/** A link that leaves a node. */
type OutgoingEdge = {
  /** Link ID. */
  id: string;
  /** Downstream node ID. */
  targetId: string;
  /** Diameter or height of the cross-section (`geom1`). */
  size: number;
};

/** Outgoing links by source node, cached per `edges` table. */
const OUTGOING_EDGE_CACHE = new WeakMap<arrow.Table, Map<string, OutgoingEdge[]>>();

/** Returns the outgoing links of each node, in table order. */
function getOutgoingEdges(edges: arrow.Table): Map<string, OutgoingEdge[]> {
  const cached = OUTGOING_EDGE_CACHE.get(edges);
  if (cached) {
    return cached;
  }
  const ids = edges.getChild('id')?.toArray() as string[];
  const sourceIds = edges.getChild('sourceId')?.toArray() as string[];
  const targetIds = edges.getChild('targetId')?.toArray() as string[];
  const sizes = edges.getChild('geom1')?.toArray() as ArrayLike<number> | undefined;
  const outgoingEdges = new Map<string, OutgoingEdge[]>();
  ids.forEach((id, row) => {
    const list = outgoingEdges.get(sourceIds[row]) ?? [];
    list.push({id, targetId: targetIds[row], size: Number(sizes?.[row]) || 0});
    outgoingEdges.set(sourceIds[row], list);
  });
  OUTGOING_EDGE_CACHE.set(edges, outgoingEdges);
  return outgoingEdges;
}

/**
 * Follows the links downstream (`sourceId` to `targetId`) from a node to a node with no
 * outgoing link, for example an outfall.
 * Where a node has more than one outgoing link (a split outlet), the path takes the link with
 * the largest cross-section, and the first of these in table order.
 * The path stops before it visits a node again, so a loop cannot make it endless.
 * @param model An object with the `edges` table of a SWMM model.
 * @param startId ID of the first node.
 */
export function getFlowPath(model: {edges: arrow.Table}, startId: string): FlowPath {
  const outgoingEdges = getOutgoingEdges(model.edges);
  const nodeIds = [startId];
  const edgeIds: string[] = [];
  const visitedNodeIds = new Set(nodeIds);
  let nodeId = startId;
  for (;;) {
    const candidates = outgoingEdges.get(nodeId);
    if (!candidates?.length) {
      break;
    }
    const edge = candidates.reduce((largest, candidate) =>
      candidate.size > largest.size ? candidate : largest
    );
    if (visitedNodeIds.has(edge.targetId)) {
      break;
    }
    edgeIds.push(edge.id);
    nodeIds.push(edge.targetId);
    visitedNodeIds.add(edge.targetId);
    nodeId = edge.targetId;
  }
  return {nodeIds, edgeIds};
}
