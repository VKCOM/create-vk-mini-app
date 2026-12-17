import type { AgentType } from 'add-mcp';
import type { AiAgent, AiDependencies } from './types';

const MCP_IDS: Partial<Record<string, AgentType>> = {
  'droid': 'factory-droid',
  'grok': 'grok-build',
  'hermes-agent': 'hermes',
  'kilo': 'kilo-code',
  'kimi-code-cli': 'kimi-code',
};

const ALIASES: Partial<Record<string, string>> = {
  claude: 'claude-code',
  kimi: 'kimi-code-cli',
};

export function getAiAgents(deps: AiDependencies): AiAgent[] {
  const mcpIds = deps.mcp.getAgentTypes();

  const clients: AiAgent[] = deps.skills.getSupportedAgents().map((agent) => {
    const mcpId = mcpIds.find((id) => id === agent.id) ?? MCP_IDS[agent.id];

    return {
      id: agent.id,
      name: agent.name,
      skillsId: agent.id,
      mcpId,
      projectMcp: Boolean(mcpId && deps.mcp.agents[mcpId].localConfigPath),
    };
  });

  for (const id of mcpIds) {
    if (clients.some((client) => client.mcpId === id)) {
      continue;
    }

    clients.push({
      id,
      name: deps.mcp.agents[id].displayName,
      mcpId: id,
      projectMcp: Boolean(deps.mcp.agents[id].localConfigPath),
    });
  }

  return clients.sort((left, right) => left.name.localeCompare(right.name));
}

export function resolveAiAgents(input: string[], deps: AiDependencies): AiAgent[] {
  const clients = getAiAgents(deps);

  const selected = new Map<string, AiAgent>();

  for (const value of input) {
    const normalized = value.trim().toLowerCase();

    const id = ALIASES[normalized] ?? normalized;

    const client = clients.find((candidate) => candidate.id === id || candidate.mcpId === id);

    if (!client) {
      throw new Error(
        `Unknown AI client: ${value}. Use --list-ai-agents to see available client IDs.`,
      );
    }

    selected.set(client.id, client);
  }

  return [...selected.values()];
}

export async function detectAiAgents(deps: AiDependencies, projectRoot: string): Promise<string[]> {
  const [skills, globalMcp] = await Promise.all([
    deps.skills.detectAgents({ cwd: projectRoot }),
    deps.mcp.detectGlobalAgents(),
  ]);

  const skillIds = new Set(skills.agents.map((agent) => agent.id));

  const mcpIds = new Set([...globalMcp, ...deps.mcp.detectProjectAgents(projectRoot)]);

  return getAiAgents(deps)
    .filter(
      (agent) =>
        (agent.skillsId && skillIds.has(agent.skillsId)) ||
        (agent.mcpId && mcpIds.has(agent.mcpId)),
    )
    .map((agent) => agent.id);
}
