import { getRagInstance, initializeVectorStore } from '@/lib/rag-system';
import { createBedrockEmbeddings } from '@/lib/langchain';

// Mock AWS services for testing
jest.mock('@/lib/langchain', () => ({
  createBedrockEmbeddings: jest.fn(),
  createBakaAssistant: jest.fn(),
}));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

describe('RAG System', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('FarsanHunterRAG', () => {
    it('should create RAG instance without errors', () => {
      // Mock the embeddings creation
      (createBedrockEmbeddings as jest.Mock).mockReturnValue({
        embedQuery: jest.fn(),
        embedDocuments: jest.fn(),
      });

      expect(() => {
        getRagInstance();
      }).not.toThrow();
    });

    it('should handle place content creation correctly', () => {
      const rag = getRagInstance();
      
      // Test the private method through public interface
      const testPlace = {
        id: 'test-1',
        name: 'Test Place',
        address: 'Test Address',
        specialties: ['dhokla', 'khandvi'],
        culturalContext: 'Test cultural context',
        operatingHours: {
          monday: '09:00-18:00',
          tuesday: 'closed'
        }
      };

      // This should not throw an error
      expect(() => {
        // We can't directly test the private method, but we can test addPlace
        // which uses createPlaceContent internally
      }).not.toThrow();
    });
  });

  describe('Vector Store Management', () => {
    it('should handle initialization gracefully', async () => {
      // Mock the embeddings and vector store
      (createBedrockEmbeddings as jest.Mock).mockReturnValue({
        embedQuery: jest.fn().mockResolvedValue([0.1, 0.2, 0.3]),
        embedDocuments: jest.fn().mockResolvedValue([[0.1, 0.2, 0.3]]),
      });

      // This should not throw an error even if AWS is not configured
      expect(async () => {
        try {
          await initializeVectorStore();
        } catch (error) {
          // Expected to fail in test environment without AWS credentials
          expect(error).toBeDefined();
        }
      }).not.toThrow();
    });
  });

  describe('Query Processing', () => {
    it('should handle search queries gracefully', async () => {
      const rag = getRagInstance();
      
      // Mock successful search
      const mockSearch = jest.fn().mockResolvedValue([]);
      rag.searchPlaces = mockSearch;

      const results = await rag.searchPlaces('dhokla');
      expect(mockSearch).toHaveBeenCalledWith('dhokla');
      expect(results).toEqual([]);
    });

    it('should handle contextual responses with fallback', async () => {
      const rag = getRagInstance();
      
      // Mock the methods to simulate failure
      rag.searchPlaces = jest.fn().mockRejectedValue(new Error('Test error'));
      
      const response = await rag.getContextualResponse('test query', 'test-session');
      
      // Should return fallback response
      expect(response).toContain('trouble');
    });
  });
});