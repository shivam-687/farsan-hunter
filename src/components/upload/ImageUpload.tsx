'use client';

import React, { useRef, useState } from 'react';
import { useImageUpload, UploadResult } from '@/hooks/useImageUpload';

interface ImageUploadProps {
  onUploadComplete?: (result: UploadResult) => void;
  onUploadStart?: () => void;
  className?: string;
  accept?: string;
  maxSize?: number;
  placeholder?: string;
  disabled?: boolean;
}

export function ImageUpload({
  onUploadComplete,
  onUploadStart,
  className = '',
  accept = 'image/jpeg,image/jpg,image/png,image/webp',
  placeholder = 'Click to upload or drag and drop',
  disabled = false,
}: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { uploading, progress, uploadImage, reset } = useImageUpload();

  const handleFileSelect = async (file: File) => {
    setError(null);
    
    // Create preview
    const previewUrl = URL.createObjectURL(file);
    setPreview(previewUrl);

    if (onUploadStart) {
      onUploadStart();
    }

    // Upload file
    const result = await uploadImage(file);
    
    if (result.success) {
      if (onUploadComplete) {
        onUploadComplete(result);
      }
    } else {
      setError(result.error || 'Upload failed');
      setPreview(null);
    }

    // Clean up preview URL
    URL.revokeObjectURL(previewUrl);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (disabled || uploading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleClick = () => {
    if (disabled || uploading) return;
    fileInputRef.current?.click();
  };

  const handleReset = () => {
    setPreview(null);
    setError(null);
    reset();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`relative ${className}`}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled || uploading}
      />

      {/* Upload area */}
      <div
        onClick={handleClick}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
          transition-all duration-200 ease-in-out
          ${dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          ${disabled || uploading ? 'opacity-50 cursor-not-allowed' : ''}
          ${error ? 'border-red-300 bg-red-50' : ''}
        `}
      >
        {preview ? (
          <div className="space-y-4">
            <img
              src={preview}
              alt="Preview"
              className="max-w-full max-h-48 mx-auto rounded-lg object-cover"
            />
            {!uploading && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleReset();
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
              >
                Remove
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-4xl text-gray-400">📷</div>
            <p className="text-gray-600">{placeholder}</p>
            <p className="text-xs text-gray-500">
              Supports: JPEG, PNG, WebP (max 10MB)
            </p>
          </div>
        )}

        {/* Upload progress */}
        {uploading && progress && (
          <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center rounded-lg">
            <div className="text-center space-y-2">
              <div className="text-sm text-gray-600">Uploading...</div>
              <div className="w-32 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <div className="text-xs text-gray-500">
                {progress.percentage.toFixed(0)}%
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded">
          {error}
        </div>
      )}
    </div>
  );
}