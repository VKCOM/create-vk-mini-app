import type { AgentType } from 'add-mcp';

export interface AiAgent {
  id: string;
  name: string;
  skillsId?: string;
  mcpId?: AgentType;
  projectMcp: boolean;
}

export interface AiDependencies {
  skills: typeof import('skills');
  mcp: typeof import('add-mcp');
}

export interface SetupResult {
  name: string;
  status: 'installed' | 'existing' | 'manual';
  message: string;
}
