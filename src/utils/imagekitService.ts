import ImageKit from 'imagekit';

export interface ImageOptimizationOptions {
  quality?: number;
  format?: 'auto' | 'webp' | 'avif' | 'jpg' | 'png';
  width?: number;
  height?: number;
  aspectRatio?: string;
  focus?: 'auto' | 'face' | 'center';
  background?: string;
  border?: string;
  rotation?: number;
  blur?: number;
  sharpen?: number;
  contrast?: number;
  brightness?: number;
  saturation?: number;
  crop?: 'maintain_ratio' | 'force' | 'at_least' | 'at_max';
  cropMode?: 'resize' | 'extract' | 'pad_resize' | 'pad_extract';
}

export interface AIImageProcessingOptions {
  removeBackground?: boolean;
  autoEnhance?: boolean;
  autoContrast?: boolean;
  unsharpMask?: boolean;
  smartCrop?: boolean;
  objectDetection?: boolean;
  faceDetection?: boolean;
}

export interface ImageUploadResponse {
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl: string;
  height: number;
  width: number;
  size: number;
  filePath: string;
  tags?: string[];
  customMetadata?: Record<string, any>;
}

export interface ImageTransformationResponse {
  url: string;
  thumbnailUrl?: string;
  optimizedUrl?: string;
  transformations: Record<string, any>;
}

export class ImageKitService {
  private imagekit: ImageKit;
  private urlEndpoint: string;
  private publicKey: string;
  private privateKey: string;

  constructor() {
    // These would normally come from environment variables
    this.urlEndpoint = process.env.VITE_IMAGEKIT_URL_ENDPOINT || 'https://ik.imagekit.io/your_imagekit_id';
    this.publicKey = process.env.VITE_IMAGEKIT_PUBLIC_KEY || '';
    this.privateKey = process.env.IMAGEKIT_PRIVATE_KEY || '';

    // Initialize ImageKit instance
    this.imagekit = new ImageKit({
      publicKey: this.publicKey,
      privateKey: this.privateKey,
      urlEndpoint: this.urlEndpoint
    });
  }

  /**
   * Upload image to ImageKit with automatic optimization
   */
  async uploadImage(
    file: File | Buffer | string,
    fileName: string,
    options: {
      folder?: string;
      tags?: string[];
      isPrivateFile?: boolean;
      useUniqueFileName?: boolean;
      responseFields?: string[];
      extensions?: Array<{
        name: string;
        options: Record<string, any>;
      }>;
      customMetadata?: Record<string, unknown>;
    } = {}
  ): Promise<ImageUploadResponse> {
    try {
      // Convert File to Buffer if needed for compatibility
      let uploadFile: string | Buffer = file as string | Buffer;
      if (file instanceof File) {
        const arrayBuffer = await file.arrayBuffer();
        uploadFile = Buffer.from(arrayBuffer);
      }

      const uploadOptions = {
        file: uploadFile,
        fileName: fileName,
        useUniqueFileName: options.useUniqueFileName ?? true,
        tags: options.tags || [],
        folder: options.folder || '/designs',
        isPrivateFile: options.isPrivateFile || false,
        customMetadata: options.customMetadata || {},
        responseFields: options.responseFields || [
          'fileId', 'name', 'url', 'height', 'width', 'size', 'filePath', 'tags', 'customMetadata'
        ]
      };

      const result = await this.imagekit.upload(uploadOptions);

      // Generate thumbnail URL
      const thumbnailUrl = this.generateThumbnail(result.url, {
        width: 200,
        height: 200,
        crop: 'maintain_ratio'
      });

      return {
        fileId: result.fileId,
        name: result.name,
        url: result.url,
        thumbnailUrl,
        height: result.height || 0,
        width: result.width || 0,
        size: result.size,
        filePath: result.filePath,
        tags: result.tags,
        customMetadata: result.customMetadata
      };
    } catch (error) {
      throw new Error(`Image upload failed: ${(error as Error).message}`);
    }
  }

  /**
   * Generate optimized image URL with transformations
   */
  generateOptimizedUrl(
    imagePath: string,
    optimizations: ImageOptimizationOptions = {}
  ): string {
    const transformations: Array<Record<string, any>> = [];

    // Build transformation array
    const transformation: Record<string, any> = {};

    if (optimizations.quality) {
      transformation.quality = optimizations.quality;
    }

    if (optimizations.format) {
      transformation.format = optimizations.format;
    }

    if (optimizations.width || optimizations.height) {
      if (optimizations.width) transformation.width = optimizations.width;
      if (optimizations.height) transformation.height = optimizations.height;
      transformation.crop = optimizations.crop || 'maintain_ratio';
      transformation.cropMode = optimizations.cropMode || 'resize';
    }

    if (optimizations.aspectRatio) {
      transformation.aspectRatio = optimizations.aspectRatio;
    }

    if (optimizations.focus) {
      transformation.focus = optimizations.focus;
    }

    if (optimizations.background) {
      transformation.background = optimizations.background;
    }

    if (optimizations.border) {
      transformation.border = optimizations.border;
    }

    if (optimizations.rotation) {
      transformation.rotation = optimizations.rotation;
    }

    // Image enhancement transformations
    if (optimizations.blur) {
      transformation.blur = optimizations.blur;
    }

    if (optimizations.sharpen) {
      transformation.sharpen = optimizations.sharpen;
    }

    if (optimizations.contrast) {
      transformation.contrast = optimizations.contrast;
    }

    if (optimizations.brightness) {
      transformation.brightness = optimizations.brightness;
    }

    if (optimizations.saturation) {
      transformation.saturation = optimizations.saturation;
    }

    transformations.push(transformation);

    return this.imagekit.url({
      path: imagePath,
      transformation: transformations
    });
  }

  /**
   * Apply AI-powered image processing
   */
  async applyAIProcessing(
    imagePath: string,
    aiOptions: AIImageProcessingOptions = {}
  ): Promise<ImageTransformationResponse> {
    const transformations: Array<Record<string, any>> = [];
    
    // AI-powered transformations
    const aiTransformation: Record<string, unknown> = {};

    if (aiOptions.removeBackground) {
      aiTransformation.background = 'remove';
    }

    if (aiOptions.autoEnhance) {
      aiTransformation.enhance = 'auto';
    }

    if (aiOptions.autoContrast) {
      aiTransformation.contrast = 'auto';
    }

    if (aiOptions.unsharpMask) {
      aiTransformation.unsharpMask = 'auto';
    }

    if (aiOptions.smartCrop) {
      aiTransformation.crop = 'auto';
      aiTransformation.focus = 'auto';
    }

    // Add AI transformation if any AI options are specified
    if (Object.keys(aiTransformation).length > 0) {
      transformations.push(aiTransformation);
    }

    // Generate processed image URL
    const processedUrl = this.imagekit.url({
      path: imagePath,
      transformation: transformations
    });

    // Generate thumbnail of processed image
    const thumbnailUrl = this.imagekit.url({
      path: imagePath,
      transformation: [
        ...transformations,
        {
          width: 200,
          height: 200,
          crop: 'maintain_ratio'
        }
      ]
    });

    // Generate optimized version for web
    const optimizedUrl = this.imagekit.url({
      path: imagePath,
      transformation: [
        ...transformations,
        {
          format: 'auto',
          quality: 85
        }
      ]
    });

    return {
      url: processedUrl,
      thumbnailUrl,
      optimizedUrl,
      transformations: transformations.reduce((acc, t) => ({ ...acc, ...t }), {})
    };
  }

  /**
   * Generate thumbnail URL
   */
  generateThumbnail(
    imagePath: string,
    options: {
      width?: number;
      height?: number;
      crop?: string;
      quality?: number;
    } = {}
  ): string {
    return this.imagekit.url({
      path: imagePath,
      transformation: [{
        width: options.width || 200,
        height: options.height || 200,
        crop: options.crop || 'maintain_ratio',
        quality: options.quality || 80,
        format: 'auto'
      }]
    });
  }

  /**
   * Remove background from image using AI
   */
  async removeBackground(imagePath: string): Promise<string> {
    return this.imagekit.url({
      path: imagePath,
      transformation: [{
        background: 'remove'
      }]
    });
  }

  /**
   * Auto-enhance image quality
   */
  async autoEnhance(imagePath: string): Promise<string> {
    return this.imagekit.url({
      path: imagePath,
      transformation: [{
        enhance: 'auto',
        unsharpMask: 'auto',
        contrast: 'auto'
      }]
    });
  }

  /**
   * Resize image for different use cases
   */
  generateResponsiveImages(
    imagePath: string,
    sizes: Array<{ name: string; width: number; height?: number }>
  ): Record<string, string> {
    const responsiveUrls: Record<string, string> = {};

    sizes.forEach(size => {
      responsiveUrls[size.name] = this.imagekit.url({
        path: imagePath,
        transformation: [{
          width: size.width,
          height: size.height,
          crop: 'maintain_ratio',
          format: 'auto',
          quality: 85
        }]
      });
    });

    return responsiveUrls;
  }

  /**
   * Generate print-ready image URL
   */
  generatePrintReadyUrl(
    imagePath: string,
    options: {
      dpi?: number;
      width?: number;
      height?: number;
      format?: 'jpg' | 'png' | 'pdf';
    } = {}
  ): string {
    const dpi = options.dpi || 300;
    const scaleFactor = dpi / 72; // 72 DPI is web standard

    return this.imagekit.url({
      path: imagePath,
      transformation: [{
        width: options.width ? Math.round(options.width * scaleFactor) : undefined,
        height: options.height ? Math.round(options.height * scaleFactor) : undefined,
        dpi: dpi,
        quality: 100,
        format: options.format || 'jpg',
        crop: 'force'
      }]
    });
  }

  /**
   * Generate image variations for A/B testing
   */
  generateImageVariations(
    imagePath: string,
    variations: Array<{
      name: string;
      transformations: ImageOptimizationOptions;
    }>
  ): Record<string, string> {
    const variationUrls: Record<string, string> = {};

    variations.forEach(variation => {
      variationUrls[variation.name] = this.generateOptimizedUrl(
        imagePath,
        variation.transformations
      );
    });

    return variationUrls;
  }

  /**
   * Get image metadata and analysis
   */
  async getImageMetadata(fileId: string): Promise<{
    fileId: string;
    name: string;
    size: number;
    width: number;
    height: number;
    format: string;
    hasAlpha: boolean;
    colorSpace: string;
    quality?: number;
    exif?: Record<string, any>;
  }> {
    try {
      const details = await this.imagekit.getFileDetails(fileId);
      
      return {
        fileId: details.fileId,
        name: details.name,
        size: details.size,
        width: details.width || 0,
        height: details.height || 0,
        format: details.fileType,
        hasAlpha: details.hasAlpha || false,
        colorSpace: 'sRGB',
        quality: undefined,
        exif: undefined
      };
    } catch (error) {
      throw new Error(`Failed to get image metadata: ${(error as Error).message}`);
    }
  }

  /**
   * Delete image from ImageKit
   */
  async deleteImage(fileId: string): Promise<boolean> {
    try {
      await this.imagekit.deleteFile(fileId);
      return true;
    } catch (error) {
      console.error('Failed to delete image:', error);
      return false;
    }
  }

  /**
   * Search images by tags or metadata
   */
  async searchImages(
    searchQuery: {
      tags?: string[];
      name?: string;
      folder?: string;
      fileType?: string;
      limit?: number;
    } = {}
  ): Promise<ImageUploadResponse[]> {
    try {
      const searchOptions: Record<string, unknown> = {
        limit: searchQuery.limit || 50
      };

      if (searchQuery.tags && searchQuery.tags.length > 0) {
        searchOptions.tags = searchQuery.tags.join(',');
      }

      if (searchQuery.name) {
        searchOptions.name = searchQuery.name;
      }

      if (searchQuery.folder) {
        searchOptions.path = searchQuery.folder;
      }

      if (searchQuery.fileType) {
        searchOptions.fileType = searchQuery.fileType;
      }

      const results = await this.imagekit.listFiles(searchOptions);
      
      return results.filter(file => 'fileId' in file).map(file => ({
        fileId: (file as { fileId: string }).fileId,
        name: (file as { name: string }).name,
        url: (file as { url: string }).url,
        thumbnailUrl: this.generateThumbnail((file as { filePath: string }).filePath),
        height: (file as { height: number }).height || 0,
        width: (file as { width: number }).width || 0,
        size: (file as { size: number }).size,
        filePath: (file as { filePath: string }).filePath,
        tags: (file as { tags: string[] }).tags,
        customMetadata: (file as { customMetadata: Record<string, unknown> }).customMetadata
      }));
    } catch (error) {
      throw new Error(`Image search failed: ${(error as Error).message}`);
    }
  }

  /**
   * Batch process multiple images
   */
  async batchProcess(
    imageIds: string[],
    transformations: ImageOptimizationOptions,
    aiOptions?: AIImageProcessingOptions
  ): Promise<Array<{
    fileId: string;
    url: string;
    thumbnailUrl: string;
    error?: string;
  }>> {
    const results = [];

    for (const fileId of imageIds) {
      try {
        const fileDetails = await this.imagekit.getFileDetails(fileId);
        
        // Apply transformations
        const optimizedUrl = this.generateOptimizedUrl(fileDetails.filePath, transformations);
        
        // Apply AI processing if specified
        let processedUrl = optimizedUrl;
        if (aiOptions) {
          const aiResult = await this.applyAIProcessing(fileDetails.filePath, aiOptions);
          processedUrl = aiResult.url;
        }

        const thumbnailUrl = this.generateThumbnail(fileDetails.filePath);

        results.push({
          fileId,
          url: processedUrl,
          thumbnailUrl
        });
      } catch (error) {
        results.push({
          fileId,
          url: '',
          thumbnailUrl: '',
          error: error.message
        });
      }
    }

    return results;
  }
}
