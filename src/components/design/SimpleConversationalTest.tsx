/**
 * Simple Conversational Test Component - For debugging
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { conversationalBridge } from '@/services/conversationalBridge';

export const SimpleConversationalTest = () => {
  const [messages, setMessages] = useState<Array<{role: 'user' | 'assistant', content: string}>>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const userMessage = { role: 'user' as const, content: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await conversationalBridge.processConversation(newMessages);
      
      const aiMessage = { role: 'assistant' as const, content: response.response };
      setMessages([...newMessages, aiMessage]);
      
      if (response.conversationComplete && response.extractedContext) {
        setResult({
          complete: true,
          context: response.extractedContext,
          ready: response.readyForAgentic
        });
      }
    } catch (error) {
      console.error('Test error:', error);
      const errorMessage = { role: 'assistant' as const, content: 'Error: ' + (error instanceof Error ? error.message : String(error)) };
      setMessages([...newMessages, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerAgentic = async () => {
    if (!result?.context) return;
    
    setLoading(true);
    try {
      const agenticResult = await conversationalBridge.triggerAgenticSystem(result.context, 'free');
      console.log('Agentic result:', agenticResult);
      alert('Agentic system triggered! Check console for results.');
    } catch (error) {
      console.error('Agentic error:', error);
      alert('Agentic system failed: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <Card className="p-4">
        <h2 className="text-lg font-bold mb-4">🧪 Conversational Bridge Test</h2>
        
        <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
          {messages.map((msg, index) => (
            <div key={index} className={`p-2 rounded ${msg.role === 'user' ? 'bg-blue-100 ml-8' : 'bg-gray-100 mr-8'}`}>
              <div className="font-bold text-xs">{msg.role.toUpperCase()}</div>
              <div>{msg.content}</div>
            </div>
          ))}
          {loading && (
            <div className="p-2 bg-gray-100 mr-8 rounded">
              <div className="font-bold text-xs">AI</div>
              <div>Thinking...</div>
            </div>
          )}
        </div>

        <div className="flex gap-2 mb-4">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={loading}
          />
          <Button onClick={handleSend} disabled={loading || !input.trim()}>
            Send
          </Button>
        </div>

        {result?.complete && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded">
            <h3 className="font-bold text-green-800 mb-2">✅ Conversation Complete!</h3>
            <pre className="text-xs bg-white p-2 rounded overflow-auto">
              {JSON.stringify(result.context, null, 2)}
            </pre>
            <Button onClick={handleTriggerAgentic} disabled={loading} className="mt-2">
              🤖 Trigger Agentic System
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};