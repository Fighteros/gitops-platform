import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { SnakeNamingStrategy } from '../../modules/database/strategies/snake-naming.strategy';
import { buildDatabaseOptions } from './database.config';

describe('buildDatabaseOptions', () => {
  it('keeps synchronize off by default', () => {
    expect(buildDatabaseOptions({}).synchronize).toBe(false);
  });

  it('turns synchronize on only when DATABASE_SYNCHRONIZE is true', () => {
    expect(
      buildDatabaseOptions({ DATABASE_SYNCHRONIZE: 'true' }).synchronize,
    ).toBe(true);
  });

  it('reads DATABASE_SYNCHRONIZE like Joi does, ignoring case and outer spaces', () => {
    expect(
      buildDatabaseOptions({ DATABASE_SYNCHRONIZE: ' True ' }).synchronize,
    ).toBe(true);
  });

  it('does not tie TLS to NODE_ENV', () => {
    expect(buildDatabaseOptions({}).ssl).toBe(false);
    expect(buildDatabaseOptions({ NODE_ENV: 'production' }).ssl).toBe(false);
  });

  it('checks the server certificate when DATABASE_SSL is true', () => {
    expect(buildDatabaseOptions({ DATABASE_SSL: 'true' }).ssl).toEqual({
      rejectUnauthorized: true,
    });
  });

  it('reads DATABASE_SSL like Joi does, ignoring case and outer spaces', () => {
    expect(buildDatabaseOptions({ DATABASE_SSL: ' TRUE ' }).ssl).toEqual({
      rejectUnauthorized: true,
    });
  });

  describe('with DATABASE_SSL_CA_FILE', () => {
    let dir: string;

    beforeAll(() => {
      dir = mkdtempSync(join(tmpdir(), 'ca-'));
      writeFileSync(join(dir, 'ca.pem'), 'TEST-CA');
    });

    afterAll(() => rmSync(dir, { recursive: true, force: true }));

    it('reads the CA into the ssl options', () => {
      const options = buildDatabaseOptions({
        DATABASE_SSL: 'true',
        DATABASE_SSL_CA_FILE: join(dir, 'ca.pem'),
      });

      expect(options.ssl).toEqual({ rejectUnauthorized: true, ca: 'TEST-CA' });
    });
  });

  it('loads migrations from the module folders', () => {
    const migrations = buildDatabaseOptions({}).migrations as string[];

    expect(
      migrations.some((m) =>
        m.endsWith('modules/**/domain/migrations/*.migration{.ts,.js}'),
      ),
    ).toBe(true);
  });

  it('uses the snake case naming strategy', () => {
    expect(buildDatabaseOptions({}).namingStrategy).toBeInstanceOf(
      SnakeNamingStrategy,
    );
  });
});
