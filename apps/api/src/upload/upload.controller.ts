import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomBytes } from 'crypto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { Admin } from '../auth/decorators/admin.decorator';

export const UPLOAD_DIR = './uploads';
const TIPOS_PERMITIDOS = /^image\/(png|jpe?g|webp|gif|svg\+xml)$/;

@Controller('upload')
export class UploadController {
  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_req, file, cb) => {
          const nome = `${Date.now()}-${randomBytes(6).toString('hex')}${extname(
            file.originalname,
          ).toLowerCase()}`;
          cb(null, nome);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
      fileFilter: (_req, file, cb) => {
        if (TIPOS_PERMITIDOS.test(file.mimetype)) cb(null, true);
        else cb(new BadRequestException('O arquivo precisa ser uma imagem'), false);
      },
    }),
  )
  enviar(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo enviado (campo "file")');
    }
    // Caminho servido pelo ServeStaticModule em /uploads
    return { url: `/uploads/${file.filename}` };
  }
}
