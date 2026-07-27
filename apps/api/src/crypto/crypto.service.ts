import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

export interface EncryptedPayload {
  cipher: string;
  iv: string;
  tag: string;
}

@Injectable()
export class CryptoService {
  private readonly key: Buffer;

  constructor(config: ConfigService) {
    const raw = config.get<string>('ENCRYPTION_KEY');
    if (!raw || raw.length < 32) {
      // Dev fallback — override in production via ENCRYPTION_KEY (32+ chars)
      this.key = Buffer.from((raw ?? 'zoneforge-dev-encryption-key!!').padEnd(32, '0').slice(0, 32));
    } else {
      this.key = Buffer.from(raw.slice(0, 32));
    }
  }

  encrypt(plain: string): EncryptedPayload {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return {
      cipher: encrypted.toString('base64'),
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
    };
  }

  decrypt(payload: EncryptedPayload): string {
    const decipher = createDecipheriv('aes-256-gcm', this.key, Buffer.from(payload.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(payload.tag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(payload.cipher, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  encryptJson(value: unknown): EncryptedPayload {
    return this.encrypt(JSON.stringify(value));
  }

  decryptJson<T>(payload: EncryptedPayload): T {
    return JSON.parse(this.decrypt(payload)) as T;
  }
}
