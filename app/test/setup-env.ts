const defaults: Record<string, string> = {
  APP_NAME: 'notes-api',
  NODE_ENV: 'production',
  APP_API_KEY:
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  DATABASE_HOST: 'localhost',
  DATABASE_PORT: '5432',
  DATABASE_USERNAME: 'notes',
  DATABASE_PASSWORD: 'notes',
  DATABASE_NAME: 'notes',
};

for (const [key, value] of Object.entries(defaults)) {
  process.env[key] ??= value;
}

if (process.env.NODE_ENV === 'test') {
  process.env.NODE_ENV = 'production';
}
