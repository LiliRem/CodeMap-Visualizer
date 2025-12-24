
import { Component, ChangeDetectionStrategy, input, output, viewChild, ElementRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Trace, Location } from '../../models/codemap.model';

declare var d3: any;

@Component({
  selector: 'app-screenshot-analyzer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './screenshot-analyzer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenshotAnalyzerComponent {
  trace = input.required<Trace>();
  close = output<void>();
  
  svgContainer = viewChild<ElementRef>('svgContainer');

  constructor() {
    effect(() => {
      const traceData = this.trace();
      const container = this.svgContainer();
      if (traceData && container) {
        // Short delay to ensure view is ready
        setTimeout(() => {
             this.renderD3(traceData, container.nativeElement);
        }, 50);
      }
    });
  }

  downloadImage() {
    const svgElement = this.svgContainer()?.nativeElement.querySelector('svg');
    if (!svgElement) return;

    // Serialize SVG
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    
    // Create canvas
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    // Set dimensions based on SVG
    const width = parseInt(svgElement.getAttribute('width'));
    const height = parseInt(svgElement.getAttribute('height'));
    // Multiply by 2 for retina/high-res export
    const scale = 2;
    canvas.width = width * scale;
    canvas.height = height * scale;

    if (ctx) {
        ctx.scale(scale, scale);
    }

    img.onload = () => {
      if(ctx) {
        // Fill background with slate-950
        ctx.fillStyle = '#020617'; 
        ctx.fillRect(0, 0, width, height);
        
        ctx.drawImage(img, 0, 0);
        
        // Trigger download
        const a = document.createElement('a');
        a.download = `trace-analysis-${this.trace().id}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
      }
    };
    
    // Load SVG into image
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
  }

  private renderD3(trace: Trace, container: HTMLElement) {
    if (typeof d3 === 'undefined') {
        container.innerHTML = '<div class="text-rose-400">D3.js library not loaded.</div>';
        return;
    }

    // Clear previous
    d3.select(container).selectAll('*').remove();

    const data = trace.locations;
    const nodeWidth = 300;
    const nodeHeight = 160;
    const gapX = 80;
    const gapY = 100;
    const columns = 4; // Adjust based on preference
    const padding = 60;

    // Calculate Grid Positions
    const nodes = data.map((d, i) => {
        const row = Math.floor(i / columns);
        const colIndex = i % columns;
        // Serpentine Logic: Even rows L->R, Odd rows R->L
        const isLtoR = row % 2 === 0;
        const col = isLtoR ? colIndex : (columns - 1 - colIndex);
        
        return {
            ...d,
            index: i,
            row,
            col,
            x: padding + col * (nodeWidth + gapX),
            y: padding + row * (nodeHeight + gapY)
        };
    });

    const numRows = Math.ceil(data.length / columns);
    const svgWidth = padding * 2 + columns * nodeWidth + (columns - 1) * gapX;
    const svgHeight = padding * 2 + numRows * nodeHeight + (numRows - 1) * gapY;

    const svg = d3.select(container)
        .append('svg')
        .attr('width', svgWidth)
        .attr('height', svgHeight)
        .attr('viewBox', `0 0 ${svgWidth} ${svgHeight}`)
        .style('background-color', '#020617') // slate-950
        .style('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');

    // --- Definitions (Gradients, Filters, Patterns) ---
    const defs = svg.append('defs');

    // 1. Grid Pattern for Background
    const pattern = defs.append('pattern')
        .attr('id', 'grid-pattern')
        .attr('width', 40)
        .attr('height', 40)
        .attr('patternUnits', 'userSpaceOnUse');
    pattern.append('path')
        .attr('d', 'M 40 0 L 0 0 0 40')
        .attr('fill', 'none')
        .attr('stroke', '#1e293b') // slate-800
        .attr('stroke-width', 0.5);

    // 2. Drop Shadow for Nodes
    const filter = defs.append('filter')
        .attr('id', 'drop-shadow')
        .attr('height', '130%');
    filter.append('feGaussianBlur')
        .attr('in', 'SourceAlpha')
        .attr('stdDeviation', 4)
        .attr('result', 'blur');
    filter.append('feOffset')
        .attr('in', 'blur')
        .attr('dx', 0)
        .attr('dy', 4)
        .attr('result', 'offsetBlur');
    filter.append('feFlood')
        .attr('flood-color', '#000')
        .attr('flood-opacity', 0.5)
        .attr('result', 'colorBlur');
    filter.append('feComposite')
        .attr('in', 'colorBlur')
        .attr('in2', 'offsetBlur')
        .attr('operator', 'in');
    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // 3. Card Gradient (Subtle vertical gradient)
    const cardGradient = defs.append('linearGradient')
        .attr('id', 'cardGradient')
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%');
    cardGradient.append('stop').attr('offset', '0%').attr('stop-color', '#334155'); // slate-700
    cardGradient.append('stop').attr('offset', '100%').attr('stop-color', '#1e293b'); // slate-800

    // 4. Arrow Marker
    svg.append('marker')
        .attr('id', 'arrowhead')
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 8)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', '#22d3ee'); // cyan-400

    // --- Background Grid ---
    svg.append('rect')
        .attr('width', svgWidth)
        .attr('height', svgHeight)
        .attr('fill', 'url(#grid-pattern)');

    // --- Draw Paths ---
    nodes.forEach((node, i) => {
        if (i === nodes.length - 1) return;

        const nextNode = nodes[i + 1];
        let pathD = '';

        if (node.row === nextNode.row) {
            if (node.col < nextNode.col) { // L -> R
                pathD = `M${node.x + nodeWidth},${node.y + nodeHeight/2} L${nextNode.x - 5},${nextNode.y + nodeHeight/2}`;
            } else { // R -> L
                pathD = `M${node.x},${node.y + nodeHeight/2} L${nextNode.x + nodeWidth + 5},${nextNode.y + nodeHeight/2}`;
            }
        } else {
            // Row Change (Snake turn)
            const startX = node.x + nodeWidth / 2;
            const startY = node.y + nodeHeight;
            const endX = nextNode.x + nodeWidth / 2;
            const endY = nextNode.y - 5;
            pathD = `M${startX},${startY} C${startX},${startY + gapY/1.5} ${endX},${endY - gapY/1.5} ${endX},${endY}`;
        }

        // Draw glow effect for path
        svg.append('path')
            .attr('d', pathD)
            .attr('stroke', '#22d3ee') // cyan-400
            .attr('stroke-width', 4)
            .attr('stroke-opacity', 0.2)
            .attr('fill', 'none');

        // Draw main path
        svg.append('path')
            .attr('d', pathD)
            .attr('stroke', '#22d3ee')
            .attr('stroke-width', 2)
            .attr('fill', 'none')
            .attr('marker-end', 'url(#arrowhead)');
    });

    // --- Draw Nodes ---
    const nodeGroups = svg.selectAll('.node')
        .data(nodes)
        .enter()
        .append('g')
        .attr('transform', d => `translate(${d.x},${d.y})`)
        .attr('filter', 'url(#drop-shadow)'); // Apply Shadow

    // Node Background (Card)
    nodeGroups.append('rect')
        .attr('width', nodeWidth)
        .attr('height', nodeHeight)
        .attr('rx', 12)
        .attr('ry', 12)
        .attr('fill', 'url(#cardGradient)')
        .attr('stroke', '#475569') // slate-600
        .attr('stroke-width', 1);

    // Header Stripe (Top part of card)
    nodeGroups.append('path')
        .attr('d', `M0,12 Q0,0 12,0 L${nodeWidth-12},0 Q${nodeWidth},0 ${nodeWidth},12 L${nodeWidth},40 L0,40 Z`)
        .attr('fill', '#0f172a')
        .attr('fill-opacity', 0.3);

    // Number Badge
    const badgeGroup = nodeGroups.append('g').attr('transform', 'translate(24, 20)');
    badgeGroup.append('circle')
        .attr('r', 14)
        .attr('fill', 'rgba(34, 211, 238, 0.1)') // cyan-400 with opacity
        .attr('stroke', '#22d3ee')
        .attr('stroke-width', 1.5);
    badgeGroup.append('text')
        .attr('dy', 5)
        .attr('text-anchor', 'middle')
        .attr('fill', '#22d3ee')
        .style('font-weight', 'bold')
        .style('font-size', '14px')
        .text(d => d.index + 1);

    // Title
    nodeGroups.append('text')
        .attr('x', 50)
        .attr('y', 25)
        .attr('fill', '#f8fafc') // slate-50
        .style('font-weight', 'bold')
        .style('font-size', '15px')
        .text(d => {
            return d.title.length > 28 ? d.title.substring(0, 26) + '...' : d.title;
        });

    // Filename/Path
    nodeGroups.append('text')
        .attr('x', 20)
        .attr('y', 60)
        .attr('fill', '#94a3b8') // slate-400
        .style('font-family', 'monospace')
        .style('font-size', '11px')
        .text(d => {
            const fileName = d.path.split('/').pop() || d.path;
            const fullStr = fileName + ':' + d.lineNumber;
            return fullStr.length > 40 ? fullStr.substring(0, 38) + '...' : fullStr;
        });
        
    // Separator Line
    nodeGroups.append('line')
        .attr('x1', 20)
        .attr('y1', 75)
        .attr('x2', nodeWidth - 20)
        .attr('y2', 75)
        .attr('stroke', '#334155')
        .attr('stroke-dasharray', '4,4');

    // Description (Word Wrap)
    nodeGroups.each(function(d: any) {
        const el = d3.select(this);
        const words = d.description.split(/\s+/);
        let line = [];
        let y = 95;
        const x = 20;
        const lineHeight = 18;
        const maxWidth = nodeWidth - 40;
        
        // Initial tspan
        let tspan = el.append('text')
            .attr('x', x)
            .attr('y', y)
            .attr('fill', '#cbd5e1') // slate-300
            .style('font-size', '13px')
            .text('');
            
        for(let i=0; i<words.length; i++) {
            line.push(words[i]);
            tspan.text(line.join(' '));
            if (tspan.node().getComputedTextLength() > maxWidth) {
                line.pop();
                tspan.text(line.join(' '));
                line = [words[i]];
                y += lineHeight;
                if (y > nodeHeight - 15) {
                    // Add ellipsis if truncated
                    const currentText = tspan.text();
                    tspan.text(currentText.substring(0, currentText.length - 3) + '...');
                    break;
                }
                tspan = el.append('text')
                    .attr('x', x)
                    .attr('y', y)
                    .attr('fill', '#cbd5e1')
                    .style('font-size', '13px')
                    .text(words[i]);
            }
        }
    });

  }
}
