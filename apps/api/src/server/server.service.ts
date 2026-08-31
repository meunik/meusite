import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Server } from './schemas/server.schema';
import { CriarServerDto, AtualizarServerDto } from './dto/server.dto';
import { Usuario } from '../auth/schemas/usuario.schema';

@Injectable()
export class ServerService {
  constructor(
    @InjectModel(Server.name) private serverModel: Model<Server>,
    @InjectModel(Usuario.name) private usuarioModel: Model<Usuario>,
  ) {}

  async listar() {
    return this.serverModel.find().sort({ posicao: 1 });
  }

  async obterPorId(id: string) {
    const server = await this.serverModel.findOne({ id });

    if (!server) {
      throw new NotFoundException('Servidor não encontrado');
    }

    return server;
  }

  async criar(userId: string, criarServerDto: CriarServerDto) {
    const usuario = await this.usuarioModel.findById(userId);
    if (!usuario || !usuario.admin) {
      throw new ForbiddenException('Apenas administradores podem criar servidores');
    }

    const serverExistente = await this.serverModel.findOne({ id: criarServerDto.id });

    if (serverExistente) {
      throw new ConflictException('ID já cadastrado');
    }

    const server = new this.serverModel(criarServerDto);
    return server.save();
  }

  async atualizar(userId: string, id: string, atualizarServerDto: AtualizarServerDto) {
    const usuario = await this.usuarioModel.findById(userId);
    if (!usuario || !usuario.admin) {
      throw new ForbiddenException('Apenas administradores podem atualizar servidores');
    }

    const server = await this.serverModel.findOneAndUpdate(
      { id },
      { $set: atualizarServerDto },
      { new: true },
    );

    if (!server) {
      throw new NotFoundException('Servidor não encontrado');
    }

    return server;
  }

  async remover(userId: string, id: string) {
    const usuario = await this.usuarioModel.findById(userId);
    if (!usuario || !usuario.admin) {
      throw new ForbiddenException('Apenas administradores podem remover servidores');
    }

    const resultado = await this.serverModel.deleteOne({ id });

    if (resultado.deletedCount === 0) {
      throw new NotFoundException('Servidor não encontrado');
    }

    return { mensagem: 'Servidor removido com sucesso' };
  }
}
