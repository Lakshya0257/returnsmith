import type { PolicyVersion, StoreBranding, TestCase } from "@returnsmith/shared";
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("stores")
export class Store {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  /** Used in the portal URL: /s/<slug> */
  @Column({ type: "varchar", unique: true })
  slug: string;

  @Column({ type: "varchar" })
  name: string;

  @Column({ type: "varchar", unique: true })
  shopifyDomain: string;

  /** ISO 4217 code, e.g. "USD". */
  @Column({ type: "char", length: 3 })
  currency: string;

  @Column({ type: "jsonb", default: {} })
  branding: StoreBranding;

  /** Every saved version of the returns policy, oldest first. */
  @Column({ type: "jsonb", default: [] })
  policies: PolicyVersion[];

  /** The version shoppers are quoted against; null until one is saved. */
  @Column({ type: "integer", nullable: true })
  activePolicyVersion: number | null;

  /** Test returns written by the verifier, across all policy versions. */
  @Column({ type: "jsonb", default: [] })
  testCases: TestCase[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
