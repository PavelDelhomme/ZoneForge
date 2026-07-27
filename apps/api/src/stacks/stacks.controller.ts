import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { StacksService } from './stacks.service';

class CreateStackDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsString()
  compose?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

@ApiTags('stacks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId/stacks')
export class StacksController {
  constructor(private readonly stacks: StacksService) {}

  @Get()
  list(@Param('environmentId') environmentId: string) {
    return this.stacks.list(environmentId);
  }

  @Post()
  create(@Param('environmentId') environmentId: string, @Body() dto: CreateStackDto) {
    return this.stacks.create({ environmentId, ...dto });
  }
}
