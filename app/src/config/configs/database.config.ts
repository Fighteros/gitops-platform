import * as Joi from 'joi';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

import { registerAs } from '@nestjs/config';
import { SnakeNamingStrategy } from '../../modules/database/strategies/snake-naming.strategy';

export const buildDatabaseOptions = (
  env: NodeJS.ProcessEnv,
): PostgresConnectionOptions => ({
  type: 'postgres',
  host: env.DATABASE_HOST ?? 'localhost',
  port: parseInt(env.DATABASE_PORT ?? '5432', 10),
  username: env.DATABASE_USERNAME,
  password: env.DATABASE_PASSWORD,
  database: env.DATABASE_NAME,
  synchronize: env.DATABASE_SYNCHRONIZE?.trim().toLowerCase() === 'true',
  logging: env.NODE_ENV === 'development',
  ssl:
    env.DATABASE_SSL?.trim().toLowerCase() === 'true'
      ? {
          rejectUnauthorized: true,
          ...(env.DATABASE_SSL_CA_FILE && {
            ca: readFileSync(env.DATABASE_SSL_CA_FILE, 'utf8'),
          }),
        }
      : false,
  entities: [
    join(__dirname, '../../modules/**/domain/entities/*.entity{.ts,.js}'),
    join(__dirname, '../../common/entities/*.entity{.ts,.js}'),
  ],
  migrations: [
    join(__dirname, '../../modules/**/domain/migrations/*.migration{.ts,.js}'),
  ],
  subscribers: [
    join(
      __dirname,
      '../../modules/**/domain/subscribers/*.subscriber{.ts,.js}',
    ),
  ],
  namingStrategy: new SnakeNamingStrategy(),
  poolSize: 10,
});

export default registerAs('database', () => buildDatabaseOptions(process.env));

export const databaseValidationSchema = Joi.object({
  DATABASE_HOST: Joi.string().required(),
  DATABASE_PORT: Joi.number().port().default(5432),
  DATABASE_USERNAME: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),
  DATABASE_SYNCHRONIZE: Joi.boolean().default(false),
  DATABASE_LOGGING: Joi.boolean().default(false),
  DATABASE_SSL: Joi.boolean().default(false),
  DATABASE_SSL_CA_FILE: Joi.string().optional(),
  DATABASE_ENTITIES: Joi.array()
    .items(Joi.string())
    .default([__dirname + '/modules/**/domain/entities/*.entity{.ts,.js}']),
  DATABASE_MIGRATIONS: Joi.array()
    .items(Joi.string())
    .default([
      __dirname + '/modules/**/domain/migrations/*.migration{.ts,.js}',
    ]),
  DATABASE_SUBSCRIBERS: Joi.array()
    .items(Joi.string())
    .default([
      __dirname + '/modules/**/domain/subscribers/*.subscriber{.ts,.js}',
    ]),
});
