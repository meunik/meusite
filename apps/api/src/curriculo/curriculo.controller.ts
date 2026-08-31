import { Controller, Get, Put, Body, UseGuards, Request } from '@nestjs/common';
import { CurriculoService } from './curriculo.service';
import { AtualizarCurriculoDto } from './dto/curriculo.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { Admin } from '../auth/decorators/admin.decorator';

@Controller('curriculo')
export class CurriculoController {
  constructor(private curriculoService: CurriculoService) {}

  @Get()
  async obter() {
    return this.curriculoService.obter();
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Put()
  async atualizar(@Body() atualizarCurriculoDto: AtualizarCurriculoDto, @Request() req) {
    return this.curriculoService.atualizar(atualizarCurriculoDto);
  }
}
