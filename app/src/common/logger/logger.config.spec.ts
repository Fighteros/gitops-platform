import { transports } from 'winston';
import { buildWinstonConfig } from './logger.config';

const transportsOf = (env: NodeJS.ProcessEnv) =>
  buildWinstonConfig(env)
    .transports as unknown as transports.ConsoleTransportInstance[];

describe('buildWinstonConfig', () => {
  it('uses one Console transport at info level in production', () => {
    const list = transportsOf({ NODE_ENV: 'production' });

    expect(list).toHaveLength(1);
    expect(list[0]).toBeInstanceOf(transports.Console);
    expect(list[0].level).toBe('info');
  });

  it('takes the level from LOG_LEVEL', () => {
    const [transport] = transportsOf({
      NODE_ENV: 'production',
      LOG_LEVEL: 'debug',
    });

    expect(transport.level).toBe('debug');
  });

  it('writes production log lines as JSON with level and message', () => {
    const [transport] = transportsOf({ NODE_ENV: 'production' });

    const info = transport.format!.transform({
      level: 'info',
      message: 'hello',
    }) as Record<symbol, string>;
    const line: unknown = JSON.parse(info[Symbol.for('message')]);

    expect(line).toMatchObject({ level: 'info', message: 'hello' });
  });

  it.each(['development', 'production'])(
    'has no DailyRotateFile transport in %s',
    (NODE_ENV) => {
      const list = transportsOf({ NODE_ENV });

      expect(list.some((t) => t.constructor.name === 'DailyRotateFile')).toBe(
        false,
      );
    },
  );
});
