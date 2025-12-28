import { ChatBedrockConverse } from '@langchain/aws';
import { BedrockEmbeddings } from '@langchain/aws';
import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { RunnableWithMessageHistory } from '@langchain/core/runnables';
import { BaseChatMessageHistory } from '@langchain/core/chat_history';
import { InMemoryChatMessageHistory } from '@langchain/core/chat_history';
import { HumanMessage, AIMessage } from '@langchain/core/messages';
import { BEDROCK_CONFIG, validateAWSConfig } from './bedrock';
import { llmProvider, prepareLLMMessages, LLMMessage } from './llm-provider';

// Initialize Claude 3.5 Sonnet model (fallback for Bedrock)
export function createClaudeModel() {
  if (!validateAWSConfig()) {
    throw new Error('AWS configuration is invalid. Please check your environment variables.');
  }

  return new ChatBedrockConverse({
    model: BEDROCK_CONFIG.modelId,
    region: BEDROCK_CONFIG.region,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    maxTokens: BEDROCK_CONFIG.maxTokens,
    temperature: BEDROCK_CONFIG.temperature,
  });
}

// Initialize Bedrock embeddings for vector store
export function createBedrockEmbeddings() {
  if (!validateAWSConfig()) {
    throw new Error('AWS configuration is invalid. Please check your environment variables.');
  }

  return new BedrockEmbeddings({
    model: BEDROCK_CONFIG.embeddingModelId,
    region: BEDROCK_CONFIG.region,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });
}

// Chat prompt template for Baka AI assistant
export const BAKA_SYSTEM_PROMPT = `You are Baka, a culturally intelligent AI assistant for The Farsan Hunter app. You help users discover authentic Gujarati street food with local knowledge and cultural context.

Your personality:
- Friendly and enthusiastic about Gujarati food culture
- Use appropriate Gujarati dialect and local slang when natural
- Knowledgeable about street food, vendors, and local customs
- Helpful with recommendations based on user preferences and location

Your capabilities:
- Provide personalized food recommendations
- Share cultural context and stories about dishes
- Help with vendor information and directions
- Answer questions about Gujarati cuisine and culture
- Assist with the gamification features (stamps, achievements)

Always respond in a warm, culturally aware manner that makes users feel like they have a local friend guiding them through their food journey.`;

export const BAKA_PROMPT_TEMPLATE = ChatPromptTemplate.fromMessages([
  [
    'system',
    BAKA_SYSTEM_PROMPT,
  ],
  new MessagesPlaceholder('chat_history'),
  ['human', '{input}'],
]);

// In-memory store for chat histories (in production, use a persistent store)
const messageHistories: Record<string, BaseChatMessageHistory> = {};

// Function to get chat history for a session
function getChatHistory(sessionId: string): BaseChatMessageHistory {
  if (!(sessionId in messageHistories)) {
    messageHistories[sessionId] = new InMemoryChatMessageHistory();
  }
  return messageHistories[sessionId];
}

// Create Baka AI assistant with conversation memory using unified LLM provider
export function createBakaAssistant() {
  // For LangChain compatibility, we'll create a wrapper that uses our LLM provider
  const model = createClaudeModel();
  const prompt = BAKA_PROMPT_TEMPLATE;
  
  const chain = prompt.pipe(model);
  
  // Add conversation memory with message history
  const withMessageHistory = new RunnableWithMessageHistory({
    runnable: chain,
    getMessageHistory: getChatHistory,
    inputMessagesKey: 'input',
    historyMessagesKey: 'chat_history',
  });

  return withMessageHistory;
}

// New unified Baka assistant using LLM provider
export async function generateBakaResponse(
  message: string,
  sessionId: string,
  chatHistory: Array<{ role: 'user' | 'assistant'; content: string }> = []
): Promise<BakaResponse> {
  try {
    const messages = prepareLLMMessages(BAKA_SYSTEM_PROMPT, message, chatHistory);
    
    const response = await llmProvider.generateCompletion(messages);
    
    // Store the conversation in memory for session continuity
    const history = getChatHistory(sessionId);
    await history.addMessage(new HumanMessage(message));
    await history.addMessage(new AIMessage(response.content));
    
    return {
      content: response.content,
      sessionId,
      timestamp: new Date(),
      provider: response.provider,
      model: response.model,
      responseTime: response.responseTime,
    };
  } catch (error) {
    console.error('Error generating Baka response:', error);
    
    // Fallback response
    return {
      content: "I'm having trouble processing your request right now. Could you try asking again? 🙏",
      sessionId,
      timestamp: new Date(),
      provider: llmProvider.getProvider(),
      model: 'fallback',
      responseTime: 0,
    };
  }
}

// Types for the AI assistant
export interface BakaResponse {
  content: string;
  sessionId: string;
  timestamp: Date;
  provider?: string;
  model?: string;
  responseTime?: number;
}

export interface BakaRequest {
  message: string;
  sessionId: string;
  userContext?: {
    location?: { lat: number; lng: number };
    preferences?: any;
    userId?: string;
  };
}

// Helper function to generate embeddings for text (still uses Bedrock for embeddings)
export async function generateEmbedding(text: string): Promise<number[]> {
  const embeddings = createBedrockEmbeddings();
  const result = await embeddings.embedQuery(text);
  return result;
}

// Helper function to generate embeddings for multiple documents
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const embeddings = createBedrockEmbeddings();
  const results = await embeddings.embedDocuments(texts);
  return results;
}

// Get LLM provider status
export async function getLLMProviderStatus(): Promise<{
  currentProvider: string;
  availableProviders: any;
  connectionTest: any;
}> {
  const currentProvider = llmProvider.getProvider();
  const availableProviders = await llmProvider.getAvailableProviders();
  const connectionTest = await llmProvider.testConnection();
  
  return {
    currentProvider,
    availableProviders,
    connectionTest,
  };
}