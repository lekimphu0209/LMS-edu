import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdirSync, writeFileSync, readFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import { FileStorage, UploadResult } from './file-storage.interface';

/**
 * Lưu trữ file qua Cloudflare R2/S3 khi có cấu hình S3_ENDPOINT (production).
 * Dev local không cấu hình → fallback ghi ra thư mục uploads/ trong apps/api;
 * read() chỉ hoạt động ở chế độ local để controller stream file về client.
 */
@Injectable()
export class R2FileStorageService implements FileStorage {
  private readonly logger = new Logger(R2FileStorageService.name);
  private readonly endpoint: string;
  private readonly bucket: string;
  private readonly accessKey: string;
  private readonly secretKey: string;
  private readonly region: string;
  private readonly localDir: string | null;

  constructor(private configService: ConfigService) {
    this.endpoint = this.configService.get<string>('S3_ENDPOINT') || '';
    this.bucket = this.configService.get<string>('S3_BUCKET') || '';
    this.accessKey = this.configService.get<string>('S3_ACCESS_KEY') || '';
    this.secretKey = this.configService.get<string>('S3_SECRET_KEY') || '';
    this.region = this.configService.get<string>('S3_REGION') || 'auto';

    if (!this.endpoint) {
      this.localDir = join(process.cwd(), 'uploads');
      mkdirSync(this.localDir, { recursive: true });
      this.logger.warn(`S3_ENDPOINT not configured — storing files locally in ${this.localDir}`);
    } else {
      this.localDir = null;
    }
  }

  async upload(file: Buffer, fileName: string, mimeType: string): Promise<UploadResult> {
    // Chống path traversal: chỉ giữ tên file, bỏ mọi thư mục trong tên gốc.
    const safeName = fileName.replace(/[/\\]/g, '_');
    const key = `${Date.now()}-${safeName}`;

    if (this.localDir) {
      writeFileSync(join(this.localDir, key), file);
      this.logger.log(`Stored ${fileName} locally as ${key} (${file.length} bytes)`);
      return { url: `/api/v1/files/download/${key}`, key, bucket: 'local' };
    }

    this.logger.log(`Uploading ${fileName} (${mimeType}) to bucket ${this.bucket}`);
    // TODO: Implement actual S3/R2 upload with @aws-sdk/client-s3
    return {
      url: `${this.endpoint}/${this.bucket}/${key}`,
      key,
      bucket: this.bucket,
    };
  }

  /** Đọc nội dung file — chỉ chế độ local; chế độ S3 dùng signed URL redirect. */
  async read(key: string): Promise<Buffer | null> {
    if (!this.localDir) return null;
    const path = join(this.localDir, key);
    if (!existsSync(path)) return null;
    return readFileSync(path);
  }

  async delete(key: string): Promise<void> {
    if (this.localDir) {
      const path = join(this.localDir, key);
      if (existsSync(path)) unlinkSync(path);
      this.logger.log(`Deleted local file ${key}`);
      return;
    }
    this.logger.log(`Deleting ${key} from bucket ${this.bucket}`);
    // TODO: Implement actual S3/R2 delete
  }

  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    if (this.localDir) return `/api/v1/files/download/${key}`;
    this.logger.log(`Generating signed URL for ${key}, expires in ${expiresIn}s`);
    // TODO: Implement actual S3/R2 getSignedUrl
    return `${this.endpoint}/${this.bucket}/${key}`;
  }
}
