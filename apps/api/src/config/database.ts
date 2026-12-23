import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { env } from '@/config/env';
import { entities } from '@/entities';

export const dataSource = new DataSource({
  type: 'postgres',
  url: env.databaseUrl,
  entities,
  synchronize: true,
});
