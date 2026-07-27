import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './prisma/prisma.module';
import { EnvironmentsModule } from './environments/environments.module';
import { ProvidersModule } from './providers/providers.module';
import { DomainsModule } from './domains/domains.module';
import { DnsRecordsModule } from './dns-records/dns-records.module';
import { ProxyHostsModule } from './proxy-hosts/proxy-hosts.module';
import { ContainersModule } from './containers/containers.module';
import { StacksModule } from './stacks/stacks.module';
import { TemplatesModule } from './templates/templates.module';
import { BindingsModule } from './bindings/bindings.module';
import { DeploymentsModule } from './deployments/deployments.module';
import { AuditModule } from './audit/audit.module';
import { HealthController } from './health.controller';
import { CryptoModule } from './crypto/crypto.module';
import { MailModule } from './mail/mail.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CryptoModule,
    MailModule,
    AuthModule,
    UsersModule,
    EnvironmentsModule,
    ProvidersModule,
    DomainsModule,
    DnsRecordsModule,
    ProxyHostsModule,
    ContainersModule,
    StacksModule,
    TemplatesModule,
    BindingsModule,
    DeploymentsModule,
    AuditModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
