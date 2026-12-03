import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import type { Response } from 'express';
import { FilesService } from './files.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

/** Kiểu tối thiểu của file multer — tránh phụ thuộc @types/multer chưa cài. */
interface UploadedFilePayload {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

/** FilesController — upload/liệt kê/tải/xóa file; teacher+admin upload, owner hoặc admin tải-xóa. */
@ApiTags('Files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('files')
export class FilesController {
  constructor(private filesService: FilesService) {}

  @Post('upload')
  @Roles('TEACHER', 'ADMIN')
  @ApiOperation({ summary: 'Upload a file (max 20MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }))
  async upload(@UploadedFile() file: UploadedFilePayload, @CurrentUser('id') userId: string) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.filesService.upload(file, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List files (admin: all, others: own uploads)' })
  async findAll(@CurrentUser('id') userId: string, @CurrentUser('role') role: string) {
    return this.filesService.findAll(userId, role);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download file content (owner or admin)' })
  async download(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const file = await this.filesService.findById(id, userId, role);
    const content = await this.filesService.readContent(file.key);
    if (!content) throw new NotFoundException('File content not available in local storage');

    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.originalName)}"`,
    });
    return new StreamableFile(content);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete file (owner or admin)' })
  async remove(@Param('id') id: string, @CurrentUser('id') userId: string, @CurrentUser('role') role: string) {
    return this.filesService.remove(id, userId, role);
  }
}
