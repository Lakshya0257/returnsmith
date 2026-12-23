import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { Brand, PolicyVersion, Product, Scenario } from '@shared/types';

@Entity({ name: 'stores' })
export class Store {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  slug!: string;

  @Column({ type: 'varchar' })
  url!: string;

  @Column({ type: 'varchar' })
  currency!: string;

  @Column({ type: 'jsonb' })
  brand!: Brand;

  @Column({ type: 'jsonb' })
  products!: Product[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  versions!: PolicyVersion[];

  @Column({ type: 'int', nullable: true })
  publishedVersion!: number | null;

  /** False while the brand agent is still reading the storefront. */
  @Column({ type: 'boolean', default: true })
  brandReady!: boolean;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  scenarios!: Scenario[];

  @Column({ type: 'int', default: 0 })
  scenariosFromMessages!: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
