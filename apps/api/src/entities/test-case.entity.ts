import type { TestExpectation, TestResult, TestScenario } from "@returnsmith/shared";
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from "typeorm";
import { Store } from "./store.entity";

/** A made-up return the verifier writes from the merchant's words. */
@Entity("test_cases")
export class TestCase {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Store, { onDelete: "CASCADE" })
  store: Relation<Store>;

  @Column({ type: "integer" })
  policyVersion: number;

  /** The merchant sentence this case checks. */
  @Column({ type: "text" })
  sourceQuote: string;

  @Column({ type: "jsonb" })
  scenario: TestScenario;

  @Column({ type: "jsonb" })
  expected: TestExpectation;

  /** Latest run through the money engine; null until run. */
  @Column({ type: "jsonb", nullable: true })
  result: TestResult | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
