import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CurriculoController } from './curriculo.controller';
import { CurriculoService } from './curriculo.service';
import { Curriculo, CurriculoSchema } from './schemas/curriculo.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Curriculo.name, schema: CurriculoSchema }])],
  controllers: [CurriculoController],
  providers: [CurriculoService],
  exports: [CurriculoService],
})
export class CurriculoModule {}
