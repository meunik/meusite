import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SetupController } from './setup.controller';
import { SetupService } from './setup.service';
import { Setup, SetupSchema } from './schemas/setup.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Setup.name, schema: SetupSchema }])],
  controllers: [SetupController],
  providers: [SetupService],
  exports: [SetupService],
})
export class SetupModule {}
