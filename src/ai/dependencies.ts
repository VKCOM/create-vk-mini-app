import type { AiDependencies } from './types';

export async function loadAiDependencies(): Promise<AiDependencies> {
  const skillsPackage = 'skills';

  const mcpPackage = 'add-mcp';

  try {
    const [skills, mcp] = await Promise.all([import(skillsPackage), import(mcpPackage)]);

    return { skills: skills as AiDependencies['skills'], mcp: mcp as AiDependencies['mcp'] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    throw new Error(
      `Could not load AI installers: ${message}\nReinstall create-vk-mini-app with optional dependencies enabled.`,
      { cause: error },
    );
  }
}
