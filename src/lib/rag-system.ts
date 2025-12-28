import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
import { Document } from '@langchain/core/documents';
import { createBedrockEmbeddings, createBakaAssistant } from './langchain';
import { supabase } from './supabase';
import { serperService, VendorStatus } from './serper-service';

/**
 * RAG System for The Farsan Hunter
 * Implements Context-Aware Retrieval Augmented Generation
 */
export class FarsanHunterRAG {
  private vectorStore: SupabaseVectorStore;
  private embeddings: any;
  private assistant: any;

  constructor() {
    this.embeddings = createBedrockEmbeddings();
    this.assistant = createBakaAssistant();
    
    // Initialize Supabase vector store
    this.vectorStore = new SupabaseVectorStore(this.embeddings, {
      client: supabase(),
      tableName: 'place_embeddings',
      queryName: 'match_place_embeddings',
    });
  }

  /**
   * Add documents to the vector store
   */
  async addDocuments(documents: Document[]): Promise<void> {
    try {
      await this.vectorStore.addDocuments(documents);
    } catch (error) {
      console.error('Error adding documents to vector store:', error);
      throw error;
    }
  }

  /**
   * Add a place and its context to the vector store
   */
  async addPlace(place: {
    id: string;
    name: string;
    address: string;
    specialties: string[];
    culturalContext: string;
    operatingHours: any;
  }): Promise<void> {
    // Create comprehensive content for embedding
    const content = this.createPlaceContent(place);
    
    const document = new Document({
      pageContent: content,
      metadata: {
        place_id: place.id,
        name: place.name,
        address: place.address,
        specialties: place.specialties,
        type: 'place',
      },
    });

    await this.addDocuments([document]);
  }

  /**
   * Search for relevant places based on query
   */
  async searchPlaces(
    query: string,
    options: {
      k?: number;
      filter?: Record<string, any>;
      location?: { lat: number; lng: number };
    } = {}
  ): Promise<Document[]> {
    const { k = 5, filter } = options;

    try {
      const results = await this.vectorStore.similaritySearch(query, k, filter);
      return results;
    } catch (error) {
      console.error('Error searching places:', error);
      throw error;
    }
  }

  /**
   * Get contextual response using RAG with real-time data integration
   */
  async getContextualResponse(
    query: string,
    sessionId: string,
    options: {
      userLocation?: { lat: number; lng: number };
      userPreferences?: any;
      userId?: string;
    } = {}
  ): Promise<string> {
    try {
      // 1. Retrieve relevant context from vector store
      const relevantDocs = await this.searchPlaces(query, {
        k: 3,
        location: options.userLocation,
      });

      // 2. Check if query is asking for real-time vendor information
      const realTimeData = await this.getRealTimeVendorData(query, relevantDocs);

      // 3. Prepare context for the AI assistant
      const context = this.prepareContext(relevantDocs, options, realTimeData);
      
      // 4. Create enhanced query with context
      const enhancedQuery = this.createEnhancedQuery(query, context, options);

      // 5. Get response from Baka assistant
      const response = await this.assistant.invoke(
        { input: enhancedQuery },
        { configurable: { sessionId } }
      );

      return response.content as string;

    } catch (error) {
      console.error('Error getting contextual response:', error);
      
      // Fallback response
      return "I'm having trouble accessing my knowledge base right now. Could you try asking again? 🙏";
    }
  }

  /**
   * Get real-time vendor data when relevant to the query
   */
  private async getRealTimeVendorData(query: string, relevantDocs: Document[]): Promise<VendorStatus[]> {
    // Check if query is asking for status, hours, or current information
    const statusKeywords = ['open', 'closed', 'hours', 'timing', 'status', 'available', 'now', 'current'];
    const isStatusQuery = statusKeywords.some(keyword => 
      query.toLowerCase().includes(keyword)
    );

    if (!isStatusQuery || relevantDocs.length === 0) {
      return [];
    }

    const realTimeData: VendorStatus[] = [];

    // Get real-time data for relevant vendors
    for (const doc of relevantDocs.slice(0, 2)) { // Limit to 2 vendors to avoid API overuse
      const vendorName = doc.metadata.name;
      const vendorAddress = doc.metadata.address;

      if (vendorName) {
        try {
          const status = await serperService.getVendorStatus({
            name: vendorName,
            address: vendorAddress,
          });
          realTimeData.push(status);
        } catch (error) {
          console.error(`Failed to get real-time data for ${vendorName}:`, error);
        }
      }
    }

    return realTimeData;
  }

  /**
   * Create comprehensive content for a place
   */
  private createPlaceContent(place: {
    name: string;
    address: string;
    specialties: string[];
    culturalContext: string;
    operatingHours: any;
  }): string {
    const specialtiesText = place.specialties.join(', ');
    const hoursText = this.formatOperatingHours(place.operatingHours);
    
    return `
Place: ${place.name}
Location: ${place.address}
Specialties: ${specialtiesText}
Operating Hours: ${hoursText}
Cultural Context: ${place.culturalContext}

This place is known for authentic Gujarati street food, particularly ${specialtiesText}. ${place.culturalContext}
    `.trim();
  }

  /**
   * Prepare context from retrieved documents with real-time data
   */
  private prepareContext(
    docs: Document[],
    options: {
      userLocation?: { lat: number; lng: number };
      userPreferences?: any;
    },
    realTimeData: VendorStatus[] = []
  ): string {
    if (docs.length === 0) {
      return 'No specific places found in the knowledge base for this query.';
    }

    const contextParts = [
      'Relevant places and information:',
      ...docs.map((doc, index) => `${index + 1}. ${doc.pageContent}`),
    ];

    // Add real-time data if available
    if (realTimeData.length > 0) {
      contextParts.push('\nReal-time vendor status:');
      realTimeData.forEach((status, index) => {
        const statusText = `${index + 1}. ${status.name}:
- Currently ${status.isOpen ? 'OPEN' : 'CLOSED'}
- Hours: ${Object.entries(status.hours).map(([day, time]) => `${day}: ${time}`).join(', ') || 'Not available'}
- Phone: ${status.phoneNumber || 'Not available'}
- Rating: ${status.rating ? `${status.rating}/5` : 'Not available'}
- Last updated: ${status.lastUpdated.toLocaleString()}
- Data source: ${status.source}`;
        
        contextParts.push(statusText);
      });
    }

    if (options.userLocation) {
      contextParts.push(
        `\nUser is currently at coordinates: ${options.userLocation.lat}, ${options.userLocation.lng}`
      );
    }

    if (options.userPreferences) {
      contextParts.push(
        `\nUser preferences: ${JSON.stringify(options.userPreferences)}`
      );
    }

    return contextParts.join('\n\n');
  }

  /**
   * Create enhanced query with context and real-time data
   */
  private createEnhancedQuery(
    originalQuery: string,
    context: string,
    options: {
      userLocation?: { lat: number; lng: number };
      userPreferences?: any;
      userId?: string;
    }
  ): string {
    return `
Context from knowledge base and real-time data:
${context}

User query: ${originalQuery}

Please provide a helpful response based on the context above. If real-time vendor status is available, prioritize that information over cached data. When recommending places, consider the user's location and preferences. Use Gujarati cultural knowledge and local dialect when appropriate. If a vendor is currently closed, mention alternative options or suggest when to visit.
    `.trim();
  }

  /**
   * Format operating hours for display
   */
  private formatOperatingHours(hours: any): string {
    if (!hours || typeof hours !== 'object') {
      return 'Hours not available';
    }

    const dayOrder = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const formattedHours = dayOrder
      .map(day => {
        const time = hours[day];
        if (!time) return null;
        if (time === 'closed') return `${day}: Closed`;
        return `${day}: ${time}`;
      })
      .filter(Boolean)
      .join(', ');

    return formattedHours || 'Hours not available';
  }
}

/**
 * Utility functions for RAG system
 */

/**
 * Initialize the vector store with sample data
 */
export async function initializeVectorStore(): Promise<void> {
  const rag = new FarsanHunterRAG();
  
  // Sample places data (this would typically come from your database)
  const samplePlaces = [
    {
      id: '1',
      name: 'Manek Chowk Food Market',
      address: 'Manek Chowk, Ahmedabad, Gujarat 380001',
      specialties: ['dhokla', 'khandvi', 'fafda', 'jalebi', 'pav bhaji'],
      culturalContext: 'Famous night food market in the heart of Ahmedabad, known for authentic Gujarati street food and vibrant atmosphere.',
      operatingHours: {
        monday: '18:00-02:00',
        tuesday: '18:00-02:00',
        wednesday: '18:00-02:00',
        thursday: '18:00-02:00',
        friday: '18:00-02:00',
        saturday: '18:00-02:00',
        sunday: '18:00-02:00'
      }
    },
    {
      id: '2',
      name: 'Law Garden Night Market',
      address: 'Law Garden, Ahmedabad, Gujarat 380006',
      specialties: ['khaman', 'dabeli', 'bhel puri', 'sev puri', 'kulfi'],
      culturalContext: 'Popular evening food market near Law Garden, perfect for families and known for hygienic street food preparation.',
      operatingHours: {
        monday: '19:00-23:00',
        tuesday: '19:00-23:00',
        wednesday: '19:00-23:00',
        thursday: '19:00-23:00',
        friday: '19:00-23:00',
        saturday: '19:00-23:00',
        sunday: '19:00-23:00'
      }
    }
  ];

  // Add sample places to vector store
  for (const place of samplePlaces) {
    await rag.addPlace(place);
  }

  console.log('Vector store initialized with sample data');
}

/**
 * Create a singleton instance of the RAG system
 */
let ragInstance: FarsanHunterRAG | null = null;

export function getRagInstance(): FarsanHunterRAG {
  if (!ragInstance) {
    ragInstance = new FarsanHunterRAG();
  }
  return ragInstance;
}

/**
 * Types for RAG system
 */
export interface RAGQuery {
  query: string;
  sessionId: string;
  userLocation?: { lat: number; lng: number };
  userPreferences?: any;
  userId?: string;
}

export interface RAGResponse {
  response: string;
  sources: Document[];
  sessionId: string;
  timestamp: Date;
}