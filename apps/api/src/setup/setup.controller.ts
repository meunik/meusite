import { Controller, Get, Put, Body, UseGuards, Request } from '@nestjs/common';
import { SetupService } from './setup.service';
import { AtualizarSetupDto } from './dto/setup.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { Admin } from '../auth/decorators/admin.decorator';

@Controller('setup')
export class SetupController {
  constructor(private setupService: SetupService) {}

  @Get()
  async obter() {
    return this.setupService.obter();
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Put()
  async atualizar(@Body() atualizarSetupDto: AtualizarSetupDto, @Request() req) {
    return this.setupService.atualizar(atualizarSetupDto);
  }
}
