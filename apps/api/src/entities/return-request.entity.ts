import {
  Resolution,
  ReturnStatus,
  type Quote,
  type ReturnLine,
} from "@returnsmith/shared";
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from "typeorm";
import { Order } from "./order.entity";
import { Store } from "./store.entity";

@Entity("return_requests")
export class ReturnRequest {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Store, { onDelete: "CASCADE" })
  store: Relation<Store>;

  @ManyToOne(() => Order, { onDelete: "CASCADE" })
  order: Relation<Order>;

  /** The policy version the quote was made under. */
  @Column({ type: "integer" })
  policyVersion: number;

  @Column({ type: "enum", enum: ReturnStatus, default: ReturnStatus.Requested })
  status: ReturnStatus;

  @Column({ type: "enum", enum: Resolution })
  resolution: Resolution;

  @Column({ type: "jsonb" })
  lines: ReturnLine[];

  /** Money engine output; null if the return was rejected. */
  @Column({ type: "jsonb", nullable: true })
  quote: Quote | null;

  @Column({ type: "varchar", nullable: true })
  trackingNumber: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
