/**
 * Groq Cloud integration for fast LLM inference
 * Provides an alternative to AWS Bedrock with faster response times
 */

import Groq from 'groq-sdk';

// Groq client configuration - lazy initialization
let groqClient: Groq | null = null;

export function getGroqClient(): Groq {
  if (!groqClient) {
    if (!process.env.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY environment variable is required');
    }
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  return groqClient;
}

// Model configuration for Groq
export const GROQ_CONFIG = {
  // Available models: llama-3.3-70b-versatile, llama-3.1-70b-versatile, mixtral-8x7b-32768, gemma2-9b-it
  modelId: process.env.GROQ_MODEL_ID || 'llama-3.3-70b-versatile',
  maxTokens: parseInt(process.env.GROQ_MAX_TOKENS || '4096'),
  temperature: parseFloat(process.env.GROQ_TEMPERATURE || '0.7'),
  topP: parseFloat(process.env.GROQ_TOP_P || '1'),
  stream: process.env.GROQ_STREAM === 'true',
} as const;

// Available Groq models with their capabilities
export const GROQ_MODELS = {
  'llama-3.3-70b-versatile': {
    name: 'Llama 3.3 70B Versatile',
    contextWindow: 131072,
    description: 'Latest Llama model with excellent reasoning and multilingual capabilities',
    recommended: true,
  },
  'llama-3.1-70b-versatile': {
    name: 'Llama 3.1 70B Versatile',
    contextWindow: 131072,
    description: 'Powerful model with strong reasoning capabilities',
    recommended: false,
  },
  'mixtral-8x7b-32768': {
    name: 'Mixtral 8x7B',
    contextWindow: 32768,
    description: 'Fast mixture of experts model',
    recommended: false,
  },
  'gemma2-9b-it': {
    name: 'Gemma 2 9B IT',
    contextWindow: 8192,
    description: 'Lightweight model for quick responses',
    recommended: false,
  },
} as const;

// Validate Groq configuration
export function validateGroqConfig(): boolean {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    console.error('Missing required environment variable: GROQ_API_KEY');
    return false;
  }

  if (apiKey === 'your_groq_api_key_here') {
    console.error('GROQ_API_KEY is not configured properly');
    return false;
  }

  return true;
}

// Check if Groq is configured and available
export function isGroqConfigured(): boolean {
  return validateGroqConfig();
}

// Generate chat completion using Groq
export async function generateGroqChatCompletion(
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>,
  options: {
    model?: string;
    maxTokens?: number;
    temperature?: number;
    topP?: number;
    stream?: boolean;
  } = {}
): Promise<string> {
  if (!validateGroqConfig()) {
    throw new Error('Groq is not properly configured');
  }

  try {
    const groqClient = getGroqClient();
    const completion = await groqClient.chat.completions.create({
      messages,
      model: options.model || GROQ_CONFIG.modelId,
      max_tokens: options.maxTokens || GROQ_CONFIG.maxTokens,
      temperature: options.temperature || GROQ_CONFIG.temperature,
      top_p: options.topP || GROQ_CONFIG.topP,
      stream: false, // Ensure we get a non-streaming response
    });

    // Type guard to ensure we have a ChatCompletion, not a stream
    if ('choices' in completion && completion.choices && completion.choices.length > 0) {
      return completion.choices[0].message?.content || '';
    }

    throw new Error('No response generated from Groq');
  } catch (error) {
    console.error('Groq API error:', error);
    throw new Error(`Groq API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Generate streaming chat completion using Groq
export async function* generateGroqStreamingCompletion(
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>,
  options: {
    model?: string;
    maxTokens?: number;
    temperature?: number;
    topP?: number;
  } = {}
): AsyncGenerator<string, void, unknown> {
  if (!validateGroqConfig()) {
    throw new Error('Groq is not properly configured');
  }

  try {
    const groqClient = getGroqClient();
    const stream = await groqClient.chat.completions.create({
      messages,
      model: options.model || GROQ_CONFIG.modelId,
      max_tokens: options.maxTokens || GROQ_CONFIG.maxTokens,
      temperature: options.temperature || GROQ_CONFIG.temperature,
      top_p: options.topP || GROQ_CONFIG.topP,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    console.error('Groq streaming API error:', error);
    throw new Error(`Groq streaming API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Get model information
export function getGroqModelInfo(modelId: string = GROQ_CONFIG.modelId) {
  return GROQ_MODELS[modelId as keyof typeof GROQ_MODELS] || {
    name: modelId,
    contextWindow: 4096,
    description: 'Unknown model',
    recommended: false,
  };
}

// Test Groq connection
export async function testGroqConnection(): Promise<{
  success: boolean;
  provider: 'groq';
  model: string;
  responseTime: number;
  error?: string;
}> {
  const startTime = Date.now();
  
  try {
    if (!validateGroqConfig()) {
      return {
        success: false,
        provider: 'groq',
        model: GROQ_CONFIG.modelId,
        responseTime: 0,
        error: 'Groq configuration is invalid',
      };
    }

    const response = await generateGroqChatCompletion([
      {
        role: 'user',
        content: 'Hello! Please respond with just "OK" to test the connection.',
      },
    ], {
      maxTokens: 10,
      temperature: 0,
    });

    const responseTime = Date.now() - startTime;

    return {
      success: true,
      provider: 'groq',
      model: GROQ_CONFIG.modelId,
      responseTime,
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    return {
      success: false,
      provider: 'groq',
      model: GROQ_CONFIG.modelId,
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Utility function to convert LangChain messages to Groq format
export function convertLangChainMessagesToGroq(messages: any[]): Array<{
  role: 'system' | 'user' | 'assistant';
  content: string;
}> {
  return messages.map(msg => {
    let role: 'system' | 'user' | 'assistant' = 'user';
    
    if (msg._getType) {
      const type = msg._getType();
      switch (type) {
        case 'system':
          role = 'system';
          break;
        case 'human':
          role = 'user';
          break;
        case 'ai':
          role = 'assistant';
          break;
        default:
          role = 'user';
      }
    } else if (msg.role) {
      role = msg.role;
    }

    return {
      role,
      content: msg.content || msg.text || '',
    };
  });
}