import { ChangedFileLines } from "../models/helper.model";


export function parseUnifiedDiff(diffText: string): ChangedFileLines[] {
  const lines = diffText.split('\n');
  const result: ChangedFileLines[] = [];

  let currentFile: string | null = null;
  let currentRanges: { start: number; end: number }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('diff --git')) {
      if (currentFile && currentRanges.length) {
        result.push({ filePath: currentFile, ranges: currentRanges });
      }
      currentFile = null;
      currentRanges = [];
    }

    if (line.startsWith('+++ b/')) {
      currentFile = line.replace('+++ b/', '').trim();
    }

    const hunkMatch = /^@@ -\d+(,\d+)? \+(\d+)(,(\d+))? @@/.exec(line);
    if (hunkMatch && currentFile) {
      const start = parseInt(hunkMatch[2], 10);
      const count = hunkMatch[4] ? parseInt(hunkMatch[4], 10) : 1;
      currentRanges.push({ start, end: start + count - 1 });
    }
  }

  if (currentFile && currentRanges.length) {
    result.push({ filePath: currentFile, ranges: currentRanges });
  }

  return result;
}