
import {
  Component,
  ChangeDetectionStrategy,
  input,
  signal,
  ElementRef,
  viewChild,
  effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CodeMap, Trace } from '../../models/codemap.model';
import { TraceDetailComponent } from '../trace-detail/trace-detail.component';

declare var mermaid: any;

@Component({
  selector: 'app-codemap-viewer',
  standalone: true,
  imports: [CommonModule, TraceDetailComponent],
  templateUrl: './codemap-viewer.component.html',
  styleUrls: ['./codemap-viewer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodemapViewerComponent {
  codemap = input.required<CodeMap>();
  selectedTrace = signal<Trace | null>(null);

  mermaidContainer = viewChild<ElementRef>('mermaidContainer');

  constructor() {
    effect(() => {
      const map = this.codemap();
      const container = this.mermaidContainer();
      if (map && container) {
        // Use setTimeout to ensure DOM is ready and break synchronous execution
        setTimeout(() => {
             this.renderMermaid(map.mermaidDiagram, container.nativeElement);
        }, 100);
      }
      
      // When codemap changes, also set the first trace as selected for highlighting
      if (map && map.traces.length > 0) {
        this.selectedTrace.set(map.traces[0]);
      } else {
        this.selectedTrace.set(null);
      }
    });
  }

  selectTrace(trace: Trace): void {
    this.selectedTrace.set(trace);
    const element = document.getElementById(`trace-${trace.id}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private async renderMermaid(graph: string, element: HTMLElement): Promise<void> {
    if (typeof mermaid === 'undefined') {
        element.innerHTML = 'Mermaid library not loaded.';
        return;
    }

    // Initialize/Re-configure Mermaid before rendering to ensure settings are applied.
    // This fixes the "Could not find a suitable point for the given distance" error 
    // by enforcing a linear curve which is more robust for layout.
    try {
        mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          securityLevel: 'loose',
          fontFamily: 'inherit',
          flowchart: {
            curve: 'linear', 
            htmlLabels: true,
            useMaxWidth: false
          }
        });
    } catch (e) {
        console.warn('Mermaid initialization warning:', e);
    }

    try {
      element.innerHTML = '<div class="text-slate-500 animate-pulse">Loading diagram...</div>';
      const id = `mermaid-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      
      // Mermaid render returns an object with svg property in v10
      const { svg } = await mermaid.render(id, graph);
      element.innerHTML = svg;
    } catch (e) {
      element.innerHTML = '<div class="text-rose-400 p-4 border border-rose-900/50 bg-rose-950/20 rounded text-sm font-mono">Error rendering diagram.<br>Please check the Mermaid syntax.</div>';
      console.error('Mermaid Render Error:', e);
    }
  }
}
