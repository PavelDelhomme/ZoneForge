import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ProviderKind } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../crypto/crypto.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ProvidersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
  ) {}

  list(environmentId: string) {
    return this.prisma.providerCredential.findMany({
      where: { environmentId },
      select: { id: true, kind: true, name: true, meta: true, createdAt: true, updatedAt: true },
    });
  }

  async create(
    input: {
      environmentId: string;
      kind: ProviderKind;
      name: string;
      secrets: Record<string, string>;
      meta?: Record<string, unknown>;
    },
    userId?: string,
  ) {
    const encrypted = this.crypto.encryptJson(input.secrets);
    const cred = await this.prisma.providerCredential.create({
      data: {
        environmentId: input.environmentId,
        kind: input.kind,
        name: input.name,
        secretCipher: encrypted.cipher,
        secretIv: encrypted.iv,
        secretTag: encrypted.tag,
        meta: (input.meta ?? {}) as Prisma.InputJsonValue,
      },
      select: { id: true, kind: true, name: true, meta: true, createdAt: true },
    });
    await this.audit.log({
      userId,
      action: 'create',
      resource: 'provider_credential',
      resourceId: cred.id,
      payload: { kind: cred.kind, name: cred.name },
    });
    return cred;
  }

  async getSecrets(id: string): Promise<Record<string, string>> {
    const cred = await this.prisma.providerCredential.findUnique({ where: { id } });
    if (!cred) throw new NotFoundException('Provider credential not found');
    return this.crypto.decryptJson({
      cipher: cred.secretCipher,
      iv: cred.secretIv,
      tag: cred.secretTag,
    });
  }

  async findByKind(environmentId: string, kind: ProviderKind) {
    return this.prisma.providerCredential.findFirst({
      where: { environmentId, kind },
    });
  }
}
