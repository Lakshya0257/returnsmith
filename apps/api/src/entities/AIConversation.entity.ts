import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { ModelMessage } from 'ai';
import type { AgentType } from '@shared/types';

@Entity({ name: 'ai_conversations' })
export class AIConversation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'uuid' })
  agentId!: string;

  @Column({ type: 'varchar' })
  agentType!: AgentType;

  @Column({ type: 'uuid' })
  runId!: string;

  @Column({ type: 'varchar' })
  role!: ModelMessage['role'];

  @Column({ type: 'jsonb' })
  content!: ModelMessage['content'];

  @Column({ type: 'int', nullable: true })
  summaryId!: number | null;

  @Column({ type: 'boolean', default: false })
  isSummarized!: boolean;

  @Column({ type: 'int', default: 0 })
  inputTokens!: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
