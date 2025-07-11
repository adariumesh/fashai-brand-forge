import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Play, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Code,
  Network,
  Key,
  Image as ImageIcon
} from 'lucide-react';

interface TestResult {
  step: string;
  status: 'pending' | 'success' | 'error' | 'running';
  message: string;
  details?: any;
  timestamp: number;
}

export const BackgroundRemovalDiagnostic: React.FC = () => {
  const [testImageUrl, setTestImageUrl] = useState('https://images.unsplash.com/photo-1517849845537-4d257902454a?w=400&h=400&fit=crop');
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const { toast } = useToast();

  const addResult = (step: string, status: TestResult['status'], message: string, details?: any) => {
    const result: TestResult = {
      step,
      status,
      message,
      details,
      timestamp: Date.now()
    };
    
    setResults(prev => {
      const newResults = [...prev];
      const existingIndex = newResults.findIndex(r => r.step === step);
      if (existingIndex >= 0) {
        newResults[existingIndex] = result;
      } else {
        newResults.push(result);
      }
      return newResults;
    });
  };

  const runDiagnostics = async () => {
    setTesting(true);
    setResults([]);

    try {
      // Test 1: Image URL Accessibility
      addResult('image-url', 'running', 'Testing image URL accessibility...');
      
      try {
        const response = await fetch(testImageUrl, { method: 'HEAD' });
        if (response.ok) {
          addResult('image-url', 'success', `Image accessible (${response.status} ${response.statusText})`, {
            contentType: response.headers.get('content-type'),
            contentLength: response.headers.get('content-length')
          });
        } else {
          addResult('image-url', 'error', `Image not accessible: ${response.status} ${response.statusText}`);
          return;
        }
      } catch (error) {
        addResult('image-url', 'error', `Failed to access image: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return;
      }

      // Test 2: Supabase Connection
      addResult('supabase-connection', 'running', 'Testing Supabase connection...');
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        addResult('supabase-connection', 'success', 'Supabase connection successful', {
          hasSession: !!session,
          userId: session?.user?.id
        });
      } catch (error) {
        addResult('supabase-connection', 'error', `Supabase connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return;
      }

      // Test 3: Function Existence Check
      addResult('function-check', 'running', 'Checking if background removal function exists...');
      
      try {
        // Try to call the function with minimal data to check if it exists
        const { data, error } = await supabase.functions.invoke('enhanced-background-removal', {
          body: { test: true }
        });
        
        if (error) {
          if (error.message.includes('Function not found') || error.message.includes('404')) {
            addResult('function-check', 'error', 'Background removal function does not exist');
            return;
          } else {
            addResult('function-check', 'success', 'Function exists but returned error (expected for test call)', {
              error: error.message
            });
          }
        } else {
          addResult('function-check', 'success', 'Function exists and callable', { data });
        }
      } catch (error) {
        addResult('function-check', 'error', `Function check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return;
      }

      // Test 4: Actual Background Removal Call
      addResult('bg-removal-call', 'running', 'Testing actual background removal...');
      
      try {
        const { data, error } = await supabase.functions.invoke('enhanced-background-removal', {
          body: {
            imageUrl: testImageUrl,
            optimizeForPrint: false,
            enhanceEdges: false,
            cropToContent: false,
            validateFirst: false
          }
        });

        if (error) {
          addResult('bg-removal-call', 'error', `Background removal failed: ${error.message}`, {
            error: error,
            fullError: JSON.stringify(error, null, 2)
          });
        } else if (data.success) {
          addResult('bg-removal-call', 'success', `Background removal successful using ${data.result.service}`, {
            result: data.result,
            processingTime: data.result.processingTime,
            service: data.result.service
          });
        } else {
          addResult('bg-removal-call', 'error', `Background removal failed: ${data.error || 'Unknown error'}`, {
            data
          });
        }
      } catch (error) {
        addResult('bg-removal-call', 'error', `Call failed: ${error instanceof Error ? error.message : 'Unknown error'}`, {
          error: error instanceof Error ? error.stack : error
        });
      }

      // Test 5: Environment Check (Client-side limitations)
      addResult('env-check', 'running', 'Checking environment configuration...');
      
      const envIssues = [];
      
      // Check if we're in development mode
      if (import.meta.env.DEV) {
        envIssues.push('Running in development mode');
      }
      
      // Check available environment variables (client-side only sees VITE_ prefixed ones)
      const availableEnvVars = Object.keys(import.meta.env).filter(key => 
        key.includes('REMOVE') || key.includes('BACKGROUND') || key.includes('API')
      );
      
      addResult('env-check', 'success', 'Environment check completed', {
        isDev: import.meta.env.DEV,
        availableEnvVars,
        issues: envIssues
      });

    } catch (error) {
      addResult('general-error', 'error', `Diagnostic failed: ${error instanceof Error ? error.message : 'Unknown error'}`, {
        error: error instanceof Error ? error.stack : error
      });
    } finally {
      setTesting(false);
    }
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'running': return <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return 'border-green-200 bg-green-50';
      case 'error': return 'border-red-200 bg-red-50';
      case 'running': return 'border-blue-200 bg-blue-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Network className="w-5 h-5" />
            Background Removal API Diagnostic
          </CardTitle>
          <p className="text-sm text-gray-600">
            Test the background removal API to identify any issues
          </p>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="test-image">Test Image URL</Label>
            <Input
              id="test-image"
              value={testImageUrl}
              onChange={(e) => setTestImageUrl(e.target.value)}
              placeholder="Enter image URL to test"
              disabled={testing}
            />
            <p className="text-xs text-gray-500">
              Using a publicly accessible image URL for testing
            </p>
          </div>

          <Button 
            onClick={runDiagnostics} 
            disabled={testing || !testImageUrl}
            className="w-full"
          >
            {testing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Running Diagnostics...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Diagnostic Tests
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {results.map((result, index) => (
                <div key={index} className={`p-4 rounded-lg border ${getStatusColor(result.status)}`}>
                  <div className="flex items-start gap-3">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="font-medium text-sm">{result.step.replace('-', ' ').toUpperCase()}</h4>
                        <span className="text-xs text-gray-500">
                          {new Date(result.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mt-1">{result.message}</p>
                      
                      {result.details && (
                        <details className="mt-2">
                          <summary className="text-xs text-gray-600 cursor-pointer hover:text-gray-800">
                            Show Details
                          </summary>
                          <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Alert>
        <Code className="h-4 w-4" />
        <AlertDescription>
          <strong>Diagnostic Purpose:</strong> This tool tests each step of the background removal process 
          to identify where the failure occurs. Check the results above to see which specific step is failing.
        </AlertDescription>
      </Alert>
    </div>
  );
};