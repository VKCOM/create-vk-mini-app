import path from 'node:path';
import type { AgentServers, AgentType } from 'add-mcp';
import { isProjectPath, pathExists } from './files';
import type { AiAgent, AiDependencies, SetupResult } from './types';

export const VK_MCP_SERVERS = [
  { name: 'vk-dev-mcp', packageName: '@vkontakte/dev-mcp', bin: 'dev-mcp', label: 'VK Dev MCP' },
  { name: 'vkui', packageName: '@vkontakte/vkui-mcp', bin: 'vkui-mcp', label: 'VKUI MCP' },
] as const;

type Server = (typeof VK_MCP_SERVERS)[number];

function commandParts(config: Record<string, unknown>): { command: string; args: string[] } {
  const parts = Array.isArray(config.command) ? config.command : [];

  const command = typeof config.command === 'string' ? config.command : config.cmd ?? parts[0];

  return {
    command: typeof command === 'string' ? command : '',
    args: (Array.isArray(config.args) ? config.args : parts.slice(1)).filter(
      (argument): argument is string => typeof argument === 'string',
    ),
  };
}

function executable(command: string): string {
  return path
    .basename(command)
    .replace(/\.(?:cmd|exe)$/i, '')
    .toLowerCase();
}

function packageServer(spec: string): Server | undefined {
  return VK_MCP_SERVERS.find(
    (server) =>
      spec === server.packageName ||
      (spec.startsWith(`${server.packageName}@`) &&
        /^[^\s:/]+$/.test(spec.slice(server.packageName.length + 1))),
  );
}

function packageIdentity(config: Record<string, unknown>): string | undefined {
  const { command, args } = commandParts(config);

  const launcher = executable(command);

  let invocation = args;

  if (['pnpm', 'yarn', 'bun'].includes(launcher)) {
    if (args[0] !== 'dlx' && !(launcher === 'bun' && args[0] === 'x')) {
      return;
    }

    invocation = args.slice(1);
  } else if (launcher === 'npm') {
    if (args[0] !== 'exec') {
      return;
    }

    invocation = args.slice(1);
  } else if (launcher !== 'npx' && launcher !== 'bunx') {
    return;
  }

  while (['-y', '--yes', '--'].includes(invocation[0])) {
    invocation = invocation.slice(1);
  }

  if (invocation.some((argument) => ['auth', '--help', '--version'].includes(argument))) {
    return;
  }

  const first = invocation[0];

  if (!first) {
    return;
  }

  const direct = packageServer(first);

  if (direct) {
    return direct.packageName;
  }

  const spec = first.startsWith('--package=')
    ? first.slice('--package='.length)
    : first === '--package' || first === '-p'
    ? invocation[1]
    : undefined;

  const selected = spec ? packageServer(spec) : undefined;

  const offset = first.startsWith('--package=') ? 1 : 2;

  const bin = invocation.slice(offset).find((argument) => argument !== '--');

  return selected && bin === selected.bin ? selected.packageName : undefined;
}

async function clientSettings(
  projectRoot: string,
  agentId: AgentType,
  deps: AiDependencies,
): Promise<AgentServers[]> {
  const scopes = await Promise.all([
    deps.mcp.listInstalledServers({ cwd: projectRoot, agents: [agentId], global: true }),
    deps.mcp.agents[agentId].localConfigPath
      ? deps.mcp.listInstalledServers({ cwd: projectRoot, agents: [agentId] })
      : Promise.resolve([]),
  ]);

  if (
    scopes[0].length !== 1 ||
    (deps.mcp.agents[agentId].localConfigPath && scopes[1].length !== 1)
  ) {
    throw new Error('The client configuration sources could not be inspected.');
  }

  const settings = scopes.flat();

  for (const entry of settings) {
    if (entry.error) {
      throw new Error(entry.error);
    }

    if (!entry.configPath || (!entry.detected && (await pathExists(entry.configPath)))) {
      throw new Error('Existing client settings could not be inspected.');
    }
  }

  return settings;
}

function existingConnection(settings: AgentServers[], server: Server): SetupResult | undefined {
  const connections = settings.flatMap((entry) => entry.servers);

  const matches = connections.filter(
    (connection) => packageIdentity(connection.config) === server.packageName,
  );

  if (matches.length) {
    const disabled = matches.some(
      (connection) => connection.config.disabled === true || connection.config.enabled === false,
    );

    const shadowed = matches.some(
      (connection) =>
        connection.scope === 'global' &&
        connections.some(
          (other) =>
            other.scope === 'local' &&
            other.serverName === connection.serverName &&
            packageIdentity(other.config) !== server.packageName,
        ),
    );

    return {
      name: server.label,
      status: disabled || shadowed ? 'manual' : 'existing',
      message:
        disabled || shadowed
          ? 'Existing connection is disabled or overridden; review it in your client.'
          : `Preserved ${matches
              .map((connection) => `${connection.serverName} (${connection.scope})`)
              .join(', ')}.`,
    };
  }

  if (connections.some((connection) => connection.serverName === server.name)) {
    return {
      name: server.label,
      status: 'manual',
      message: 'The server name is already in use; the existing connection was preserved.',
    };
  }
}

async function installConnection(
  projectRoot: string,
  agentId: AgentType,
  server: Server,
  deps: AiDependencies,
): Promise<SetupResult> {
  try {
    const settings = await clientSettings(projectRoot, agentId, deps);

    const existing = existingConnection(settings, server);

    if (existing) {
      return existing;
    }

    const local = settings.find((entry) => entry.scope === 'local');

    if (!local || !(await isProjectPath(local.configPath, projectRoot))) {
      return {
        name: server.label,
        status: 'manual',
        message:
          'This client has no writable project MCP configuration; user settings were preserved.',
      };
    }

    const result = deps.mcp.upsertServer(
      agentId,
      server.name,
      { command: 'npx', args: ['-y', server.packageName] },
      { cwd: projectRoot, local: true },
    );

    return {
      name: server.label,
      status: result.success ? 'installed' : 'manual',
      message: result.success
        ? `Added to ${result.path}.`
        : result.error || 'Could not add this connection; configure it manually.',
    };
  } catch (error) {
    return {
      name: server.label,
      status: 'manual',
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function installMcpServers(
  projectRoot: string,
  agent: AiAgent,
  deps: AiDependencies,
): Promise<SetupResult[]> {
  const agentId = agent.mcpId;

  if (!agentId) {
    return VK_MCP_SERVERS.map((server) => ({
      name: `${agent.name}: ${server.label}`,
      status: 'manual',
      message: 'MCP setup is not supported for this client; use the manual instructions.',
    }));
  }

  const results: SetupResult[] = [];

  for (const server of VK_MCP_SERVERS) {
    const result = await installConnection(projectRoot, agentId, server, deps);

    results.push({ ...result, name: `${agent.name}: ${result.name}` });
  }

  return results;
}
