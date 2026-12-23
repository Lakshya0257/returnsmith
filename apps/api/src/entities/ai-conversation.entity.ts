import { AgentType, type ConversationMessage } from "@returnsmith/shared";
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from "typeorm";
import { Store } from "./store.entity";

/** One agent conversation: every message and tool call, in order. */
@Entity("ai_conversations")
export class AiConversation {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Store, { onDelete: "CASCADE" })
  store: Relation<Store>;

  @Column({ type: "enum", enum: AgentType })
  agentType: AgentType;

  @Column({ type: "jsonb", default: [] })
  messages: ConversationMessage[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
