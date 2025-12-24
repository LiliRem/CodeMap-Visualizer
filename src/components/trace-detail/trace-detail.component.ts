
import {
  Component,
  ChangeDetectionStrategy,
  input,
  AfterViewInit,
  ElementRef,
  viewChild,
  viewChildren,
  effect,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Trace } from '../../models/codemap.model';
import { ScreenshotAnalyzerComponent } from '../screenshot-analyzer/screenshot-analyzer.component';

declare var marked: any;
declare var hljs: any;

@Component({
  selector: 'app-trace-detail',
  standalone: true,
  imports: [CommonModule, ScreenshotAnalyzerComponent],
  templateUrl: './trace-detail.component.html',
  styleUrls: ['./trace-detail.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TraceDetailComponent implements AfterViewInit {
  trace = input.required<Trace>();
  traceGuideContainer = viewChild<ElementRef>('traceGuideContainer');
  codeBlocks = viewChildren<ElementRef<HTMLElement>>('codeBlock');

  showScreenshotAnalyzer = signal(false);

  constructor() {
    // Effect for rendering Markdown Guide with highlighting
    effect(() => {
      const trace = this.trace();
      const guideContainer = this.traceGuideContainer();
      if (trace && guideContainer) {
        this.renderMarkdown(trace.traceGuide, guideContainer.nativeElement);
      }
    });

    // Effect for highlighting Code Location blocks
    effect(() => {
        const blocks = this.codeBlocks();
        // Use setTimeout to ensure the DOM has been updated with the innerHTML content
        // before applying highlight.js
        setTimeout(() => {
            if (typeof hljs === 'undefined') {
                console.warn('Highlight.js (hljs) is not loaded yet.');
                return;
            }
            blocks.forEach(block => {
                if (block.nativeElement) {
                    hljs.highlightElement(block.nativeElement);
                }
            });
        }, 100);
    });
  }

  ngAfterViewInit() {
    // Initial markdown render
    const trace = this.trace();
    const guideContainer = this.traceGuideContainer();
    if (trace && guideContainer) {
      this.renderMarkdown(trace.traceGuide, guideContainer.nativeElement);
    }
  }

  openScreenshotAnalyzer() {
    this.showScreenshotAnalyzer.set(true);
  }

  private renderMarkdown(markdown: string, element: HTMLElement): void {
    if (typeof marked === 'undefined') {
        element.innerHTML = 'Error: marked library not loaded.';
        return;
    }

    try {
      element.innerHTML = marked.parse(markdown);
      
      if (typeof hljs !== 'undefined') {
          // Find all code blocks in the rendered markdown and highlight them
          element.querySelectorAll('pre code').forEach((block) => {
            hljs.highlightElement(block as HTMLElement);
          });
      }
    } catch (e) {
      element.innerHTML = 'Error rendering markdown guide.';
      console.error(e);
    }
  }
}
