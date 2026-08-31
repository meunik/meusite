import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { CurriculoModule } from './curriculo/curriculo.module';
import { ServerModule } from './server/server.module';
import { SetupModule } from './setup/setup.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // .env.local tem prioridade (dev fora do Docker); no Docker as vars
      // vêm do ambiente e estes arquivos podem não existir.
      envFilePath: ['.env.local', '.env'],
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    CurriculoModule,
    ServerModule,
    SetupModule,
  ],
})
export class AppModule {}
