import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProxyHostsService } from './proxy-hosts.service';

class CreateProxyHostDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  domainNames!: string[];

  @IsString()
  forwardHost!: string;

  @IsInt()
  @Min(1)
  forwardPort!: number;

  @IsOptional()
  @IsString()
  forwardScheme?: string;

  @IsOptional()
  @IsBoolean()
  sslEnabled?: boolean;
}

@ApiTags('proxy-hosts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId/proxy-hosts')
export class ProxyHostsController {
  constructor(private readonly proxyHosts: ProxyHostsService) {}

  @Get()
  list(@Param('environmentId') environmentId: string) {
    return this.proxyHosts.list(environmentId);
  }

  @Post()
  create(@Param('environmentId') environmentId: string, @Body() dto: CreateProxyHostDto) {
    return this.proxyHosts.create({ environmentId, ...dto });
  }
}
