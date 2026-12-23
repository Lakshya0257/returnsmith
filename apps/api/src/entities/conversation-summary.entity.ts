import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from "typeorm";
import { AiConversation } from "./ai-conversation.entity";

/** Summary of a long conversation, so the agent can drop older messages. */
@Entity("conversation_summaries")
export class ConversationSummary {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => AiConversation, { onDelete: "CASCADE" })
  conversation: Relation<AiConversation>;

  @Column({ type: "text" })
  summary: string;

  /** Number of messages (from the start) this summary covers. */
  @Column({ type: "integer" })
  messageCount: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
