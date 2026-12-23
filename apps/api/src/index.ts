import 'reflect-metadata';
import { dataSource } from '@/config/database';

dataSource.initialize().then(() => console.log('Database connected'));
