// OCIL Conversational Design Form - GPT-4 powered design conversation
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
import { globalCostTracker, logConversationCosts, calculateOCILCosts } from '@/utils/ocilCostCalculator';
import { n8nOCILService, generateSessionId, type ConversationContext as N8NConversationContext } from '@/services/n8nOCILService';

// Use the ConversationContext from n8n service
type ConversationContext = N8NConversationContext;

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

  // Add initial AI greeting message and initialize cost tracking
  useEffect(() => {
    const initialMessage: ChatMessage = {
      id: 'initial-greeting',
      role: 'assistant',
      content: "Hi! I'm your OCIL design assistant, specialized in creating professional, intricate designs perfect for large prints. I'll ask smart questions to understand your vision and generate detailed graphics optimized for screen printing, DTG, or any print method. What kind of large-format design do you need?",
      timestamp: new Date(),
      metadata: {
        contextGathered: {},
        analysisComplete: false,
        confidenceScore: 1.0
      }
    };
    setMessages([initialMessage]);
    
    // Initialize cost tracking
    globalCostTracker.startConversation(conversationId);
    globalCostTracker.addMessage(conversationId, 'assistant', initialMessage.content);
  }, [conversationId]);

  // Handle conversation with GPT-4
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
    
    // Track user message cost
    globalCostTracker.addMessage(conversationId, 'user', userMessage.trim());

    try {
      // Call n8n OCIL conversation service
      console.log('🤖 Calling n8n OCIL conversation service...');
      
      const conversationHistory = [...messages, userMsg].map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const data = await n8nOCILService.processConversation({
        conversationHistory,
        currentContext: conversationContext,
        userId: user?.id,
        userTier: user ? 'premium' : 'free',
        sessionId
      });

      console.log('🤖 n8n OCIL Response:', data);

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

      // Track AI response cost
      globalCostTracker.addMessage(conversationId, 'assistant', data.response || "I understand. Let me ask you another question to perfect your design...");
      
      // Update real-time cost display
      const currentMessages = [...messages, userMsg, aiMsg].map(msg => ({
        role: msg.role,
        content: msg.content
      }));
      const costs = calculateOCILCosts(currentMessages, 'openai-dalle3'); // Default estimation
      setCurrentCosts({
        conversation: costs.conversationCost,
        total: costs.totalCost,
        projected: costs.conversationCost + 0.04 // Add estimated generation cost
      });

      // Update conversation context
      if (data.contextUpdate) {
        setConversationContext(prev => ({ ...prev, ...data.contextUpdate }));
      }

      // Check if ready to generate
      if (data.readyToGenerate && data.optimizedPrompt && data.finalContext) {
        console.log('✅ n8n OCIL conversation complete, ready to generate:', {
          optimizedPrompt: data.optimizedPrompt,
          enhancedPrompt: data.enhancedPrompt,
          context: data.finalContext,
          generationMetadata: data.generationMetadata
        });
        
        setConversationStage('ready');
        
        // Add completion message
        const completionMsg: ChatMessage = {
          id: `completion-${Date.now()}`,
          role: 'assistant',
          content: `Perfect! I have everything I need. I'll now generate your ${data.finalContext?.designType} with optimized AI routing. This should save you money while delivering excellent results! 🎨💰`,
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
          handleN8NGeneration(data.optimizedPrompt, data.enhancedPrompt, data.finalContext, data.generationMetadata);
        }, 2000);
      } else {
        setConversationStage('gathering');
      }

    } catch (error) {
      console.error('❌ OCIL conversation error:', error);
      
      // Add error recovery message
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: "I'm having trouble connecting to my analysis engine. Let me try a different approach. Can you tell me more about what you want to design?",
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMsg]);
      toast.error('Conversation service temporarily unavailable - falling back to direct assistance');
    } finally {
      setIsConversing(false);
    }
  };

  // Handle n8n OCIL generation with intelligent routing
  const handleN8NGeneration = async (
    optimizedPrompt: string, 
    enhancedPrompt?: string, 
    context?: ConversationContext, 
    generationMetadata?: any
  ) => {
    setIsGenerating(true);
    setConversationStage('generating');

    try {
      console.log('🚀 Starting n8n OCIL generation:', {
        optimizedPrompt,
        enhancedPrompt,
        context,
        generationMetadata,
        userId: user?.id,
        sessionId
      });

      const result = await n8nOCILService.processGeneration({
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

      console.log('✅ n8n OCIL generation complete:', result);

      if (result.success && result.imageUrl) {
        // Track final generation cost
        const modelUsed = result.metadata.modelUsed === 'sd3' ? 'huggingface-sd3' : 'openai-dalle3';
        globalCostTracker.setGeneration(conversationId, modelUsed);
        
        // Log final conversation costs for development
        const allMessages = messages.map(msg => ({ role: msg.role, content: msg.content }));
        logConversationCosts(allMessages, modelUsed);
        
        // Success - call parent callback with all n8n OCIL data
        onOCILComplete(
          optimizedPrompt,
          enhancedPrompt || optimizedPrompt,
          context as ConversationContext,
          result.transparentImageUrl || result.imageUrl, // Prefer transparent version
          {
            modelUsed: result.metadata.modelUsed,
            costSavings: generationMetadata?.estimatedCost ? generationMetadata.estimatedCost - result.metadata.actualCost : 0,
            reasoning: generationMetadata?.reasoning || 'n8n OCIL routing applied',
            conversationLength: messages.length,
            totalCost: result.metadata.actualCost,
            savingsPercentage: Math.round((1 - result.metadata.actualCost / 0.04) * 100), // vs baseline DALL-E 3
            conversationCost: currentCosts.conversation,
            totalConversationCost: currentCosts.conversation + result.metadata.actualCost,
            // Additional n8n-specific metadata
            processingTime: result.metadata.processingTime,
            qualityScore: result.metadata.qualityScore,
            backgroundRemovalSuccess: result.metadata.backgroundRemovalSuccess,
            assetDimensions: result.metadata.assetDimensions
          }
        );
      } else {
        throw new Error(result.error || 'n8n OCIL generation failed');
      }

    } catch (error) {
      console.error('❌ n8n OCIL generation failed:', error);
      toast.error(`Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      
      // Add failure message to chat
      const failureMsg: ChatMessage = {
        id: `failure-${Date.now()}`,
        role: 'assistant',
        content: "I encountered an issue generating your design. Let's try rephrasing your request or I can suggest some alternatives.",
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, failureMsg]);
      setConversationStage('gathering');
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