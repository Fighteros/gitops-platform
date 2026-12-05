import './setup-env';
import dataSource from '../src/modules/database/data-source';

export default async function globalSetup() {
  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
}
