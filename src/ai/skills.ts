import type { SkillSource } from 'skills';
import type { AiAgent, AiDependencies, SetupResult } from './types';

const SKILL_PACKS = [
  { name: 'VK Mini Apps', source: 'VKCOM/vk-dev-agent-kit' },
  { name: 'VKUI', source: 'https://vkui.io' },
] as const;

async function installSkillsForAgent(
  projectRoot: string,
  agent: AiAgent,
  source: SkillSource,
  deps: AiDependencies,
): Promise<SetupResult[]> {
  if (!agent.skillsId) {
    throw new Error('Automatic skills installation is unavailable for this client.');
  }

  const visible = await deps.skills.listSkills({
    cwd: projectRoot,
    scope: 'all',
    agents: [agent.skillsId],
  });

  const existing = new Set(
    visible.skills
      .filter(
        (skill) =>
          skill.status !== 'missing' &&
          skill.targets.some((target) => target.agent === agent.skillsId),
      )
      .map((skill) => skill.name),
  );

  const results: SetupResult[] = [];

  const missing: string[] = [];

  for (const skill of source.skills) {
    if (existing.has(skill.name)) {
      results.push({
        name: `${agent.name}: ${skill.name}`,
        status: 'existing',
        message: 'Existing skill preserved.',
      });
    } else {
      missing.push(skill.name);
    }
  }

  if (!missing.length) {
    return results;
  }

  const outcome = await deps.skills.installSkills(source, {
    cwd: projectRoot,
    agents: [agent.skillsId],
    skills: missing,
    scope: 'project',
    mode: 'copy',
    lockfile: true,
    telemetry: false,
    gitignore: false,
    duplicates: 'error',
    symlinks: 'reject',
    config: { audit: false, telemetry: false },
  });

  for (const skill of outcome.installed) {
    results.push({
      name: `${agent.name}: ${skill.skill}`,
      status: 'installed',
      message: `Installed in ${skill.path}.`,
    });
  }

  for (const skill of outcome.skipped) {
    results.push({
      name: `${agent.name}: ${skill.skill}`,
      status: 'manual',
      message: `Skill installation was skipped: ${skill.reason}.`,
    });
  }

  for (const skill of outcome.failed) {
    results.push({
      name: `${agent.name}: ${skill.skill}`,
      status: 'manual',
      message: skill.message,
    });
  }

  return results;
}

export async function installSkillPacks(
  projectRoot: string,
  agents: AiAgent[],
  deps: AiDependencies,
): Promise<SetupResult[]> {
  const results: SetupResult[] = [];

  for (const pack of SKILL_PACKS) {
    let source: SkillSource | undefined;

    try {
      source = await deps.skills.resolveSource(pack.source, {
        cwd: projectRoot,
        config: { audit: false, telemetry: false },
      });
      for (const agent of agents) {
        try {
          results.push(...(await installSkillsForAgent(projectRoot, agent, source, deps)));
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Skills setup failed.';

          results.push({
            name: `${agent.name}: ${pack.name} skills`,
            status: 'manual',
            message: `${message} Run npx skills add ${pack.source}.`,
          });
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      results.push({
        name: `${pack.name} skills`,
        status: 'manual',
        message: `${message} Run npx skills add ${pack.source}.`,
      });
    } finally {
      await source?.dispose();
    }
  }

  return results;
}
