import * as fabric from 'fabric';
import { logger } from '@/utils/logger';

export interface SpeechCommand {
  id: string;
  patterns: RegExp[];
  description: string;
  category: 'text' | 'style' | 'color' | 'layout' | 'shape' | 'action';
  action: (canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext) => void; // Updated signature
  examples: string[];
}

export interface SpeechRecognitionOptions {
  continuous?: boolean;
  interimResults?: boolean;
  language?: string;
  maxAlternatives?: number;
}

export interface VoiceCommandContext {
  selectedObject?: fabric.FabricObject | null;
  lastCreatedObject?: fabric.FabricObject | null;
  colorPalette?: string[];
  fontFamilies?: string[];
}

export class SpeechCommandsEngine {
  private recognition: SpeechRecognition | null = null;
  private isListening: boolean = false;
  private commands: SpeechCommand[] = [];
  private context: VoiceCommandContext = {};
  private canvas: fabric.Canvas | null = null; // Store canvas instance
  private onCommandExecuted?: (command: string, success: boolean) => void;
  private onListeningStateChanged?: (isListening: boolean) => void;
  private onSpeechResult?: (text: string, isFinal: boolean) => void;

  constructor(canvas?: fabric.Canvas) {
    if (canvas) {
      this.canvas = canvas;
    }
    this.initializeSpeechRecognition();
    this.initializeCommands();
  }

  setCanvas(canvas: fabric.Canvas): void {
    this.canvas = canvas;
  }

  /**
   * Initialize Web Speech API
   */
  private initializeSpeechRecognition(): void {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.warn('Speech recognition not supported in this browser');
      return;
    }

    const SpeechRecognition = (window as unknown as { SpeechRecognition: typeof SpeechRecognition; webkitSpeechRecognition: typeof SpeechRecognition; }).SpeechRecognition || (window as unknown as { SpeechRecognition: typeof SpeechRecognition; webkitSpeechRecognition: typeof SpeechRecognition; }).webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();

    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';
    this.recognition.maxAlternatives = 3;

    this.recognition.onstart = () => {
      this.isListening = true;
      this.onListeningStateChanged?.(true);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.onListeningStateChanged?.(false);
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error);
      this.isListening = false;
      this.onListeningStateChanged?.(false);
    };

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        this.onSpeechResult?.(finalTranscript, true);
        this.processCommand(finalTranscript);
      } else if (interimTranscript) {
        this.onSpeechResult?.(interimTranscript, false);
      }
    };
  }

  /**
   * Initialize voice commands
   */
  private initializeCommands(): void {
    this.commands = [
      // Text Commands
      {
        id: 'add-text',
        patterns: [
          /(?:add|create|insert|type)\s+(?:text|heading|title|label)?\s*(?:saying|with|that says)?\s*["'](.+?)["']/i,
          /(?:add|create|insert|type)\s+text\s+(.+)/i,
          /(?:write|type)\s+(.+)/i
        ],
        description: 'Add text to the canvas',
        category: 'text',
        action: this.addText.bind(this),
        examples: ['Add text saying "Hello World"', 'Type Welcome', 'Create text "My Design"']
      },

      // Color Commands
      {
        id: 'change-color',
        patterns: [
          /(?:make|change|set)\s+(?:the\s+)?(?:color|fill)\s+(?:to\s+)?(\w+)/i,
          /(?:color|paint)\s+(?:it|this)\s+(\w+)/i,
          /(?:turn|make)\s+(?:it|this)\s+(\w+)/i
        ],
        description: 'Change object color',
        category: 'color',
        action: this.changeColor.bind(this),
        examples: ['Make it red', 'Change color to blue', 'Paint it green']
      },

      // Font Commands
      {
        id: 'change-font',
        patterns: [
          /(?:change|set|use)\s+font\s+(?:to\s+)?(.+)/i,
          /(?:make|use)\s+(.+)\s+font/i
        ],
        description: 'Change font family',
        category: 'style',
        action: this.changeFont.bind(this),
        examples: ['Change font to Arial', 'Use Helvetica font', 'Make it Comic Sans']
      },

      // Size Commands
      {
        id: 'change-size',
        patterns: [
          /(?:make|set)\s+(?:it|this|text)?\s*(?:size|font size)\s+(?:to\s+)?(\d+)/i,
          /(?:increase|bigger|larger)\s+(?:size|font|text)/i,
          /(?:decrease|smaller|reduce)\s+(?:size|font|text)/i,
          /(?:size\s+)?(\d+)\s*(?:px|pixels|point|pt)?/i
        ],
        description: 'Change font size',
        category: 'style',
        action: this.changeFontSize.bind(this),
        examples: ['Make size 24', 'Set font size to 18', 'Bigger text', 'Size 32']
      },

      // Alignment Commands
      {
        id: 'align',
        patterns: [
          /(?:align|move)\s+(?:to\s+|it\s+)?(left|center|right|top|bottom|middle)/i,
          /(?:center|middle)\s+(?:it|this|object)/i,
          /(left|right|center)\s+align/i
        ],
        description: 'Align objects',
        category: 'layout',
        action: this.alignObject.bind(this),
        examples: ['Align center', 'Move to left', 'Center it', 'Align right']
      },

      // Shape Commands
      {
        id: 'add-shape',
        patterns: [
          /(?:add|create|draw|insert)\s+(?:a\s+)?(rectangle|square|circle|oval|triangle|line)/i,
          /(?:make|draw)\s+(?:a\s+)?(rectangle|square|circle|oval|triangle|line)/i
        ],
        description: 'Add shapes to canvas',
        category: 'shape',
        action: this.addShape.bind(this),
        examples: ['Add rectangle', 'Create circle', 'Draw triangle', 'Make square']
      },

      // Style Commands
      {
        id: 'make-bold',
        patterns: [
          /(?:make|set)\s+(?:it|this|text)?\s*(?:bold|thick|strong)/i,
          /(?:bold|strong)\s+(?:it|this|text)/i
        ],
        description: 'Make text bold',
        category: 'style',
        action: this.makeBold.bind(this),
        examples: ['Make bold', 'Make it bold', 'Bold text']
      },

      {
        id: 'make-italic',
        patterns: [
          /(?:make|set)\s+(?:it|this|text)?\s*(?:italic|slanted)/i,
          /(?:italic|italicize)\s+(?:it|this|text)/i
        ],
        description: 'Make text italic',
        category: 'style',
        action: this.makeItalic.bind(this),
        examples: ['Make italic', 'Italicize text', 'Make it slanted']
      },

      // Action Commands
      {
        id: 'delete',
        patterns: [
          /(?:delete|remove|clear)\s+(?:it|this|object|selected)/i,
          /(?:get rid of|remove)\s+(?:it|this)/i
        ],
        description: 'Delete selected object',
        category: 'action',
        action: this.deleteObject.bind(this),
        examples: ['Delete it', 'Remove this', 'Delete selected', 'Clear object']
      },

      {
        id: 'duplicate',
        patterns: [
          /(?:duplicate|copy|clone)\s+(?:it|this|object)/i,
          /(?:make|create)\s+(?:a\s+)?(?:copy|duplicate)/i
        ],
        description: 'Duplicate selected object',
        category: 'action',
        action: this.duplicateObject.bind(this),
        examples: ['Duplicate it', 'Copy this', 'Clone object', 'Make a copy']
      },

      // Layer Commands
      {
        id: 'bring-front',
        patterns: [
          /(?:bring|move)\s+(?:to\s+)?(?:front|top|forward)/i,
          /(?:front|top)\s+layer/i
        ],
        description: 'Bring object to front',
        category: 'layout',
        action: this.bringToFront.bind(this),
        examples: ['Bring to front', 'Move to top', 'Front layer']
      },

      {
        id: 'send-back',
        patterns: [
          /(?:send|move)\s+(?:to\s+)?(?:back|bottom|backward)/i,
          /(?:back|bottom)\s+layer/i
        ],
        description: 'Send object to back',
        category: 'layout',
        action: this.sendToBack.bind(this),
        examples: ['Send to back', 'Move to bottom', 'Back layer']
      }
    ];
  }

  /**
   * Start listening for voice commands
   */
  startListening(): boolean {
    if (!this.recognition) {
      console.warn('Speech recognition not available');
      return false;
    }

    if (this.isListening) {
      return true;
    }

    try {
      this.recognition.start();
      return true;
    } catch (error) {
      console.error('Failed to start speech recognition:', error);
      return false;
    }
  }

  /**
   * Stop listening for voice commands
   */
  stopListening(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }

  /**
   * Check if speech recognition is supported
   */
  isSupported(): boolean {
    return !!(this.recognition);
  }

  /**
   * Get current listening state
   */
  getListeningState(): boolean {
    return this.isListening;
  }

  /**
   * Set context for voice commands
   */
  setContext(context: Partial<VoiceCommandContext>): void {
    this.context = { ...this.context, ...context };
  }

  /**
   * Set event handlers
   */
  setEventHandlers(handlers: {
    onCommandExecuted?: (command: string, success: boolean) => void;
    onListeningStateChanged?: (isListening: boolean) => void;
    onSpeechResult?: (text: string, isFinal: boolean) => void;
  }): void {
    this.onCommandExecuted = handlers.onCommandExecuted;
    this.onListeningStateChanged = handlers.onListeningStateChanged;
    this.onSpeechResult = handlers.onSpeechResult;
  }

  /**
   * Get available commands for help
   */
  getCommands(): SpeechCommand[] {
    return this.commands;
  }

  /**
   * Process voice command
   */
  private processCommand(text: string): void {
    const normalizedText = text.toLowerCase().trim();
    
    if (!this.canvas) {
      console.warn('Canvas not set for SpeechCommandsEngine. Commands cannot be executed.');
      this.onCommandExecuted?.(text, false);
      return;
    }

    for (const command of this.commands) {
      for (const pattern of command.patterns) {
        const match = normalizedText.match(pattern);
        if (match) {
          try {
            command.action(this.canvas, match, this.context); // Pass this.canvas
            this.onCommandExecuted?.(text, true);
            return;
          } catch (error) {
            console.error(`Command execution failed:`, error);
            this.onCommandExecuted?.(text, false);
            return;
          }
        }
      }
    }

    logger.info(`No matching command found for: "${text}"`);
    this.onCommandExecuted?.(text, false);
  }

  // Command implementations
  private addText(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const text = matches[1] || 'New Text';
    const textObject = new fabric.Text(text, {
      left: 100,
      top: 100,
      fontFamily: 'Inter',
      fontSize: 20,
      fill: '#000000'
    });

    canvas.add(textObject);
    canvas.setActiveObject(textObject);
    context.lastCreatedObject = textObject;
    canvas.renderAll();
  }

  private changeColor(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    const colorName = matches[1].toLowerCase();
    const colorMap: Record<string, string> = {
      red: '#ff0000',
      blue: '#0000ff',
      green: '#00ff00',
      yellow: '#ffff00',
      orange: '#ffa500',
      purple: '#800080',
      pink: '#ffc0cb',
      brown: '#a52a2a',
      black: '#000000',
      white: '#ffffff',
      gray: '#808080',
      grey: '#808080'
    };

    const color = colorMap[colorName] || colorName;
    activeObject.set({ fill: color });
    canvas.renderAll();
  }

  private changeFont(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject || !(activeObject instanceof fabric.Text)) return;

    const fontName = matches[1];
    activeObject.set({ fontFamily: fontName });
    canvas.renderAll();
  }

  private changeFontSize(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject || !(activeObject instanceof fabric.Text)) return;

    const command = matches[0].toLowerCase();
    let newSize = activeObject.fontSize || 16;

    if (command.includes('bigger') || command.includes('larger') || command.includes('increase')) {
      newSize = Math.min(newSize * 1.2, 200);
    } else if (command.includes('smaller') || command.includes('decrease') || command.includes('reduce')) {
      newSize = Math.max(newSize * 0.8, 8);
    } else if (matches[1]) {
      newSize = parseInt(matches[1]);
    }

    activeObject.set({ fontSize: newSize });
    canvas.renderAll();
  }

  private alignObject(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    const alignment = matches[1].toLowerCase();
    const canvasWidth = canvas.width || 400;
    const canvasHeight = canvas.height || 500;

    switch (alignment) {
      case 'left':
        activeObject.set({ left: 0 });
        break;
      case 'right':
        activeObject.set({ left: canvasWidth - (activeObject.width || 0) });
        break;
      case 'center':
      case 'middle':
        activeObject.set({ 
          left: (canvasWidth - (activeObject.width || 0)) / 2,
          top: (canvasHeight - (activeObject.height || 0)) / 2
        });
        break;
      case 'top':
        activeObject.set({ top: 0 });
        break;
      case 'bottom':
        activeObject.set({ top: canvasHeight - (activeObject.height || 0) });
        break;
    }

    canvas.renderAll();
  }

  private addShape(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const shapeType = matches[1].toLowerCase();
    let shape: fabric.Object;

    switch (shapeType) {
      case 'rectangle':
      case 'square':
        shape = new fabric.Rect({
          left: 100,
          top: 100,
          width: shapeType === 'square' ? 100 : 150,
          height: 100,
          fill: '#3498db'
        });
        break;
      case 'circle':
      case 'oval':
        shape = new fabric.Circle({
          left: 100,
          top: 100,
          radius: 50,
          fill: '#e74c3c'
        });
        break;
      case 'triangle':
        shape = new fabric.Triangle({
          left: 100,
          top: 100,
          width: 100,
          height: 100,
          fill: '#f39c12'
        });
        break;
      default:
        return;
    }

    canvas.add(shape);
    canvas.setActiveObject(shape);
    context.lastCreatedObject = shape;
    canvas.renderAll();
  }

  private makeBold(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject || !(activeObject instanceof fabric.Text)) return;

    const currentWeight = activeObject.fontWeight || 'normal';
    const newWeight = currentWeight === 'bold' ? 'normal' : 'bold';
    activeObject.set({ fontWeight: newWeight });
    canvas.renderAll();
  }

  private makeItalic(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject || !(activeObject instanceof fabric.Text)) return;

    const currentStyle = activeObject.fontStyle || 'normal';
    const newStyle = currentStyle === 'italic' ? 'normal' : 'italic';
    activeObject.set({ fontStyle: newStyle });
    canvas.renderAll();
  }

  private deleteObject(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    canvas.remove(activeObject);
    canvas.renderAll();
  }

  private async duplicateObject(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): Promise<void> {
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    // Updated for Fabric.js v6 - clone method returns a promise
    try {
      const cloned = await activeObject.clone();
      cloned.set({
        left: (cloned.left || 0) + 20,
        top: (cloned.top || 0) + 20
      });
      canvas.add(cloned);
      canvas.setActiveObject(cloned);
      context.lastCreatedObject = cloned;
      canvas.renderAll();
    } catch (error) {
      console.error('Failed to duplicate object:', error);
    }
  }

  private bringToFront(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    canvas.bringObjectToFront(activeObject);
    canvas.renderAll();
  }

  private sendToBack(canvas: fabric.Canvas, matches: RegExpMatchArray, context: VoiceCommandContext): void {
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    canvas.sendObjectToBack(activeObject);
    canvas.renderAll();
  }
}
