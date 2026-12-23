import type { OrderLine } from "@returnsmith/shared";
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from "typeorm";
import { Store } from "./store.entity";

/** A made-up order shoppers can return in the portal. */
@Entity("orders")
@Unique(["store", "orderNumber"])
export class Order {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Store, { onDelete: "CASCADE" })
  store: Relation<Store>;

  @Column({ type: "varchar" })
  orderNumber: string;

  @Column({ type: "varchar" })
  customerEmail: string;

  @Column({ type: "timestamptz" })
  placedAt: Date;

  @Column({ type: "jsonb" })
  lines: OrderLine[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
