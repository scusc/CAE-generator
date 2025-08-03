export interface LineRange {
    start: number;
    end: number;
}

export interface AnalyzedFunction {
  name: string;
  filePath: string;
  calls: ResolvedCall[];
}

export interface ChangedFileLines {
    filePath: string;
    ranges: { start: number; end: number }[];
}

export interface ImpactGraphNode {
  name: string;
  filePath: string;
  calls: ResolvedCall[];
}

export interface ResolvedCall {
  target: string;
  filePath: string;
  type: 'local' | 'internal' | 'external';
}

export interface CallGraph {
    forward: Map<string, Set<string>>;
    backward: Map<string, Set<string>>;
}