import { describe, expect, it } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { CryptoService } from './crypto.service';

describe('CryptoService', () => {
  it('encrypts and decrypts a payload', () => {
    const crypto = new CryptoService(
      new ConfigService({ ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef' }),
    );
    const encrypted = crypto.encryptJson({ token: 'secret-value' });
    const decrypted = crypto.decryptJson<{ token: string }>(encrypted);
    expect(decrypted.token).toBe('secret-value');
    expect(encrypted.cipher).not.toContain('secret-value');
  });
});
