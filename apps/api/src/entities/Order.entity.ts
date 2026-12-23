import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { Order as OrderDto, OrderLine } from '@shared/types';

@Entity({ name: 'orders' })
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  storeId!: string;

  @Column({ type: 'varchar' })
  name!: string;

  @Column({ type: 'jsonb' })
  customer!: OrderDto['customer'];

  @Column({ type: 'varchar' })
  currency!: string;

  @Column({ type: 'jsonb' })
  lines!: OrderLine[];

  @Column({ type: 'double precision', default: 0 })
  discount!: number;

  @Column({ type: 'timestamptz' })
  deliveredAt!: Date;
}
