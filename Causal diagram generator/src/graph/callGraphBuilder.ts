import { CallGraph, ImpactGraphNode } from "../models/helper.model";

function fnKey(name: string, filePath: string): string {
  return `${filePath}:${name}`;
}

export function buildCallGraph(nodes: ImpactGraphNode[]): CallGraph {
  const forward = new Map<string, Set<string>>();
  const backward = new Map<string, Set<string>>();

  for (const node of nodes) {
    const callerKey = fnKey(node.name, node.filePath);
    if (!forward.has(callerKey)) {
      forward.set(callerKey, new Set());
    }

    for (const call of node.calls) {
      if (call.type === "external") continue;

      const calleeKey = fnKey(call.target, call.filePath);
      forward.get(callerKey)?.add(calleeKey);

      if (!backward.has(calleeKey)) {
        backward.set(calleeKey, new Set());
      }
      backward.get(calleeKey)?.add(callerKey);
    }
  }
  return { forward, backward };
}

export function traceTransitiveDependents(reverseGraph: Map<string, Set<string>>, startFns: string[]): Set<string> {
  const visited = new Set<string>();
  const stack = [...startFns];

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);

    const callers = reverseGraph.get(current);
    if (callers) stack.push(...callers);
  }

  return visited;
}
