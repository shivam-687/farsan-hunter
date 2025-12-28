import { InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { bedrockRuntimeClient, BEDROCK_CONFIG } from './bedrock';

export interface FoodVerificationRequest {
  imageUrl: string;
  dishName: string;
  vendorName: string;
  userId: string;
}

export interface FoodVerificationResult {
  isVerified: boolean;
  confidence: number;
  reasoning: string;
  detectedFood?: string;
  personPresent: boolean;
  suggestions?: string[];
}

/**
 * Verify if an image contains a person eating the specified food
 */
export async function verifyFoodImage(request: FoodVerificationRequest): Promise<FoodVerificationResult> {
  try {
    // Fetch the image to convert to base64
    const imageResponse = await fetch(request.imageUrl);
    if (!imageResponse.ok) {
      throw new Error('Failed to fetch image');
    }

    const imageBuffer = await imageResponse.arrayBuffer();
    const imageBase64 = Buffer.from(imageBuffer).toString('base64');
    
    // Get the image content type
    const contentType = imageResponse.headers.get('content-type') || 'image/jpeg';

    // Create the prompt for Claude 3.5 Sonnet
    const prompt = createFoodVerificationPrompt(request.dishName, request.vendorName);

    // Prepare the message for Claude
    const message = {
      role: 'user',
      content: [
        {
          type: 'text',
          text: prompt
        },
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: contentType,
            data: imageBase64
          }
        }
      ]
    };

    // Invoke Claude 3.5 Sonnet
    const command = new InvokeModelCommand({
      modelId: BEDROCK_CONFIG.modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 1000,
        temperature: 0.1, // Low temperature for consistent verification
        messages: [message]
      })
    });

    const response = await bedrockRuntimeClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    if (!responseBody.content || !responseBody.content[0]) {
      throw new Error('Invalid response from Claude');
    }

    const analysisText = responseBody.content[0].text;
    
    // Parse the structured response
    const result = parseVerificationResponse(analysisText);
    
    return result;

  } catch (error) {
    console.error('Error in food verification:', error);
    throw new Error('Failed to verify food image');
  }
}

/**
 * Create a detailed prompt for food verification
 */
function createFoodVerificationPrompt(dishName: string, vendorName: string): string {
  return `You are an AI assistant helping verify food experiences for a Gujarati street food app called "Farsan Hunter". 

Your task is to analyze this image and determine if it shows a person eating or about to eat "${dishName}" from "${vendorName}".

Please analyze the image and provide a JSON response with the following structure:
{
  "isVerified": boolean,
  "confidence": number (0-100),
  "reasoning": "detailed explanation of your analysis",
  "detectedFood": "what food you can see in the image",
  "personPresent": boolean,
  "suggestions": ["array of suggestions if verification fails"]
}

Verification criteria:
1. A person must be clearly visible in the image
2. The food item should match or be very similar to "${dishName}"
3. The person should appear to be eating, holding, or about to eat the food
4. The food should look like authentic Gujarati street food
5. The setting should be consistent with a street food vendor experience

For "${dishName}", consider these characteristics:
- If it's vadapav: look for a bread bun with potato filling, often served with chutneys
- If it's dhokla: look for spongy, yellowish steamed cake pieces
- If it's khandvi: look for thin, rolled yellow sheets
- If it's fafda: look for crispy, golden fried strips
- If it's thepla: look for flatbread, often rolled or folded
- If it's dabeli: look for a spiced potato mixture in a bun with pomegranate seeds

Be strict but fair in your verification. If the image is unclear, blurry, or doesn't clearly show the person with the food, mark it as not verified and provide helpful suggestions.

Respond only with the JSON object, no additional text.`;
}

/**
 * Parse the Claude response into a structured result
 */
function parseVerificationResponse(responseText: string): FoodVerificationResult {
  try {
    // Try to extract JSON from the response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    
    return {
      isVerified: Boolean(parsed.isVerified),
      confidence: Math.max(0, Math.min(100, Number(parsed.confidence) || 0)),
      reasoning: String(parsed.reasoning || 'No reasoning provided'),
      detectedFood: parsed.detectedFood ? String(parsed.detectedFood) : undefined,
      personPresent: Boolean(parsed.personPresent),
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.map(String) : undefined
    };
  } catch (error) {
    console.error('Error parsing verification response:', error);
    
    // Fallback: try to determine verification from text
    const text = responseText.toLowerCase();
    const isVerified = text.includes('verified') || text.includes('confirmed');
    
    return {
      isVerified: false,
      confidence: 0,
      reasoning: 'Failed to parse AI response. Please try again.',
      personPresent: text.includes('person') || text.includes('user'),
      suggestions: ['Please retake the photo with better lighting and clearer view of both you and the food']
    };
  }
}

/**
 * Generate a verification message for the user
 */
export function generateVerificationMessage(result: FoodVerificationResult, dishName: string): string {
  if (result.isVerified) {
    return `Great! We've verified that you're enjoying ${dishName}. ${result.reasoning}`;
  } else {
    let message = `We couldn't verify your ${dishName} experience. ${result.reasoning}`;
    
    if (result.suggestions && result.suggestions.length > 0) {
      message += '\n\nSuggestions:\n' + result.suggestions.map(s => `• ${s}`).join('\n');
    }
    
    return message;
  }
}