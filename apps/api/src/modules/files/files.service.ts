/**
 * FilesService — upload/list/download/xóa file, metadata lưu bảng files,
 * nội dung nằm trong storage (R2/S3 production, disk local khi dev).
 */
import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { FILE_STORAGE } from '../../common/storage/storage.module';
import { FileStorage } from '../../common/storage/file-storage.interface';

type StorageWithRead = FileStorage & { read?: (key: string) => Promise<Buffer | null> };

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    @Inject(FILE_STORAGE) private storage: FileStorage,
  ) {}

  /** Upload file: ghi storage trước rồi lưu metadata; lỗi metadata thì dọn object. */
  async upload(file: { buffer: Buffer; originalname: string; mimetype: string; size: number }, userId: string) {
    const result = await this.storage.upload(file.buffer, file.originalname, file.mimetype);
    try {
      return await this.prisma.file.create({
        data: {
          key: result.key,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          uploadedBy: userId,
        },
      });
    } catch (err) {
      await this.storage.delete(result.key).catch(() => undefined);
      throw err;
    }
  }

  /** Danh sách file: admin thấy tất cả, role khác chỉ thấy file mình upload. */
  async findAll(userId: string, role: string) {
    return this.prisma.file.findMany({
      where: role === 'ADMIN' ? {} : { uploadedBy: userId },
      orderBy: { createdAt: 'desc' },
      include: { uploader: { select: { fullName: true, email: true } } },
    });
  }

  /** Lấy metadata file; chỉ owner hoặc admin được phép. */
  async findById(id: string, userId: string, role: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file) throw new NotFoundException('File not found');
    if (file.uploadedBy !== userId && role !== 'ADMIN') {
      throw new ForbiddenException('Not your file');
    }
    return file;
  }

  /** Đọc nội dung file từ storage (chế độ local); null nếu storage là S3 (dùng signed URL). */
  async readContent(key: string): Promise<Buffer | null> {
    const storage = this.storage as StorageWithRead;
    if (typeof storage.read !== 'function') return null;
    return storage.read(key);
  }

  /** Xóa file: owner hoặc admin; xóa cả object trong storage. */
  async remove(id: string, userId: string, role: string) {
    const file = await this.findById(id, userId, role);
    await this.storage.delete(file.key).catch(() => undefined);
    await this.prisma.file.delete({ where: { id } });
    return { message: 'File deleted' };
  }
}
