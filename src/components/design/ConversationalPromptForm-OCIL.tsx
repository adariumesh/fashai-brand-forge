// Print-Production OCIL Conversational Design Form - State-of-the-art AI orchestration
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { User } from '@supabase/supabase-js';
import { 
  MessageCircle, 
  Send, 
  Sparkles, 
  Clock, 
  Bot, 
  User as UserIcon, 
  ArrowDown,
  Zap,
  Target,
  Palette,
  DollarSign
} from 'lucide-react';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';
import { printProductionOCIL, generateSessionId, type ConversationContext } from '@/services/ocil/printProductionOCIL';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    contextGathered?: Partial<ConversationContext>;
    analysisComplete?: boolean;
    confidenceScore?: number;
  };
}

interface ConversationalPromptFormProps {
  onOCILComplete: (
    originalPrompt: string,
    enhancedPrompt: string,
    context: ConversationContext,
    imageUrl?: string,
    metadata?: any
  ) => void;
  user: User | null;
}

// Sample conversation starters to guide the user
const CONVERSATION_STARTERS = [
  "I need a large intricate design for the back of a hoodie",
  "Create a detailed graphic for oversized print", 
  "Design something complex for the front of a t-shirt",
  "I want a professional large-format design",
  "Make an intricate illustration for big prints",
  "Design a detailed graphic for screen printing"
];

// Quick context buttons for faster conversation
const QUICK_CONTEXTS = [
  { type: 'graphic', label: 'Large Graphic', icon: '🔥' },
  { type: 'illustration', label: 'Intricate Design', icon: '🎨' },
  { type: 'pattern', label: 'Complex Pattern', icon: '🔷' },
  { type: 'text', label: 'Bold Typography', icon: '📝' }
];

export const ConversationalPromptForm = ({ onOCILComplete, user }: ConversationalPromptFormProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [isConversing, setIsConversing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [conversationContext, setConversationContext] = useState<Partial<ConversationContext>>({});
  const [conversationStage, setConversationStage] = useState<'start' | 'gathering' | 'ready' | 'generating'>('start');
  const [currentCosts, setCurrentCosts] = useState({ conversation: 0, total: 0, projected: 0 });
  const [conversationId] = useState(() => `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [sessionId] = useState(() => generateSessionId());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Add initial AI greeting message
  useEffect(() => {
    const initialMessage: ChatMessage = {
      id: 'initial-greeting',
      role: 'assistant',
      content: "Hi! I'm your Print-Production OCIL assistant, specialized in creating print-ready designs for clothing and accessories. I use intelligent conversation and placement optimization to generate designs that work perfectly for screen printing, DTG, or embroidery. What design would you like to create?",
      timestamp: new Date(),
      metadata: {
        contextGathered: {},
        analysisComplete: false,
        confidenceScore: 1.0
      }
    };
    setMessages([initialMessage]);
  }, [conversationId]);

  // Handle conversation with Print-Production OCIL
  const handleConversation = async (userMessage: string) => {
    if (!userMessage.trim()) return;

    // Add user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userMessage.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setCurrentInput('');
    setIsConversing(true);

    try {
      // Call Print-Production OCIL conversation service
      logger.info('Initiating Print-Production OCIL conversation', {
        messageCount: messages.length + 1,
        userId: user?.id,
        sessionId,
        contextKeys: Object.keys(conversationContext)
      });
      
      const conversationHistory = [...messages, userMsg].map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const data = await printProductionOCIL.processConversation({
        conversationHistory,
        currentContext: conversationContext,
        userId: user?.id,
        userTier: user ? 'premium' : 'free',
        sessionId
      });

      logger.info('Print-Production OCIL conversation response received', {
        success: data.success,
        readyToGenerate: data.readyToGenerate,
        confidence: data.confidence,
        contextUpdate: !!data.contextUpdate
      });

      // Add AI response
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.response || "I understand. Let me ask you another question to perfect your design...",
        timestamp: new Date(),
        metadata: {
          contextGathered: data.contextUpdate || {},
          analysisComplete: data.readyToGenerate || false,
          confidenceScore: data.confidence || 0.5
        }
      };

      setMessages(prev => [...prev, aiMsg]);

      // Update simple cost tracking
      setCurrentCosts({
        conversation: 0.001 * (messages.length + 2), // Simple estimation
        total: 0.001 * (messages.length + 2),
        projected: 0.001 * (messages.length + 2) + 0.04 // Add estimated generation cost
      });

      // Update conversation context
      if (data.contextUpdate) {
        setConversationContext(prev => ({ ...prev, ...data.contextUpdate }));
      }

      // Check if ready to generate
      if (data.readyToGenerate && data.optimizedPrompt && data.finalContext) {
        logger.business('OCIL conversation completed - ready for generation', {
          optimizedPrompt: data.optimizedPrompt,
          designType: data.finalContext.designType,
          placement: data.finalContext.placement,
          confidence: data.confidence
        });
        
        setConversationStage('ready');
        
        // Add completion message
        const completionMsg: ChatMessage = {
          id: `completion-${Date.now()}`,
          role: 'assistant',
          content: `Perfect! I have everything I need. I'll now generate your print-optimized ${data.finalContext?.designType} for ${data.finalContext?.placement}. This design will be optimized for production quality! 🎨⚡`,
          timestamp: new Date(),
          metadata: {
            contextGathered: data.finalContext,
            analysisComplete: true,
            confidenceScore: 1.0
          }
        };
        
        setMessages(prev => [...prev, completionMsg]);
        
        // Auto-trigger generation after brief delay
        setTimeout(() => {
          handleOCILGeneration(data.optimizedPrompt, data.enhancedPrompt, data.finalContext, data.generationMetadata);
        }, 2000);
      } else {
        setConversationStage('gathering');
      }

    } catch (error) {
      logger.error('OCIL conversation failed', {
        error: error instanceof Error ? error.message : String(error),
        userId: user?.id,
        sessionId,
        messageCount: messages.length
      });
      
      // Add intelligent error recovery message
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: "I'm experiencing a temporary connection issue. Let me help you directly! Please describe your design idea in detail, including: what type of design you want, the style you prefer, and where you'd like it placed on the garment. I can still generate great results for you!",
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMsg]);
      setConversationStage('gathering');
      toast.error('OCIL service unavailable - providing direct assistance');
    } finally {
      setIsConversing(false);
    }
  };

  // Handle Print-Production OCIL generation with intelligent routing
  const handleOCILGeneration = async (
    optimizedPrompt: string, 
    enhancedPrompt?: string, 
    context?: ConversationContext, 
    generationMetadata?: any
  ) => {
    setIsGenerating(true);
    setConversationStage('generating');

    try {
      logger.business('Starting OCIL generation', {
        optimizedPrompt,
        designType: context?.designType,
        placement: context?.placement,
        modelRecommendation: generationMetadata?.modelRecommendation,
        userId: user?.id,
        sessionId
      });

      const result = await printProductionOCIL.processGeneration({
        optimizedPrompt,
        enhancedPrompt: enhancedPrompt || optimizedPrompt,
        finalContext: context as ConversationContext,
        generationMetadata: {
          modelRecommendation: generationMetadata?.modelRecommendation || 'dalle3',
          userId: user?.id,
          userTier: user ? 'premium' : 'free'
        },
        sessionId
      });

      logger.business('OCIL generation completed successfully', {
        modelUsed: result.metadata.modelUsed,
        actualCost: result.metadata.actualCost,
        processingTime: result.metadata.processingTime,
        placementOptimized: result.metadata.placementOptimized,
        printReady: result.metadata.printReady
      });

      if (result.success && result.imageUrl) {
        // Track final generation cost for development
        const modelUsed = result.metadata.modelUsed === 'sd3' ? 'huggingface-sd3' : 'openai-dalle3';
        
        // Success - call parent callback with Print-Production OCIL data
        onOCILComplete(
          optimizedPrompt,
          enhancedPrompt || optimizedPrompt,
          context as ConversationContext,
          result.imageUrl,
          {
            modelUsed: result.metadata.modelUsed,
            costSavings: generationMetadata?.estimatedCost ? generationMetadata.estimatedCost - result.metadata.actualCost : 0,
            reasoning: generationMetadata?.reasoning || 'Print-Production OCIL routing applied',
            conversationLength: messages.length,
            totalCost: result.metadata.actualCost,
            savingsPercentage: Math.round((1 - result.metadata.actualCost / 0.04) * 100), // vs baseline DALL-E 3
            conversationCost: currentCosts.conversation,
            totalConversationCost: currentCosts.conversation + result.metadata.actualCost,
            // Additional Print-Production OCIL metadata
            processingTime: result.metadata.processingTime,
            qualityScore: result.metadata.qualityScore,
            placementOptimized: result.metadata.placementOptimized,
            printReady: result.metadata.printReady,
            assetDimensions: result.metadata.assetDimensions
          }
        );
      } else {
        throw new Error(result.error || 'Print-Production OCIL generation failed');
      }

    } catch (error) {
      logger.error('Print-Production OCIL generation failed', {
        error: error instanceof Error ? error.message : String(error),
        userId: user?.id,
        sessionId,
        optimizedPrompt
      });
      toast.error(`Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      
      // Add failure message with recovery options
      const failureMsg: ChatMessage = {
        id: `failure-${Date.now()}`,
        role: 'assistant',
        content: "I encountered an issue generating your design. This might be due to a temporary service issue. Would you like to try again with a slightly different description, or would you prefer to use our simple design generator instead?",
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, failureMsg]);
      setConversationStage('gathering');
      
      // Add recovery button or options
      setTimeout(() => {
        const recoveryMsg: ChatMessage = {
          id: `recovery-${Date.now()}`,
          role: 'assistant',
          content: "💡 **Recovery Options:**\n• Try rewording your design request\n• Simplify the description\n• Or click here to use the simple design generator: [Switch to Simple Mode]",
          timestamp: new Date()
        };
        setMessages(prev => [...prev, recoveryMsg]);
      }, 2000);
    } finally {
      setIsGenerating(false);
    }
  };

  // Handle quick context selection
  const handleQuickContext = (contextType: string) => {
    const message = `I want to design a ${contextType}`;
    handleConversation(message);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentInput.trim() && !isConversing) {
      handleConversation(currentInput);
    }
  };

  // Handle conversation starter
  const handleConversationStarter = (starter: string) => {
    handleConversation(starter);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="bg-white/95 backdrop-blur-sm border-2 border-blue-500/30 shadow-lg">
        
        {/* OCIL Header */}
        <div className="border-b border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
          <div className="flex items-center gap-3">
            <MessageCircle className="w-6 h-6 text-blue-600" />
            <div>
              <h3 className="font-semibold text-blue-900">OCIL Design Assistant</h3>
              <p className="text-sm text-blue-700">
                Smart conversation • Cost optimization • Enhanced results
              </p>
            </div>
            <div className="ml-auto flex items-center gap-4 text-xs text-blue-600">
              <span className="flex items-center gap-1">
                <Target className="w-3 h-3" />
                Context-Aware
              </span>
              <span className="flex items-center gap-1">
                <DollarSign className="w-3 h-3" />
                Cost Optimized
              </span>
              <span className="flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                AI Enhanced
              </span>
            </div>
          </div>
        </div>

        {/* Conversation History */}
        <div className="h-96 overflow-y-auto p-4 space-y-4 bg-gray-50">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${
                message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                message.role === 'user' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
              }`}>
                {message.role === 'user' ? (
                  <UserIcon className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
              </div>

              {/* Message Bubble */}
              <div className={`max-w-md p-3 rounded-lg ${
                message.role === 'user'
                  ? 'bg-blue-500 text-white ml-auto'
                  : 'bg-white border border-gray-200 text-gray-800'
              }`}>
                <p className="text-sm">{message.content}</p>
                
                {/* OCIL Metadata Display */}
                {message.role === 'assistant' && message.metadata?.contextGathered && Object.keys(message.metadata.contextGathered).length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <div className="text-xs text-gray-600">
                      <span className="font-medium">📊 Context Gathered:</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {Object.entries(message.metadata.contextGathered).map(([key, value]) => (
                          value && (
                            <span key={key} className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs">
                              {key}: {String(value)}
                            </span>
                          )
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="text-xs opacity-70 mt-1">
                  {message.timestamp.toLocaleTimeString()}
                  {message.metadata?.confidenceScore && (
                    <span className="ml-2">
                      🎯 {Math.round(message.metadata.confidenceScore * 100)}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Conversation Status Indicator */}
          {isConversing && (
            <div className="flex items-center gap-2 text-blue-600">
              <Bot className="w-4 h-4" />
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <span className="text-sm">OCIL is analyzing...</span>
            </div>
          )}

          {/* Generation Status */}
          {isGenerating && (
            <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-3">
              <div className="flex items-center gap-2 text-green-800">
                <Sparkles className="w-4 h-4 animate-spin" />
                <span className="text-sm font-medium">🤖 OCIL Generation in Progress</span>
              </div>
              <p className="text-xs text-green-700 mt-1">
                Intelligent routing • Cost optimization • Enhanced quality
              </p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Context Buttons (show at start) */}
        {conversationStage === 'start' && messages.length <= 1 && (
          <div className="border-t border-gray-200 p-4 bg-blue-50">
            <p className="text-sm text-blue-700 mb-3">Quick start options:</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
              {QUICK_CONTEXTS.map((context) => (
                <Button
                  key={context.type}
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickContext(context.type)}
                  className="h-auto py-2 px-3 flex flex-col items-center gap-1 border-blue-200 text-blue-700 hover:bg-blue-100"
                >
                  <span className="text-base">{context.icon}</span>
                  <span className="text-xs">{context.label}</span>
                </Button>
              ))}
            </div>
            
            <p className="text-xs text-blue-600 mb-2">Or try these conversation starters:</p>
            <div className="flex flex-wrap gap-2">
              {CONVERSATION_STARTERS.slice(0, 3).map((starter, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  size="sm"
                  onClick={() => handleConversationStarter(starter)}
                  className="text-xs text-blue-600 hover:bg-blue-100 px-2 py-1 h-auto"
                >
                  "{starter}"
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input Form */}
        <div className="border-t border-gray-200 p-4">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              ref={inputRef}
              type="text"
              placeholder={
                conversationStage === 'start' 
                  ? "Tell me what you'd like to design..." 
                  : "Continue the conversation..."
              }
              value={currentInput}
              onChange={(e) => setCurrentInput(e.target.value)}
              className="flex-1 border-blue-200 focus:border-blue-500"
              disabled={isConversing || isGenerating}
              maxLength={300}
            />
            <Button
              type="submit"
              disabled={!currentInput.trim() || isConversing || isGenerating}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isConversing ? (
                <Clock className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
          
          <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
            <span>{currentInput.length}/300 characters</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Palette className="w-3 h-3" />
                Context: {Object.keys(conversationContext).length} items
              </span>
              <span className="flex items-center gap-1">
                <MessageCircle className="w-3 h-3" />
                Messages: {messages.length}
              </span>
            </div>
          </div>
        </div>

        {/* Real-time Cost Display (Development) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="border-t border-orange-200 bg-gradient-to-r from-orange-50 to-yellow-50 p-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-4 text-orange-600">
                <span className="flex items-center gap-1">
                  <DollarSign className="w-3 h-3" />
                  Conversation: ${currentCosts.conversation.toFixed(4)}
                </span>
                <span className="flex items-center gap-1">
                  <Target className="w-3 h-3" />
                  Projected: ${currentCosts.projected.toFixed(4)}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="w-3 h-3" />
                  Messages: {messages.length}
                </span>
              </div>
              <div className="text-orange-700 text-xs font-medium">
                💰 DEV: Real-time Cost Tracking
              </div>
            </div>
          </div>
        )}

        {/* OCIL Benefits Footer */}
        <div className="border-t border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-3">
          <div className="flex items-center justify-center gap-6 text-xs text-blue-600">
            <span className="flex items-center gap-1">
              <Target className="w-3 h-3" />
              Smart Questions
            </span>
            <span className="flex items-center gap-1">
              <DollarSign className="w-3 h-3" />
              Cost Savings
            </span>
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Optimal Routing
            </span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Enhanced Results
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
};