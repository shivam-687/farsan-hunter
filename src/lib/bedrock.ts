import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient } from '@aws-sdk/client-bedrock';

// AWS Bedrock Runtime Client for model invocations
export const bedrockRuntimeClient = new BedrockRuntimeClient({
  region: process.env.AWS_BEDROCK_REGION || process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

// AWS Bedrock Client for model management
export const bedrockClient = new BedrockClient({
  region: process.env.AWS_BEDROCK_REGION || process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

// Model configuration
export const BEDROCK_CONFIG = {
  modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-5-sonnet-20241022-v2:0',
  embeddingModelId: process.env.BEDROCK_EMBEDDING_MODEL_ID || 'amazon.titan-embed-text-v2:0',
  region: process.env.AWS_BEDROCK_REGION || process.env.AWS_REGION || 'us-east-1',
  maxTokens: 4096,
  temperature: 0.7,
} as const;

// Validate AWS configuration
export function validateAWSConfig(): boolean {
  const requiredEnvVars = [
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
  ];

  return requiredEnvVars.every(envVar => {
    const value = process.env[envVar];
    if (!value) {
      console.error(`Missing required environment variable: ${envVar}`);
      return false;
    }
    return true;
  });
}