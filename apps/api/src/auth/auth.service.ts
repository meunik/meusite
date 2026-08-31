import { Injectable, ConflictException, UnauthorizedException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { Usuario } from './schemas/usuario.schema';
import { CriarUsuarioDto, LoginDto, AlterarSenhaDto, AtualizarUsuarioDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Usuario.name) private usuarioModel: Model<Usuario>,
    private jwtService: JwtService,
  ) {}

  async criarUsuario(criarUsuarioDto: CriarUsuarioDto, userId: string) {
    // Verifica se o usuário que está criando é admin
    const usuarioLogado = await this.usuarioModel.findById(userId);
    if (!usuarioLogado || !usuarioLogado.admin) {
      throw new ForbiddenException('Apenas administradores podem criar usuários');
    }

    const usuarioExistente = await this.usuarioModel.findOne({ email: criarUsuarioDto.email });

    if (usuarioExistente) {
      throw new ConflictException('Email já cadastrado');
    }

    const usuario = new this.usuarioModel(criarUsuarioDto);
    await usuario.save();

    return {
      id: usuario._id,
      email: usuario.email,
      nome: usuario.nome,
      admin: usuario.admin,
      ativo: usuario.ativo,
    };
  }

  async validarUsuario(email: string, senha: string): Promise<any> {
    const usuario = await this.usuarioModel.findOne({ email });

    if (!usuario || !usuario.ativo) {
      return null;
    }
    
    const senhaValida = await usuario.compararSenha(senha);

    if (!senhaValida) {
      return null;
    }

    return {
      id: usuario._id,
      email: usuario.email,
      nome: usuario.nome,
      admin: usuario.admin,
    };
  }

  async login(loginDto: LoginDto) {
    const usuario = await this.validarUsuario(loginDto.email, loginDto.senha);

    if (!usuario) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    return this.gerarToken(usuario);
  }

  private gerarToken(usuario: any) {
    const payload = {
      email: usuario.email,
      sub: usuario.id || usuario._id,
      nome: usuario.nome,
      admin: usuario.admin,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      usuario: {
        id: usuario.id || usuario._id,
        email: usuario.email,
        nome: usuario.nome,
        admin: usuario.admin,
      },
    };
  }

  async obterPerfil(userId: string) {
    const usuario = await this.usuarioModel.findById(userId).select('-senha');
    
    if (!usuario) {
      throw new UnauthorizedException('Usuário não encontrado');
    }

    return usuario;
  }

  async alterarSenha(userId: string, alterarSenhaDto: AlterarSenhaDto) {
    const usuario = await this.usuarioModel.findById(userId);
    
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const senhaValida = await usuario.compararSenha(alterarSenhaDto.senhaAtual);
    
    if (!senhaValida) {
      throw new UnauthorizedException('Senha atual incorreta');
    }

    usuario.senha = alterarSenhaDto.novaSenha;
    await usuario.save();

    return { message: 'Senha alterada com sucesso' };
  }

  async listarUsuarios(userId: string) {
    const usuarioLogado = await this.usuarioModel.findById(userId);
    
    if (!usuarioLogado || !usuarioLogado.admin) {
      throw new ForbiddenException('Apenas administradores podem listar usuários');
    }

    const usuarios = await this.usuarioModel.find().select('-senha');
    return usuarios;
  }

  async atualizarUsuario(id: string, atualizarUsuarioDto: AtualizarUsuarioDto, userId: string) {
    const usuarioLogado = await this.usuarioModel.findById(userId);
    
    if (!usuarioLogado || !usuarioLogado.admin) {
      throw new ForbiddenException('Apenas administradores podem atualizar usuários');
    }

    const usuario = await this.usuarioModel.findByIdAndUpdate(
      id,
      atualizarUsuarioDto,
      { new: true }
    ).select('-senha');

    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return usuario;
  }

  async excluirUsuario(id: string, userId: string) {
    const usuarioLogado = await this.usuarioModel.findById(userId);
    
    if (!usuarioLogado || !usuarioLogado.admin) {
      throw new ForbiddenException('Apenas administradores podem excluir usuários');
    }

    if (id === userId) {
      throw new ForbiddenException('Você não pode excluir seu próprio usuário');
    }

    const usuario = await this.usuarioModel.findByIdAndDelete(id);

    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return { message: 'Usuário excluído com sucesso' };
  }
}
