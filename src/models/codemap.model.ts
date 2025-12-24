
export interface CodeMap {
  schemaVersion: number;
  id: string;
  stableId: string;
  metadata: Metadata;
  title: string;
  description: string;
  mermaidDiagram: string;
  traces: Trace[];
}

export interface Metadata {
  cascadeId: string;
  generationSource: string;
  generationTimestamp: string;
  mode: 'FAST' | 'SMART' | 'ENHANCED';
  originalPrompt: string;
}

export interface Trace {
  id: string;
  title: string;
  description: string;
  locations: Location[];
  traceTextDiagram: string;
  traceGuide: string;
}

export interface Location {
  id: string;
  path: string;
  lineNumber: number;
  lineContent: string;
  title: string;
  description: string;
}
