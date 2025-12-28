
import { Component, ChangeDetectionStrategy, signal, inject, OnInit, viewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CodeMap } from './models/codemap.model';
import { CodemapHistoryService } from './services/codemap-history.service';
import { CodemapViewerComponent } from './components/codemap-viewer/codemap-viewer.component';
import { GENERATION_PROMPT } from './constants/prompts';

const selfCodeMap: CodeMap = {
  "schemaVersion": 2,
  "id": "codemap-visualizer-20240729",
  "stableId": "codemap-visualizer-v1",
  "metadata": {
    "cascadeId": "self-gen-1",
    "generationSource": "model_generation",
    "generationTimestamp": "2024-07-30T10:00:00Z",
    "mode": "SMART",
    "originalPrompt": "为下面的提示词开发程序：写一个html 使用现代tailwindcss + jq + monaco+ mermaid 做一个可以渲染这个json的 程序 支持粘贴导入，历史，下载，分享"
  },
  "title": "CodeMap Visualizer Application",
  "description": "一个交互式工具，用于渲染、分析和共享结构化的CodeMap JSON数据。它使用Angular、Tailwind CSS和Mermaid.js构建。",
  "mermaidDiagram": "graph TD\n    subgraph User Actions\n        A[Paste JSON] --> B\n        C[Select History] --> B\n        D[Download/Share] --> B\n    end\n    subgraph App Core\n        B[AppComponent] -- Data --> E[CodemapViewerComponent]\n        B -- Interacts --> F[CodemapHistoryService]\n    end\n    subgraph Rendering\n        E -- Renders --> G[Mermaid Diagram]\n        E -- Renders --> H[Trace Details]\n        E -- Renders --> I[Code Snippets]\n    end\n    subgraph Storage\n        F -- Read/Write --> J[LocalStorage]\n    end",
  "traces": [
    {
      "id": "1",
      "title": "JSON导入与渲染流程",
      "description": "用户粘贴JSON数据并触发渲染，展示核心可视化流程。",
      "locations": [
        { "id": "1a", "path": "src/app.component.html", "lineNumber": 60, "lineContent": "<textarea [(ngModel)]=\"jsonInput\" ...></textarea>", "title": "用户输入", "description": "用户在文本区域粘贴CodeMap JSON字符串。" },
        { "id": "1b", "path": "src/app.component.ts", "lineNumber": 110, "lineContent": "processJsonInput()", "title": "处理输入", "description": "AppComponent解析JSON字符串，验证其结构，并更新codemap信号。" },
        { "id": "1c", "path": "src/app.component.html", "lineNumber": 98, "lineContent": "<app-codemap-viewer [codemap]=\"codemap()\" />", "title": "传递数据", "description": "将解析后的CodeMap对象作为输入传递给CodemapViewerComponent。" },
        { "id": "1d", "path": "src/components/codemap-viewer/codemap-viewer.component.ts", "lineNumber": 44, "lineContent": "effect(() => { this.renderMermaid(...) })", "title": "渲染图表", "description": "CodemapViewerComponent中的effect钩子检测到codemap输入变化，并调用Mermaid.js来渲染图表。" }
      ],
      "traceTextDiagram": "User -> (Paste JSON) -> [AppComponent] -> (Parse & Set Signal) -> [CodemapViewerComponent] -> (Render) -> DOM",
      "traceGuide": "## Motivation\n此流程是应用的核心功能，它将原始的JSON文本转化为交互式的可视化界面。\n\n## Details\n1.  **数据输入**: 用户通过界面上的`<textarea>`输入JSON。\n2.  **状态更新**: `AppComponent`监听渲染按钮的点击事件，调用`processJsonInput`方法。\n3.  **解析与验证**: 该方法尝试`JSON.parse`输入内容。如果成功，它会更新`codemap`信号，这将自动触发UI的重新渲染。\n4.  **组件通信**: `codemap`信号的值通过模板中的输入绑定 `[codemap]=\"codemap()\"` 传递给子组件`CodemapViewerComponent`。\n5.  **最终渲染**: `CodemapViewerComponent`接收到新的`codemap`数据后，其内部的`effect`会执行，调用`mermaid.render`和`marked.parse`来更新视图。"
    },
    {
      "id": "2",
      "title": "历史记录管理",
      "description": "展示CodeMap如何被保存到历史记录并在后续被加载。",
      "locations": [
        { "id": "2a", "path": "src/app.component.ts", "lineNumber": 115, "lineContent": "this.historyService.addToHistory(newMap);", "title": "保存到历史", "description": "在成功处理新的JSON后，AppComponent调用HistoryService将其保存。" },
        { "id": "2b", "path": "src/services/codemap-history.service.ts", "lineNumber": 23, "lineContent": "localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));", "title": "持久化存储", "description": "CodemapHistoryService将历史记录数组序列化并存储在浏览器的localStorage中。" },
        { "id": "2c", "path": "src/app.component.html", "lineNumber": 45, "lineContent": "(click)=\"loadFromHistory(item)\"", "title": "从历史加载", "description": "用户在历史记录下拉菜单中点击一个条目。" },
        { "id": "2d", "path": "src/app.component.ts", "lineNumber": 130, "lineContent": "loadFromHistory(map: CodeMap)", "title": "恢复状态", "description": "AppComponent接收到选中的CodeMap对象，并用它来更新当前的`codemap`信号，从而在视图中显示它。" }
      ],
      "traceTextDiagram": "[AppComponent] -- (Save) --> [HistoryService] -- (Write) --> LocalStorage\nLocalStorage -- (Read) --> [HistoryService] -- (Load) --> [AppComponent]",
      "traceGuide": "## Motivation\n为了提升用户体验，应用需要记住用户之前查看过的CodeMap，避免重复粘贴。\n\n## Details\n1.  **触发保存**: 每当一个新的CodeMap被成功加载时，`AppComponent`就会调用`CodemapHistoryService`的`addToHistory`方法。\n2.  **服务逻辑**: 该服务负责管理一个CodeMap数组。它会添加新的项，去重，并限制历史记录的总数（`MAX_HISTORY_ITEMS`）。\n3.  **浏览器存储**: 每次历史记录更新时，服务都会将其JSON序列化后写入`localStorage`，以实现持久化。\n4.  **加载逻辑**: 应用启动时，`HistoryService`会从`localStorage`读取数据来初始化历史记录。用户可以通过UI从历史记录中选择一项，`AppComponent`会将其设为当前的`codemap`，从而重新渲染视图。"
    }
  ]
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, CodemapViewerComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements OnInit {
  historyService = inject(CodemapHistoryService);

  codemap = signal<CodeMap | null>(null);
  jsonInput = signal<string>('');
  inputError = signal<string | null>(null);
  
  showImportModal = signal(false);
  showHistory = signal(false);

  history = this.historyService.history;

  fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  folderInput = viewChild<ElementRef<HTMLInputElement>>('folderInput');

  protected readonly JSON = JSON;

  ngOnInit() {
    this.codemap.set(selfCodeMap);
    this.historyService.addToHistory(selfCodeMap);
  }

  processJsonInput() {
    this.inputError.set(null);
    const input = this.jsonInput();
    if (!input.trim()) {
      this.inputError.set('JSON input cannot be empty.');
      return;
    }
    try {
      const parsed = JSON.parse(input);
      
      const missingFields: string[] = [];
      if (parsed.schemaVersion === undefined || parsed.schemaVersion === null) {
        missingFields.push('schemaVersion');
      }
      if (!parsed.title) {
        missingFields.push('title');
      }
      if (!parsed.traces) {
        missingFields.push('traces');
      }

      if (missingFields.length === 0) {
        this.codemap.set(parsed);
        this.historyService.addToHistory(parsed);
        this.closeImportModal();
      } else {
        this.inputError.set(`Invalid CodeMap structure. Missing required fields: ${missingFields.join(', ')}.`);
      }
    } catch (error) {
      this.inputError.set('Invalid JSON format. Please check for syntax errors.');
      console.error(error);
    }
  }

  loadFromHistory(map: CodeMap) {
    this.codemap.set(map);
    this.showHistory.set(false);
    this.closeImportModal();
  }
  
  openImportModal(clearInput: boolean = false) {
    if (clearInput) {
        this.jsonInput.set('');
        this.inputError.set(null);
    }
    this.showImportModal.set(true);
    this.showHistory.set(false);
  }

  closeImportModal() {
    this.showImportModal.set(false);
  }

  downloadJson() {
    const currentMap = this.codemap();
    if (!currentMap) return;

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentMap, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `${currentMap.title.replace(/\s+/g, '_')}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }

  copyJsonToClipboard() {
    const currentMap = this.codemap();
    if (!currentMap) return;

    navigator.clipboard.writeText(JSON.stringify(currentMap, null, 2)).then(() => {
      alert('CodeMap JSON copied to clipboard!');
    }).catch(err => {
      alert('Failed to copy JSON.');
      console.error('Failed to copy text: ', err);
    });
  }

  copyPromptToClipboard() {
    navigator.clipboard.writeText(GENERATION_PROMPT).then(() => {
        alert('System prompt copied! You can now paste this into your AI assistant to generate compatible CodeMaps.');
    }).catch(err => {
        console.error('Failed to copy prompt:', err);
    });
  }

  triggerFileInput(): void {
    this.fileInput()?.nativeElement.click();
  }

  triggerFolderInput(): void {
    this.folderInput()?.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.readFile(file);
      input.value = ''; // Reset for next selection
    }
  }

  onFolderSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const files = Array.from(input.files);
      const jsonFile = files.find(file => file.name.endsWith('.json'));

      if (jsonFile) {
        this.readFile(jsonFile);
      } else {
        this.inputError.set('No .json file found in the selected folder.');
      }
      input.value = ''; // Reset for next selection
    }
  }

  private readFile(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        this.jsonInput.set(content);
        // Do not automatically process, let user review it in modal
        // this.processJsonInput(); 
      } else {
        this.inputError.set(`Could not read file: ${file.name}`);
      }
    };
    reader.onerror = (e) => {
      this.inputError.set(`Error reading file: ${file.name}`);
      console.error('FileReader error', e);
    };
    reader.readAsText(file);
  }
}
