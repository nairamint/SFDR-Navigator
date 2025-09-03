import { IsString, IsOptional, IsEnum, IsNumber, IsArray, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export enum ExpertType {
  GENERAL = 'GENERAL',
  SFDR_COMPLIANCE = 'SFDR_COMPLIANCE',
  ESG_ANALYSIS = 'ESG_ANALYSIS',
  TAXONOMY_ALIGNMENT = 'TAXONOMY_ALIGNMENT',
  PAII_INDICATORS = 'PAII_INDICATORS',
  REGULATORY_REPORTING = 'REGULATORY_REPORTING',
  DOCUMENT_ANALYSIS = 'DOCUMENT_ANALYSIS',
  RISK_ASSESSMENT = 'RISK_ASSESSMENT'
}

export class ChatRequestDto {
  @IsString()
  threadId: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsEnum(ExpertType)
  expertType?: ExpertType = ExpertType.GENERAL;

  @IsOptional()
  @IsString()
  systemInstructions?: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : parseFloat(value)))
  @IsNumber()
  @Min(0)
  @Max(1)
  temperature?: number = 0.7;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : parseInt(value, 10)))
  @IsNumber()
  @Min(1)
  maxTokens?: number = 4000;

  @IsOptional()
  @IsArray()
  attachments?: Express.Multer.File[];
}

export interface ChatMessage {
  id: string;
  threadId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface ChatThread {
  id: string;
  userId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  metadata?: Record<string, any>;
}

export interface ChatResponse {
  messageId: string;
  content: string;
  threadId: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface StreamingChatResponse {
  type: 'content' | 'metadata' | 'error' | 'done';
  data: any;
  messageId?: string;
}
