import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Note } from './domain/entities/note.entity';
import { CreateNoteDto } from './dto/create-note.dto';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(Note)
    private readonly notes: Repository<Note>,
  ) {}

  create(dto: CreateNoteDto): Promise<Note> {
    return this.notes.save(this.notes.create(dto));
  }

  findAll(): Promise<Note[]> {
    return this.notes.find({ order: { createdAt: 'DESC' }, take: 100 });
  }

  async findOne(id: string): Promise<Note> {
    const note = await this.notes.findOneBy({ id });
    if (!note) throw new NotFoundException('Note not found');
    return note;
  }

  async remove(id: string): Promise<void> {
    const result = await this.notes.delete({ id });
    if (!result.affected) throw new NotFoundException('Note not found');
  }
}
