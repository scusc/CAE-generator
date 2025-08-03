// Uses typescript compiler API to parse TypeScript files and extract information about functions, classes, and their relationships.
// Extract named function ddeclarations, class declarations, and their methods.
// Filters by diff line ranges
// Extracts called function names

import { SourceFile, Node, Project } from "ts-morph";
import { AnalyzedFunction, ResolvedCall } from "../models/helper.model";

export function analyzeFunctionsWithResolution(
  file: SourceFile,
  changedLineRanges: [number, number][],
  project: Project
): AnalyzedFunction[] {
  const results: AnalyzedFunction[] = [];
  const checker = project.getTypeChecker();

  const isWithinChangedLines = (node: Node) => {
    const line = node.getStartLineNumber();
    return changedLineRanges.some(
      ([start, end]) => line >= start && line <= end
    );
  };

  const visitNode = (node: Node) => {
    if (!isWithinChangedLines(node)) return;

    if (Node.isFunctionDeclaration(node) || Node.isMethodDeclaration(node)) {
      const name = node.getName() || "<anonymous>";
      const calls: ResolvedCall[] = [];

      node.forEachDescendant((desc) => {
        if (Node.isCallExpression(desc)) {
          const symbol = checker.getSymbolAtLocation(desc.getExpression());
          const decl = symbol?.getDeclarations()?.[0];
          const targetSource = decl?.getSourceFile();
          const targetPath = targetSource?.getFilePath();
          const callName = symbol?.getName() || "<unknown>";

          let type: "local" | "internal" | "external" = "external";
          if (targetPath) {
            const thisPath = file.getFilePath();
            if (targetPath === thisPath) type = "local";
            else if (
              targetPath.includes(project.getDirectoryOrThrow(".").getPath())
            )
              type = "internal";
          }

          calls.push({
            target: callName,
            filePath: targetPath || "<unknown>",
            type,
          });
        }
      });

      results.push({ name, filePath: file.getFilePath(), calls });
    }

    node.forEachChild(visitNode);
  };

  visitNode(file);
  return results;
}
