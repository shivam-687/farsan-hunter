-- Update embedding dimensions for Amazon Titan (1024 dimensions)
-- Drop existing vector index
DROP INDEX IF EXISTS idx_place_embeddings_vector;

-- Alter the embedding column to use 1024 dimensions (Amazon Titan)
ALTER TABLE place_embeddings ALTER COLUMN embedding TYPE VECTOR(1024);

-- Recreate vector index with new dimensions
CREATE INDEX idx_place_embeddings_vector 
ON place_embeddings USING ivfflat (embedding vector_cosine_ops) 
WITH (lists = 100);

-- Update the search function for new dimensions
CREATE OR REPLACE FUNCTION search_places_by_embedding(
  query_embedding VECTOR(1024),
  match_threshold FLOAT DEFAULT 0.8,
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  place_id UUID,
  content TEXT,
  embedding VECTOR(1024),
  metadata JSONB,
  similarity FLOAT,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $
BEGIN
  RETURN QUERY
  SELECT 
    pe.id,
    pe.place_id,
    pe.content,
    pe.embedding,
    pe.metadata,
    1 - (pe.embedding <=> query_embedding) as similarity,
    pe.created_at
  FROM place_embeddings pe
  WHERE 1 - (pe.embedding <=> query_embedding) > match_threshold
  ORDER BY pe.embedding <=> query_embedding ASC
  LIMIT match_count;
END;
$;

-- Create function for LangChain compatibility
CREATE OR REPLACE FUNCTION match_place_embeddings(
  query_embedding VECTOR(1024),
  match_threshold FLOAT DEFAULT 0.8,
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $
BEGIN
  RETURN QUERY
  SELECT 
    pe.id,
    pe.content,
    pe.metadata,
    1 - (pe.embedding <=> query_embedding) as similarity
  FROM place_embeddings pe
  WHERE 1 - (pe.embedding <=> query_embedding) > match_threshold
  ORDER BY pe.embedding <=> query_embedding ASC
  LIMIT match_count;
END;
$;