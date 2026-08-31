import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Setup } from './schemas/setup.schema';
import { AtualizarSetupDto } from './dto/setup.dto';

@Injectable()
export class SetupService {
  constructor(@InjectModel(Setup.name) private setupModel: Model<Setup>) {}

  async obter() {
    const setup = await this.setupModel.findOne().sort({ createdAt: -1 });

    if (!setup) {
      throw new NotFoundException('Setup não encontrado');
    }

    return setup;
  }

  async atualizar(atualizarSetupDto: AtualizarSetupDto) {
    let setup = await this.setupModel.findOne().sort({ createdAt: -1 });

    if (!setup) {
      setup = new this.setupModel(atualizarSetupDto);
    } else {
      Object.assign(setup, atualizarSetupDto);
    }

    return setup.save();
  }

  async criar(dados: any) {
    const setup = new this.setupModel(dados);
    return setup.save();
  }
}
