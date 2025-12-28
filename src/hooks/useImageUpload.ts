import { useState, useCallback } from 'react';
import { validateImageFile } from '@/lib/s3';

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface UploadResult {
  success: boolean;
  publicUrl?: string;
  key?: string;
  error?: string;
}

export interface UseImageUploadReturn {
  uploading: boolean;
  progress: UploadProgress | null;
  uploadImage: (file: File) => Promise<UploadResult>;
  reset: () => void;
}

export function useImageUpload(): UseImageUploadReturn {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);

  const uploadImage = useCallback(async (file: File): Promise<UploadResult> => {
    // Validate file first
    const validation = validateImageFile(file);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.error,
      };
    }

    setUploading(true);
    setProgress({ loaded: 0, total: file.size, percentage: 0 });

    try {
      // Step 1: Get presigned URL
      const presignedResponse = await fetch('/api/upload/presigned-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
        }),
      });

      if (!presignedResponse.ok) {
        const errorData = await presignedResponse.json();
        throw new Error(errorData.error || 'Failed to get upload URL');
      }

      const { data } = await presignedResponse.json();
      const { uploadUrl, publicUrl, key } = data;

      // Step 2: Upload file to S3
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload file to S3');
      }

      // Update progress to 100%
      setProgress({ loaded: file.size, total: file.size, percentage: 100 });

      return {
        success: true,
        publicUrl,
        key,
      };

    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    } finally {
      setUploading(false);
      // Clear progress after a short delay
      setTimeout(() => setProgress(null), 1000);
    }
  }, []);

  const reset = useCallback(() => {
    setUploading(false);
    setProgress(null);
  }, []);

  return {
    uploading,
    progress,
    uploadImage,
    reset,
  };
}