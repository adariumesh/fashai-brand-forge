import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Zap,
  Type,
  Palette,
  Move,
  Shapes,
  Settings,
  HelpCircle,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';
import { SpeechCommandsEngine, SpeechCommand, VoiceCommandContext } from '@/utils/speechCommands';
import * as fabric from 'fabric';

interface VoiceCommandsProps {
  canvas: fabric.Canvas | null;
  selectedObject?: fabric.Object | null;
  className?: string;
}

interface CommandHistory {
  id: string;
  command: string;
  timestamp: Date;
  success: boolean;
  category: string;
}

export const VoiceCommands: React.FC<VoiceCommandsProps> = ({
  canvas,
  selectedObject,
  className = ''
}) => {
  const [speechEngine] = useState(() => new SpeechCommandsEngine());
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [currentSpeech, setCurrentSpeech] = useState('');
  const [commandHistory, setCommandHistory] = useState<CommandHistory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Initialize speech engine
  useEffect(() => {
    setIsSupported(speechEngine.isSupported());
    
    speechEngine.setEventHandlers({
      onListeningStateChanged: (listening) => {
        setIsListening(listening);
      },
      onSpeechResult: (text, isFinal) => {
        setCurrentSpeech(text);
        if (!isFinal) {
          // Clear interim results after a delay
          setTimeout(() => setCurrentSpeech(''), 2000);
        }
      },
      onCommandExecuted: (command, success) => {
        const newHistoryItem: CommandHistory = {
          id: Date.now().toString(),
          command,
          timestamp: new Date(),
          success,
          category: 'action'
        };
        setCommandHistory(prev => [newHistoryItem, ...prev.slice(0, 9)]); // Keep last 10
        setCurrentSpeech('');
      }
    });

    return () => {
      speechEngine.stopListening();
    };
  }, [speechEngine]);

  // Update speech engine context when canvas or selection changes
  useEffect(() => {
    const context: VoiceCommandContext = {
      selectedObject,
      colorPalette: ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'black', 'white'],
      fontFamilies: ['Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Verdana', 'Courier New']
    };
    speechEngine.setContext(context);
  }, [speechEngine, selectedObject]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      speechEngine.stopListening();
    } else {
      if (canvas) {
        speechEngine.setContext({ selectedObject });
        speechEngine.startListening();
      }
    }
  }, [speechEngine, isListening, canvas, selectedObject]);

  const getCommands = () => speechEngine.getCommands();

  const getCommandsByCategory = (category: string) => {
    const commands = getCommands();
    if (category === 'all') return commands;
    return commands.filter(cmd => cmd.category === category);
  };

  const categories = [
    { id: 'all', name: 'All', icon: Zap },
    { id: 'text', name: 'Text', icon: Type },
    { id: 'color', name: 'Color', icon: Palette },
    { id: 'layout', name: 'Layout', icon: Move },
    { id: 'shape', name: 'Shapes', icon: Shapes },
    { id: 'style', name: 'Style', icon: Settings },
    { id: 'action', name: 'Actions', icon: Zap }
  ];

  if (!isSupported) {
    return (
      <Card className={`border-[var(--color-danger-200)] ${className}`}>
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <VolumeX className="w-5 h-5 text-[var(--color-danger-600)]" />
            Voice Commands Not Supported
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-body text-[var(--color-text-secondary)]">
            Your browser doesn't support voice recognition. Please use Chrome, Edge, or Safari for voice commands.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* Voice Commands Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <Volume2 className="w-5 h-5 text-[var(--color-accent-600)]" />
            Voice Commands
            <Badge className="bg-[var(--color-success-100)] text-[var(--color-success-700)]">
              AI Powered
            </Badge>
            {isListening && (
              <Badge className="bg-[var(--color-danger-100)] text-[var(--color-danger-700)] animate-pulse">
                Listening
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-[var(--space-4)]">
          
          {/* Voice Control */}
          <div className="flex items-center gap-[var(--space-4)]">
            <Button
              onClick={toggleListening}
              size="lg"
              variant={isListening ? "destructive" : "default"}
              className="flex items-center gap-[var(--space-2)]"
              disabled={!canvas}
            >
              {isListening ? (
                <>
                  <MicOff className="w-5 h-5" />
                  Stop Listening
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" />
                  Start Voice Commands
                </>
              )}
            </Button>

            {!canvas && (
              <p className="text-small text-[var(--color-text-muted)]">
                Canvas required for voice commands
              </p>
            )}
          </div>

          {/* Current Speech Display */}
          {(isListening || currentSpeech) && (
            <div className="p-[var(--space-3)] bg-[var(--color-accent-50)] rounded-[var(--radius-md)] border border-[var(--color-accent-200)]">
              <div className="flex items-center gap-[var(--space-2)] mb-2">
                {isListening && <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent-600)]" />}
                <span className="text-small font-medium text-[var(--color-accent-700)]">
                  {isListening ? 'Listening...' : 'Processing...'}
                </span>
              </div>
              {currentSpeech && (
                <p className="text-body text-[var(--color-text-primary)] italic">
                  "{currentSpeech}"
                </p>
              )}
            </div>
          )}

          {/* Command History */}
          {commandHistory.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-small font-medium text-[var(--color-text-primary)]">Recent Commands</h3>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {commandHistory.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-[var(--space-2)] p-2 bg-[var(--color-surface)] rounded-[var(--radius-md)]"
                  >
                    {item.success ? (
                      <CheckCircle className="w-3 h-3 text-[var(--color-success-600)]" />
                    ) : (
                      <XCircle className="w-3 h-3 text-[var(--color-danger-600)]" />
                    )}
                    <span className="text-xs text-[var(--color-text-primary)] flex-1">
                      "{item.command}"
                    </span>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {item.timestamp.toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Commands */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-body flex items-center gap-[var(--space-2)]">
            <HelpCircle className="w-4 h-4 text-[var(--color-accent-600)]" />
            Available Commands
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
            <TabsList className="grid grid-cols-4 lg:grid-cols-7 mb-4">
              {categories.map(({ id, name, icon: Icon }) => (
                <TabsTrigger key={id} value={id} className="flex items-center gap-1">
                  <Icon className="w-3 h-3" />
                  <span className="hidden sm:inline">{name}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {categories.map(({ id }) => (
              <TabsContent key={id} value={id} className="space-y-[var(--space-3)]">
                <div className="grid gap-[var(--space-3)]">
                  {getCommandsByCategory(id).map((command) => (
                    <div
                      key={command.id}
                      className="p-[var(--space-3)] bg-[var(--color-surface)] rounded-[var(--radius-md)] border border-[var(--color-border)]"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-small font-medium text-[var(--color-text-primary)]">
                          {command.description}
                        </h4>
                        <Badge 
                          className={`text-xs capitalize ${
                            command.category === 'text' ? 'bg-[var(--color-success-100)] text-[var(--color-success-700)]' :
                            command.category === 'color' ? 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)]' :
                            command.category === 'layout' ? 'bg-[var(--color-info-100)] text-[var(--color-info-700)]' :
                            command.category === 'shape' ? 'bg-[var(--color-purple-100)] text-[var(--color-purple-700)]' :
                            command.category === 'style' ? 'bg-[var(--color-accent-100)] text-[var(--color-accent-700)]' :
                            'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                          }`}
                        >
                          {command.category}
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-[var(--color-text-muted)] mb-2">Examples:</p>
                        {command.examples.slice(0, 3).map((example, index) => (
                          <div key={index} className="text-xs text-[var(--color-text-secondary)] italic">
                            • "{example}"
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Usage Tips */}
      <Card className="border-[var(--color-surface-hover)]">
        <CardContent className="p-[var(--space-4)]">
          <div className="text-xs text-[var(--color-text-muted)] space-y-1">
            <div className="font-medium text-[var(--color-text-secondary)]">🎤 Voice Command Tips:</div>
            <div>• Speak clearly and at normal pace</div>
            <div>• Select objects first for style/color commands</div>
            <div>• Use quotes for specific text: "Add text saying 'Hello'"</div>
            <div>• Commands work in multiple phrasings</div>
            <div>• Try natural language: "Make it bigger" or "Paint it red"</div>
            <div>• Works best in quiet environments</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};