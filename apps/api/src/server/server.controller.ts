import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ServerService } from './server.service';
import { CriarServerDto, AtualizarServerDto } from './dto/server.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { Admin } from '../auth/decorators/admin.decorator';

@Controller('servers')
export class ServerController {
  constructor(private serverService: ServerService) {}

  @Get()
  async listar() {
    return this.serverService.listar();
  }

  @Get(':id')
  async obterPorId(@Param('id') id: string) {
    return this.serverService.obterPorId(id);
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post()
  async criar(@Request() req, @Body() criarServerDto: CriarServerDto) {
    return this.serverService.criar(req.user.id, criarServerDto);
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Put(':id')
  async atualizar(@Request() req, @Param('id') id: string, @Body() atualizarServerDto: AtualizarServerDto) {
    return this.serverService.atualizar(req.user.id, id, atualizarServerDto);
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete(':id')
  async remover(@Request() req, @Param('id') id: string) {
    return this.serverService.remover(req.user.id, id);
  }
}
