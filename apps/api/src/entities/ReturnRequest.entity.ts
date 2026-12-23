import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { LedgerEntry, ReturnLineRequest, ReturnQuote, ReturnStatus } from '@shared/types';

@Entity({ name: 'return_requests' })
export class ReturnRequest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  storeId!: string;

  @Column({ type: 'uuid' })
  orderId!: string;

  @Column({ type: 'varchar' })
  orderName!: string;

  @Column({ type: 'varchar' })
  currency!: string;

  @Column({ type: 'jsonb' })
  lines!: ReturnLineRequest[];

  @Column({ type: 'jsonb' })
  quote!: ReturnQuote;

  @Column({ type: 'varchar' })
  status!: ReturnStatus;

  @Column({ type: 'boolean', default: false })
  settled!: boolean;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  timeline!: LedgerEntry[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
