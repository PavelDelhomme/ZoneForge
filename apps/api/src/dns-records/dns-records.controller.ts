import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DnsRecordType } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DnsRecordsService } from './dns-records.service';

class CreateDnsRecordDto {
  @IsEnum(DnsRecordType)
  type!: DnsRecordType;

  @IsString()
  name!: string;

  @IsString()
  value!: string;

  @IsOptional()
  @IsInt()
  @Min(60)
  ttl?: number;

  @IsOptional()
  @IsInt()
  priority?: number;
}

@ApiTags('dns-records')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('domains/:domainId/records')
export class DnsRecordsController {
  constructor(private readonly records: DnsRecordsService) {}

  @Get()
  list(@Param('domainId') domainId: string) {
    return this.records.listByDomain(domainId);
  }

  @Post()
  create(@Param('domainId') domainId: string, @Body() dto: CreateDnsRecordDto) {
    return this.records.create({ domainId, ...dto });
  }
}
