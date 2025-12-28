'use client';

/**
 * LLM Provider Management Component
 * Allows switching between Groq and Bedrock providers and monitoring their status
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface ProviderStatus {
  currentProvider: string;
  availableProviders: {
    groq: boolean;
    bedrock: boolean;
    recommended: string;
  };
  connectionTest: {
    success: boolean;
    provider: string;
    model: string;
    responseTime: number;
    error?: string;
  };
  timestamp: string;
}

interface ProviderTestResults {
  results: {
    groq: {
      available: boolean;
      connectionTest: {
        success: boolean;
        model?: string;
        responseTime?: number;
        error?: string;
      };
    };
    bedrock: {
      available: boolean;
      connectionTest: {
        success: boolean;
        model?: string;
        responseTime?: number;
        error?: string;
      };
    };
  };
  timestamp: string;
}

export default function LLMProviderManager() {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [testResults, setTestResults] = useState<ProviderTestResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch provider status
  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/ai/provider');
      if (!response.ok) throw new Error('Failed to fetch provider status');
      const data = await response.json();
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  // Test all providers
  const testAllProviders = async () => {
    setTesting(true);
    try {
      const response = await fetch('/api/ai/provider?action=test-all');
      if (!response.ok) throw new Error('Failed to test providers');
      const data = await response.json();
      setTestResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setTesting(false);
    }
  };

  // Switch provider
  const switchProvider = async (provider: 'groq' | 'bedrock') => {
    setSwitching(true);
    try {
      const response = await fetch('/api/ai/provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'switch', provider }),
      });

      if (!response.ok) throw new Error('Failed to switch provider');
      
      const result = await response.json();
      if (result.success) {
        await fetchStatus(); // Refresh status
      } else {
        throw new Error(result.error || 'Switch failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSwitching(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchStatus(), testAllProviders()]);
      setLoading(false);
    };

    loadData();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <h3 className="text-red-800 font-semibold">Error Loading Provider Status</h3>
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => {
            setError(null);
            fetchStatus();
          }}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'groq':
        return '⚡'; // Lightning for speed
      case 'bedrock':
        return '🏔️'; // Mountain for stability
      default:
        return '🤖';
    }
  };

  const getStatusColor = (success: boolean) => {
    return success ? 'text-green-600' : 'text-red-600';
  };

  const getStatusBg = (success: boolean) => {
    return success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
  };

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">LLM Provider Management</h2>
        <p className="text-gray-600">Manage and monitor AI language model providers</p>
      </div>

      {/* Current Provider Status */}
      {status && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg shadow border p-6"
        >
          <h3 className="text-lg font-semibold mb-4">Current Provider</h3>
          
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">{getProviderIcon(status.currentProvider)}</span>
              <div>
                <h4 className="font-medium capitalize">{status.currentProvider}</h4>
                <p className="text-sm text-gray-500">
                  Model: {status.connectionTest.model}
                </p>
              </div>
            </div>
            
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBg(status.connectionTest.success)}`}>
              <span className={getStatusColor(status.connectionTest.success)}>
                {status.connectionTest.success ? '✓ Connected' : '✗ Disconnected'}
              </span>
            </div>
          </div>

          {status.connectionTest.success && (
            <div className="text-sm text-gray-600">
              Response Time: {status.connectionTest.responseTime}ms
            </div>
          )}

          {status.connectionTest.error && (
            <div className="text-sm text-red-600 mt-2">
              Error: {status.connectionTest.error}
            </div>
          )}
        </motion.div>
      )}

      {/* Provider Switching */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow border p-6"
      >
        <h3 className="text-lg font-semibold mb-4">Switch Provider</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Groq Provider */}
          <div className={`p-4 border rounded-lg ${status?.currentProvider === 'groq' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <span className="text-xl">⚡</span>
                <h4 className="font-medium">Groq Cloud</h4>
              </div>
              {status?.availableProviders.groq && (
                <span className="text-green-600 text-sm">✓ Available</span>
              )}
            </div>
            
            <p className="text-sm text-gray-600 mb-3">
              Ultra-fast inference with Llama 3.3 70B. Best for speed and real-time responses.
            </p>
            
            {testResults?.results.groq && (
              <div className="text-xs text-gray-500 mb-3">
                {testResults.results.groq.connectionTest.success ? (
                  <span className="text-green-600">
                    ✓ {testResults.results.groq.connectionTest.responseTime}ms response time
                  </span>
                ) : (
                  <span className="text-red-600">
                    ✗ {testResults.results.groq.connectionTest.error}
                  </span>
                )}
              </div>
            )}
            
            <button
              onClick={() => switchProvider('groq')}
              disabled={switching || status?.currentProvider === 'groq' || !status?.availableProviders.groq}
              className={`w-full px-4 py-2 rounded text-sm font-medium ${
                status?.currentProvider === 'groq'
                  ? 'bg-blue-100 text-blue-800 cursor-not-allowed'
                  : status?.availableProviders.groq
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {switching ? 'Switching...' : status?.currentProvider === 'groq' ? 'Current' : 'Switch to Groq'}
            </button>
          </div>

          {/* Bedrock Provider */}
          <div className={`p-4 border rounded-lg ${status?.currentProvider === 'bedrock' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <span className="text-xl">🏔️</span>
                <h4 className="font-medium">AWS Bedrock</h4>
              </div>
              {status?.availableProviders.bedrock && (
                <span className="text-green-600 text-sm">✓ Available</span>
              )}
            </div>
            
            <p className="text-sm text-gray-600 mb-3">
              Enterprise-grade Claude 3.5 Sonnet. Best for advanced reasoning and complex tasks.
            </p>
            
            {testResults?.results.bedrock && (
              <div className="text-xs text-gray-500 mb-3">
                {testResults.results.bedrock.connectionTest.success ? (
                  <span className="text-green-600">
                    ✓ {testResults.results.bedrock.connectionTest.responseTime}ms response time
                  </span>
                ) : (
                  <span className="text-red-600">
                    ✗ {testResults.results.bedrock.connectionTest.error}
                  </span>
                )}
              </div>
            )}
            
            <button
              onClick={() => switchProvider('bedrock')}
              disabled={switching || status?.currentProvider === 'bedrock' || !status?.availableProviders.bedrock}
              className={`w-full px-4 py-2 rounded text-sm font-medium ${
                status?.currentProvider === 'bedrock'
                  ? 'bg-blue-100 text-blue-800 cursor-not-allowed'
                  : status?.availableProviders.bedrock
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {switching ? 'Switching...' : status?.currentProvider === 'bedrock' ? 'Current' : 'Switch to Bedrock'}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow border p-6"
      >
        <h3 className="text-lg font-semibold mb-4">Actions</h3>
        
        <div className="flex gap-4">
          <button
            onClick={fetchStatus}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Refresh Status
          </button>
          
          <button
            onClick={testAllProviders}
            disabled={testing}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
          >
            {testing ? 'Testing...' : 'Test All Providers'}
          </button>
        </div>
      </motion.div>

      {/* Recommendations */}
      {status?.availableProviders.recommended && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-yellow-50 border border-yellow-200 rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">Recommendation</h3>
          <p className="text-yellow-700">
            {status.availableProviders.recommended === 'groq' 
              ? 'Groq is recommended for faster response times and better user experience.'
              : 'Bedrock is recommended for more advanced reasoning capabilities.'
            }
          </p>
        </motion.div>
      )}
    </div>
  );
}