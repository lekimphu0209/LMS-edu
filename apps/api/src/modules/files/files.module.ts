import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { StorageModule } from '../../common/storage/storage.module';

/** FilesModule — upload/tracking file; metadata trong DB, nội dung trong storage. */
@Module({
  imports: [StorageModule],
  controllers: [FilesController],
  providers: [FilesService],
})
export class FilesModule {}
