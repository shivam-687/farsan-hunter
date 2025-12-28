/**
 * Groq integration tests
 * Tests the Groq Cloud LLM provider functionality
 */

import { 
  validateGroqConfig, 
  isGroqConfigured, 
  generateGroqChatCompletion,
  testGroqConnection,
  getGroqModelInfo,
  convertLangChainMessagesToGroq,
  GROQ_CONFIG,
  GROQ_MODELS
} from '@/lib/groq';

import { 
  LLMProviderService, 
  llmProvider, 
  prepareLLMMessages 
} from '@/lib/llm-provider';

// Mock environment variables for testing
const originalEnv = process.env;

describe('Groq Integration', () => {
  beforeEach(() => {
    // Reset environment
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('Configuration Validation', () => {
    it('should validate Groq configuration correctly', () => {
      // Test missing API key
      delete process.env.GROQ_API_KEY;
      expect(validateGroqConfig()).toBe(false);
      expect(isGroqConfigured()).toBe(false);

      // Test placeholder API key
      process.env.GROQ_API_KEY = 'your_groq_api_key_here';
      expect(validateGroqConfig()).toBe(false);
      expect(isGroqConfigured()).toBe(false);

      // Test valid API key
      process.env.GROQ_API_KEY = 'gsk_test_key_123';
      expect(validateGroqConfig()).toBe(true);
      expect(isGroqConfigured()).toBe(true);
    });

    it('should have correct default configuration', () => {
      expect(GROQ_CONFIG.modelId).toBe('llama-3.3-70b-versatile');
      expect(GROQ_CONFIG.maxTokens).toBe(4096);
      expect(GROQ_CONFIG.temperature).toBe(0.7);
      expect(GROQ_CONFIG.topP).toBe(1);
      expect(GROQ_CONFIG.stream).toBe(false);
    });

    it('should provide model information', () => {
      const modelInfo = getGroqModelInfo('llama-3.3-70b-versatile');
      expect(modelInfo.name).toBe('Llama 3.3 70B Versatile');
      expect(modelInfo.contextWindow).toBe(131072);
      expect(modelInfo.recommended).toBe(true);

      // Test unknown model
      const unknownModel = getGroqModelInfo('unknown-model');
      expect(unknownModel.name).toBe('unknown-model');
      expect(unknownModel.recommended).toBe(false);
    });
  });

  describe('Message Conversion', () => {
    it('should convert LangChain messages to Groq format', () => {
      const langchainMessages = [
        { _getType: () => 'system', content: 'You are a helpful assistant' },
        { _getType: () => 'human', content: 'Hello' },
        { _getType: () => 'ai', content: 'Hi there!' },
      ];

      const groqMessages = convertLangChainMessagesToGroq(langchainMessages);

      expect(groqMessages).toHaveLength(3);
      expect(groqMessages[0].role).toBe('system');
      expect(groqMessages[1].role).toBe('user');
      expect(groqMessages[2].role).toBe('assistant');
    });

    it('should handle messages with role property', () => {
      const messages = [
        { role: 'system', content: 'System message' },
        { role: 'user', content: 'User message' },
        { role: 'assistant', content: 'Assistant message' },
      ];

      const groqMessages = convertLangChainMessagesToGroq(messages);

      expect(groqMessages).toHaveLength(3);
      expect(groqMessages[0].role).toBe('system');
      expect(groqMessages[1].role).toBe('user');
      expect(groqMessages[2].role).toBe('assistant');
    });
  });

  describe('LLM Provider Service', () => {
    it('should create provider service with default configuration', () => {
      const provider = new LLMProviderService();
      expect(provider.getProvider()).toBe('groq'); // Default should be Groq
    });

    it('should allow provider switching', () => {
      const provider = new LLMProviderService();
      
      expect(provider.getProvider()).toBe('groq');
      
      provider.setProvider('bedrock');
      expect(provider.getProvider()).toBe('bedrock');
      
      provider.setProvider('groq');
      expect(provider.getProvider()).toBe('groq');
    });

    it('should prepare LLM messages correctly', () => {
      const systemPrompt = 'You are a helpful assistant';
      const userMessage = 'Hello, how are you?';
      const chatHistory = [
        { role: 'user' as const, content: 'Previous question' },
        { role: 'assistant' as const, content: 'Previous answer' },
      ];

      const messages = prepareLLMMessages(systemPrompt, userMessage, chatHistory);

      expect(messages).toHaveLength(4);
      expect(messages[0].role).toBe('system');
      expect(messages[0].content).toBe(systemPrompt);
      expect(messages[1].role).toBe('user');
      expect(messages[1].content).toBe('Previous question');
      expect(messages[2].role).toBe('assistant');
      expect(messages[2].content).toBe('Previous answer');
      expect(messages[3].role).toBe('user');
      expect(messages[3].content).toBe(userMessage);
    });
  });

  describe('Model Information', () => {
    it('should have all expected models defined', () => {
      const expectedModels = [
        'llama-3.3-70b-versatile',
        'llama-3.1-70b-versatile',
        'mixtral-8x7b-32768',
        'gemma2-9b-it',
      ];

      expectedModels.forEach(modelId => {
        expect(GROQ_MODELS[modelId as keyof typeof GROQ_MODELS]).toBeDefined();
      });
    });

    it('should have recommended model', () => {
      const recommendedModels = Object.entries(GROQ_MODELS)
        .filter(([_, info]) => info.recommended)
        .map(([modelId, _]) => modelId);

      expect(recommendedModels).toContain('llama-3.3-70b-versatile');
    });
  });

  describe('Error Handling', () => {
    it('should handle missing configuration gracefully', () => {
      delete process.env.GROQ_API_KEY;
      
      expect(() => validateGroqConfig()).not.toThrow();
      expect(validateGroqConfig()).toBe(false);
    });

    it('should handle provider availability checks', async () => {
      const provider = new LLMProviderService();
      
      // Mock unavailable provider
      delete process.env.GROQ_API_KEY;
      const available = await provider.isProviderAvailable();
      expect(available).toBe(false);
    });
  });

  // Note: These tests would require actual API keys to run
  describe('API Integration (requires API key)', () => {
    const hasApiKey = process.env.GROQ_API_KEY && 
                     process.env.GROQ_API_KEY !== 'your_groq_api_key_here';

    (hasApiKey ? it : it.skip)('should test connection successfully', async () => {
      const result = await testGroqConnection();
      
      expect(result.success).toBe(true);
      expect(result.model).toBe(GROQ_CONFIG.modelId);
      expect(result.responseTime).toBeGreaterThan(0);
    });

    (hasApiKey ? it : it.skip)('should generate chat completion', async () => {
      const messages = [
        { role: 'user' as const, content: 'Say "Hello World" and nothing else.' }
      ];

      const response = await generateGroqChatCompletion(messages, {
        maxTokens: 10,
        temperature: 0,
      });

      expect(response).toBeTruthy();
      expect(typeof response).toBe('string');
    });

    (hasApiKey ? it : it.skip)('should work with LLM provider service', async () => {
      const provider = new LLMProviderService({ provider: 'groq' });
      
      const messages = [
        { role: 'user' as const, content: 'Respond with just "OK"' }
      ];

      const response = await provider.generateCompletion(messages, {
        maxTokens: 5,
        temperature: 0,
      });

      expect(response.content).toBeTruthy();
      expect(response.provider).toBe('groq');
      expect(response.responseTime).toBeGreaterThan(0);
    });
  });
});