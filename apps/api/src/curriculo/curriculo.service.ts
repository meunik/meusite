import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Curriculo } from './schemas/curriculo.schema';
import { AtualizarCurriculoDto } from './dto/curriculo.dto';

@Injectable()
export class CurriculoService {
  constructor(@InjectModel(Curriculo.name) private curriculoModel: Model<Curriculo>) {}

  async obter() {
    const curriculo = await this.curriculoModel.findOne().sort({ createdAt: -1 });
    
    if (!curriculo) {
      throw new NotFoundException('Currículo não encontrado');
    }

    return curriculo;
  }

  async atualizar(atualizarCurriculoDto: AtualizarCurriculoDto) {
    let curriculo = await this.curriculoModel.findOne().sort({ createdAt: -1 });

    if (!curriculo) {
      curriculo = new this.curriculoModel(atualizarCurriculoDto);
    } else {
      Object.assign(curriculo, atualizarCurriculoDto);
    }

    return curriculo.save();
  }

  async criar(dados: any) {
    const curriculo = new this.curriculoModel(dados);
    return curriculo.save();
  }
}
