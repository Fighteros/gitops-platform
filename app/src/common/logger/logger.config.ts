import { utilities as nestWinstonModuleUtilities } from 'nest-winston';
import { WinstonModuleOptions } from 'nest-winston';
import { format, transports } from 'winston';

export const buildWinstonConfig = (
  env: NodeJS.ProcessEnv,
): WinstonModuleOptions => ({
  transports: [
    new transports.Console({
      level: env.LOG_LEVEL ?? 'info',
      format:
        env.NODE_ENV === 'development'
          ? format.combine(
              format.timestamp({
                alias: 'timestamp',
                format: 'YYYY-MM-DD HH:mm:ss',
              }),
              format.colorize({ all: true }),
              format.prettyPrint({ colorize: true }),
              format.label({ label: env.APP_NAME ?? '' }),
              nestWinstonModuleUtilities.format.nestLike('notes-api', {
                colors: true,
                appName: true,
                processId: true,
                prettyPrint: true,
              }),
              format.printf(({ level, message, timestamp, context }) => {
                const ts = timestamp as string;
                const text = message as string;
                const scope = context as string | undefined;
                const coloredTimestamp = `\x1b[34m${ts}\x1b[0m`;
                const coloredContext = scope
                  ? `\x1b[35m[${scope}]\x1b[0m`
                  : `\x1b[36m[Application]\x1b[0m`;
                return `${coloredTimestamp} ${coloredContext} ${level}: ${text}`;
              }),
            )
          : format.combine(
              format.timestamp(),
              format.errors({ stack: true }),
              format.json(),
            ),
    }),
  ],
});

export const winstonConfig = buildWinstonConfig(process.env);
