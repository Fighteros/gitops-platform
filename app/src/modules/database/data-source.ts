import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from '../../config/configs/database.config';

export default new DataSource(buildDatabaseOptions(process.env));
