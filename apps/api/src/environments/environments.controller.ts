import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EnvironmentsService } from './environments.service';

class CreateEnvironmentDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;
}

@ApiTags('environments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments')
export class EnvironmentsController {
  constructor(private readonly environments: EnvironmentsService) {}

  @Get()
  list() {
    return this.environments.list();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.environments.get(id);
  }

  @Post()
  create(@Body() dto: CreateEnvironmentDto, @Req() req: { user: { id: string } }) {
    return this.environments.create(dto, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: { user: { id: string } }) {
    return this.environments.remove(id, req.user.id);
  }
}
