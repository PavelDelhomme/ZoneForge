import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ContainersService } from './containers.service';

class UpsertContainerDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  providerRef?: string;
}

@ApiTags('containers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId/containers')
export class ContainersController {
  constructor(private readonly containers: ContainersService) {}

  @Get()
  list(@Param('environmentId') environmentId: string) {
    return this.containers.list(environmentId);
  }

  @Post()
  upsert(@Param('environmentId') environmentId: string, @Body() dto: UpsertContainerDto) {
    return this.containers.upsertLocal({ environmentId, ...dto });
  }
}
