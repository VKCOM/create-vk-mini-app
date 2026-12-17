import prompts from 'prompts';
import type { Config } from '../types';
import { detectAiAgents, getAiAgents, resolveAiAgents } from './agents';
import { loadAiDependencies } from './dependencies';
import { installMcpServers } from './mcp';
import { installSkillPacks } from './skills';
import type { AiAgent, AiDependencies, SetupResult } from './types';

function describeCapabilities(agent: AiAgent): string {
  if (agent.skillsId && agent.projectMcp) {
    return 'skills + MCP';
  }

  if (agent.skillsId) {
    return 'skills; MCP manually';
  }

  return agent.projectMcp ? 'MCP; skills manually' : 'manual setup';
}

export async function showAiAgents(): Promise<void> {
  const deps = await loadAiDependencies();

  console.log('AI clients: ID — name — project setup\n');

  for (const agent of getAiAgents(deps)) {
    console.log(`${agent.id} — ${agent.name} — ${describeCapabilities(agent)}`);
  }

  console.log('\nExample: --ai=cursor,codex');
}

async function chooseAgents(
  projectRoot: string,
  deps: AiDependencies,
): Promise<string[] | undefined> {
  const detected = new Set(await detectAiAgents(deps, projectRoot).catch(() => []));

  const choices = getAiAgents(deps)
    .sort((left, right) => Number(detected.has(right.id)) - Number(detected.has(left.id)))
    .map((agent) => ({
      title: `${agent.name}${detected.has(agent.id) ? ' (detected)' : ''}`,
      description: describeCapabilities(agent),
      value: agent.id,
      selected: false,
    }));

  const answer = await prompts({
    type: 'multiselect',
    name: 'agents',
    message: 'Choose your AI clients',
    choices,
    min: 1,
    hint: '↑/↓ move · Space select · Enter confirm · Select at least one',
    instructions: false,
  });

  return answer.agents;
}

function showManualInstructions() {
  console.warn('Manual setup: https://dev.vk.ru/ru/development/mcp');
  console.warn('VKUI setup: https://vkui.io/overview/mcp/');
}

function showResults(results: SetupResult[]) {
  for (const result of results) {
    const marker = result.status === 'manual' ? '!' : '✓';

    const message = `  ${marker} ${result.name}: ${result.message}`;

    if (result.status === 'manual') {
      console.warn(message);
    } else {
      console.log(message);
    }
  }

  if (results.some((result) => result.status === 'manual')) {
    showManualInstructions();
  }
}

async function installTools(projectRoot: string, choice: true | string) {
  const deps = await loadAiDependencies();

  let selection: string[] | undefined;

  if (typeof choice === 'string') {
    selection = choice.split(',').map((agent) => agent.trim());
  } else {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      throw new Error('Specify AI clients with --ai=cursor,codex.');
    }

    selection = await chooseAgents(projectRoot, deps);
  }

  if (!selection?.length) {
    return;
  }

  const agents = resolveAiAgents(selection, deps);

  console.log('Setting up VK and VKUI tools...');
  showResults(await installSkillPacks(projectRoot, agents, deps));
  for (const agent of agents) {
    showResults(await installMcpServers(projectRoot, agent, deps));
  }

  console.log('Reload or enable the MCP connections in your client if needed.');
}

export async function setupAi(
  projectRoot: string,
  choice: Config['ai'],
  failOnError = false,
): Promise<void> {
  if (!choice) {
    return;
  }

  try {
    await installTools(projectRoot, choice);
  } catch (error) {
    console.warn(error instanceof Error ? error.message : String(error));
    showManualInstructions();

    if (failOnError) {
      process.exitCode = 1;
    }
  }
}
