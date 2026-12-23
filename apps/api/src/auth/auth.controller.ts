import { Controller, Post, Body, Get, UseGuards, Request, Put, Param, Delete } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CriarUsuarioDto, LoginDto, AlterarSenhaDto, AtualizarUsuarioDto } from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { Admin } from './decorators/admin.decorator';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post('registrar')
  async registrar(@Body() criarUsuarioDto: CriarUsuarioDto, @Request() req) {
    return this.authService.criarUsuario(criarUsuarioDto, req.user.id);
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('perfil')
  async obterPerfil(@Request() req) {
    return this.authService.obterPerfil(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Put('alterar-senha')
  async alterarSenha(@Body() alterarSenhaDto: AlterarSenhaDto, @Request() req) {
    return this.authService.alterarSenha(req.user.id, alterarSenhaDto);
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get('usuarios')
  async listarUsuarios(@Request() req) {
    return this.authService.listarUsuarios(req.user.id);
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Put('usuarios/:id')
  async atualizarUsuario(@Param('id') id: string, @Body() atualizarUsuarioDto: AtualizarUsuarioDto, @Request() req) {
    return this.authService.atualizarUsuario(id, atualizarUsuarioDto, req.user.id);
  }

  @Admin()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete('usuarios/:id')
  async excluirUsuario(@Param('id') id: string, @Request() req) {
    return this.authService.excluirUsuario(id, req.user.id);
  }
}
