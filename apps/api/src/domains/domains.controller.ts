import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DomainsService } from './domains.service';

class CreateDomainDto {
  @IsString()
  @MinLength(3)
  name!: string;

  @IsOptional()
  @IsString()
  zoneName?: string;

  @IsOptional()
  @IsBoolean()
  hosted?: boolean;

  @IsOptional()
  nameservers?: string[];
}

@ApiTags('domains')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId/domains')
export class DomainsController {
  constructor(private readonly domains: DomainsService) {}

  @Get()
  list(@Param('environmentId') environmentId: string) {
    return this.domains.list(environmentId);
  }

  @Post()
  create(@Param('environmentId') environmentId: string, @Body() dto: CreateDomainDto) {
    return this.domains.create({ environmentId, ...dto });
  }
}
