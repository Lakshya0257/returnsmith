import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { AgentType } from '@shared/types';

@Entity({ name: 'conversation_summaries' })
export class ConversationSummary {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'uuid' })
  agentId!: string;

  @Column({ type: 'varchar' })
  agentType!: AgentType;

  @Column({ type: 'text' })
  summary!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
