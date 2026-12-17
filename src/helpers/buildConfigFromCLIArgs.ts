import minimist from 'minimist';
import { Config, LANG } from '../types';

function formatTargetDir(targetDir: string | undefined) {
  return targetDir?.trim().replace(/\/+$/g, '');
}

function parseAiChoice(raw?: string): Config['ai'] {
  if (!raw) {
    return undefined;
  }

  const value = raw.includes('=') ? raw.slice(raw.indexOf('=') + 1).trim() : undefined;

  if (raw.startsWith('--no-ai')) {
    return value === 'false';
  }

  if (value === undefined || value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  if (!value) {
    throw new Error('Use --ai without "=" to choose AI tools interactively.');
  }

  return value;
}

export function buildConfigFromCLIArgs(args: string[] = process.argv.slice(2)): Config {
  const argv = minimist<{
    't'?: string;
    'template'?: string;
    'typescript'?: boolean;
    'list-ai-agents'?: boolean;
  }>(args, { string: ['_'], boolean: ['ai', 'list-ai-agents'] });

  const endOfOptions = args.indexOf('--');

  const aiFlag = args
    .slice(0, endOfOptions < 0 ? args.length : endOfOptions)
    .filter((arg) => /^--(?:no-)?ai(?:=|$)/.test(arg))
    .pop();

  const argTargetDir = formatTargetDir(argv._[0]);

  const argTemplate = argv.template || argv.t;

  const argTypescript = argv.typescript;

  const argProjectName = argv.projectName;

  return {
    lang: argTypescript ? LANG.typescript : undefined,
    template: argTemplate,
    projectName: argProjectName,
    directoryName: argTargetDir,
    ai: parseAiChoice(aiFlag),
    listAiAgents: argv['list-ai-agents'],
  };
}
