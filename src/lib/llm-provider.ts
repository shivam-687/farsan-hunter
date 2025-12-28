/**
 * Unified LLM Provider Service
 * Supports both Groq Cloud and AWS Bedrock with configurable switching
 */

import { 
  generateGroqChatCompletion, 
  generateGroqStreamingCompletion, 
  isGroqConfigured, 
  testGroqConnection,
  GROQ_CONFIG,
  convertLangChainMessagesToGroq
} from './groq';
import { validateAWSConfig, BEDROCK_CONFIG } from './bedrock';
import { createClaudeModel } from './langchain';
import { ChatBedrockConverse } from '@langchain/aws';
import { HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages';

// LLM Provider types
export type LLMProvider = 'groq' | 'bedrock';

// Message format for unified interface
export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// LLM Response interface
export interface LLMResponse {
  content: string;
  provider: LLMProvider;
  model: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  responseTime: number;
}

// LLM Configuration
export interface LLMConfig {
  provider: LLMProvider;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  stream?: boolean;
}

// Default configuration - prioritize Groq for speed
const DEFAULT_CONFIG: LLMConfig = {
  provider: (process.env.LLM_PROVIDER as LLMProvider) || 'groq',
  maxTokens: 4096,
  temperature: 0.7,
  topP: 1,
  stream: false,
};

// LLM Provider Service
export class LLMProviderService {
  private config: LLMConfig;
  private claudeModel?: ChatBedrockConverse;

  constructor(config: Partial<LLMConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    
    // Initialize Claude model if using Bedrock
    if (this.config.provider === 'bedrock' && validateAWSConfig()) {
      try {
        this.claudeModel = createClaudeModel();
      } catch (error) {
        console.warn('Failed to initialize Claude model, falling back to Groq:', error);
        this.config.provider = 'groq';
      }
    }
  }

  // Get current provider
  getProvider(): LLMProvider {
    return this.config.provider;
  }

  // Set provider
  setProvider(provider: LLMProvider): void {
    this.config.provider = provider;
    
    if (provider === 'bedrock' && !this.claudeModel && validateAWSConfig()) {
      try {
        this.claudeModel = createClaudeModel();
      } catch (error) {
        console.warn('Failed to initialize Claude model:', error);
        throw new Error('Cannot switch to Bedrock: Claude model initialization failed');
      }
    }
  }

  // Check if current provider is available
  async isProviderAvailable(): Promise<boolean> {
    switch (this.config.provider) {
      case 'groq':
        return isGroqConfigured();
      case 'bedrock':
        return validateAWSConfig();
      default:
        return false;
    }
  }

  // Get available providers
  async getAvailableProviders(): Promise<{
    groq: boolean;
    bedrock: boolean;
    recommended: LLMProvider;
  }> {
    const groqAvailable = isGroqConfigured();
    const bedrockAvailable = validateAWSConfig();
    
    // Recommend Groq for speed, Bedrock for advanced features
    const recommended: LLMProvider = groqAvailable ? 'groq' : 'bedrock';
    
    return {
      groq: groqAvailable,
      bedrock: bedrockAvailable,
      recommended,
    };
  }

  // Generate chat completion
  async generateCompletion(
    messages: LLMMessage[],
    options: Partial<LLMConfig> = {}
  ): Promise<LLMResponse> {
    const config = { ...this.config, ...options };
    const startTime = Date.now();

    try {
      switch (config.provider) {
        case 'groq':
          return await this.generateGroqCompletion(messages, config, startTime);
        case 'bedrock':
          return await this.generateBedrockCompletion(messages, config, startTime);
        default:
          throw new Error(`Unsupported provider: ${config.provider}`);
      }
    } catch (error) {
      // Fallback to alternative provider if available
      const fallbackProvider: LLMProvider = config.provider === 'groq' ? 'bedrock' : 'groq';
      
      if (await this.isProviderAvailable()) {
        console.warn(`Primary provider ${config.provider} failed, trying fallback ${fallbackProvider}:`, error);
        
        const fallbackConfig = { ...config, provider: fallbackProvider };
        return await this.generateCompletion(messages, fallbackConfig);
      }
      
      throw error;
    }
  }

  // Generate streaming completion
  async* generateStreamingCompletion(
    messages: LLMMessage[],
    options: Partial<LLMConfig> = {}
  ): AsyncGenerator<string, void, unknown> {
    const config = { ...this.config, ...options };

    switch (config.provider) {
      case 'groq':
        yield* generateGroqStreamingCompletion(messages, {
          model: config.model,
          maxTokens: config.maxTokens,
          temperature: config.temperature,
          topP: config.topP,
        });
        break;
      case 'bedrock':
        // Bedrock streaming would be implemented here
        // For now, fall back to regular completion
        const response = await this.generateBedrockCompletion(messages, config, Date.now());
        yield response.content;
        break;
      default:
        throw new Error(`Unsupported provider for streaming: ${config.provider}`);
    }
  }

  // Test connection to current provider
  async testConnection(): Promise<{
    success: boolean;
    provider: LLMProvider;
    model: string;
    responseTime: number;
    error?: string;
  }> {
    switch (this.config.provider) {
      case 'groq':
        return await testGroqConnection();
      case 'bedrock':
        return await this.testBedrockConnection();
      default:
        return {
          success: false,
          provider: this.config.provider,
          model: 'unknown',
          responseTime: 0,
          error: `Unsupported provider: ${this.config.provider}`,
        };
    }
  }

  // Private method for Groq completion
  private async generateGroqCompletion(
    messages: LLMMessage[],
    config: LLMConfig,
    startTime: number
  ): Promise<LLMResponse> {
    const content = await generateGroqChatCompletion(messages, {
      model: config.model,
      maxTokens: config.maxTokens,
      temperature: config.temperature,
      topP: config.topP,
      stream: config.stream,
    });

    return {
      content,
      provider: 'groq',
      model: config.model || GROQ_CONFIG.modelId,
      responseTime: Date.now() - startTime,
    };
  }

  // Private method for Bedrock completion
  private async generateBedrockCompletion(
    messages: LLMMessage[],
    config: LLMConfig,
    startTime: number
  ): Promise<LLMResponse> {
    if (!this.claudeModel) {
      throw new Error('Claude model not initialized');
    }

    // Convert messages to LangChain format
    const langchainMessages = messages.map(msg => {
      switch (msg.role) {
        case 'system':
          return new SystemMessage(msg.content);
        case 'user':
          return new HumanMessage(msg.content);
        case 'assistant':
          return new AIMessage(msg.content);
        default:
          return new HumanMessage(msg.content);
      }
    });

    const response = await this.claudeModel.invoke(langchainMessages);

    return {
      content: response.content as string,
      provider: 'bedrock',
      model: config.model || BEDROCK_CONFIG.modelId,
      responseTime: Date.now() - startTime,
    };
  }

  // Private method for testing Bedrock connection
  private async testBedrockConnection(): Promise<{
    success: boolean;
    provider: LLMProvider;
    model: string;
    responseTime: number;
    error?: string;
  }> {
    const startTime = Date.now();
    
    try {
      if (!validateAWSConfig()) {
        return {
          success: false,
          provider: 'bedrock',
          model: BEDROCK_CONFIG.modelId,
          responseTime: 0,
          error: 'AWS configuration is invalid',
        };
      }

      if (!this.claudeModel) {
        this.claudeModel = createClaudeModel();
      }

      await this.claudeModel.invoke([
        new HumanMessage('Hello! Please respond with just "OK" to test the connection.')
      ]);

      const responseTime = Date.now() - startTime;

      return {
        success: true,
        provider: 'bedrock',
        model: BEDROCK_CONFIG.modelId,
        responseTime,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      return {
        success: false,
        provider: 'bedrock',
        model: BEDROCK_CONFIG.modelId,
        responseTime,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

// Default instance
export const llmProvider = new LLMProviderService();

// Utility functions
export function createLLMProvider(config?: Partial<LLMConfig>): LLMProviderService {
  return new LLMProviderService(config);
}

export function getCurrentProvider(): LLMProvider {
  return llmProvider.getProvider();
}

export async function switchProvider(provider: LLMProvider): Promise<void> {
  llmProvider.setProvider(provider);
}

// Helper function to prepare messages for LLM
export function prepareLLMMessages(
  systemPrompt: string,
  userMessage: string,
  chatHistory: Array<{ role: 'user' | 'assistant'; content: string }> = []
): LLMMessage[] {
  const messages: LLMMessage[] = [
    { role: 'system', content: systemPrompt }
  ];

  // Add chat history
  chatHistory.forEach(msg => {
    messages.push({
      role: msg.role,
      content: msg.content,
    });
  });

  // Add current user message
  messages.push({
    role: 'user',
    content: userMessage,
  });

  return messages;
}