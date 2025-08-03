import { parseUnifiedDiff } from "../utils/diffParser";
import fs from "fs";
import path from "path";
import { analyzeFunctionsWithResolution } from "../parsers/typescript.parser";
import { ImpactGraphNode } from "../models/helper.model";
import { Project } from "ts-morph";
import { buildCallGraph, traceTransitiveDependents } from "../graph/callGraphBuilder";

function fnKey(name: string, filePath: string): string {
  return `${filePath}::${name}`;
}

export function analyzeDiffAndGenerateImpactGraph(
  diffText: string,
  repoRoot: string
): ImpactGraphNode[] {
  const changes = parseUnifiedDiff(diffText);
  const graph: ImpactGraphNode[] = [];
  const project = new Project({
    tsConfigFilePath: path.join(repoRoot, "tsconfig.json"),
  });

  for (const change of changes) {
    const fullPath = path.resolve(repoRoot, change.filePath);
    const file = project.getSourceFile(fullPath);
    if (!file) continue;

    const ranges = change.ranges.map(
      (r) => [r.start, r.end] as [number, number]
    );

    const functions = analyzeFunctionsWithResolution(file, ranges, project);
    for (const fn of functions) {
      graph.push({ name: fn.name, filePath: fn.filePath, calls: fn.calls });
    }
  }

  const callGraph = buildCallGraph(graph);
  const changedFnKeys = graph.map((n) => fnKey(n.name, n.filePath));
  const impactedFnKeys = traceTransitiveDependents(callGraph.backward, changedFnKeys);

  const impactedNodes = graph.filter((fn) => impactedFnKeys.has(fnKey(fn.name, fn.filePath)));

  return impactedNodes;
}

if (require.main === module) {
  const diffFile = process.argv[2] || "./sample.diff";
  const diff = fs.readFileSync(diffFile, "utf-8");
  const graph = analyzeDiffAndGenerateImpactGraph(diff, process.cwd());
  console.log(JSON.stringify(graph, null, 2));
}
