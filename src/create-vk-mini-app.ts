#!/usr/bin/env node

import path from 'node:path';
import { setupAi, showAiAgents } from './ai/setupAi';

import { getLang, getProjectName, getTemplate, getDirectoryName, getAi } from './prompts';
import {
  pipePrompts,
  buildConfigFromCLIArgs,
  copyTemplate,
  showCopySuccessInfo,
  checkNodeVersion,
} from './helpers';

async function createVkMiniApp() {
  checkNodeVersion();

  const initialConfig = buildConfigFromCLIArgs();

  if (initialConfig.listAiAgents) {
    await showAiAgents();

    return;
  }

  const currentWorkingDir = process.cwd();

  const templateConfig = await pipePrompts(
    getDirectoryName,
    getProjectName,
    getLang,
    getTemplate,
    getAi,
  )(initialConfig);

  if (!templateConfig) {
    return;
  }

  const projectRoot = path.join(currentWorkingDir, templateConfig.directoryName);

  copyTemplate(templateConfig, projectRoot);
  await setupAi(projectRoot, templateConfig.ai, Boolean(initialConfig.ai));
  showCopySuccessInfo(projectRoot);
}

createVkMiniApp().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
