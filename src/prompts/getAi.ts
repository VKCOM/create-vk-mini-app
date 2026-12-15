import chalk from 'chalk';
import prompts from 'prompts';
import { onCancel } from '../helpers';
import { PromptFunction } from '../types';

export const getAi: PromptFunction = async function (config) {
  if (config.ai !== undefined) {
    return config;
  }

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return { ...config, ai: false };
  }

  const { ai } = await prompts(
    {
      type: 'confirm',
      name: 'ai',
      message: chalk.white.bold('Set up AI tools (VK skills and MCP servers)?'),
      initial: true,
    },
    { onCancel },
  );

  return { ...config, ai: Boolean(ai) };
};
