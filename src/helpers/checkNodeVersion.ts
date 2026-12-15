import { engines } from '../../package.json';

export function checkNodeVersion() {
  const minimumVersion = engines.node.replace(/^>=/, '');

  const [minimumMajor, minimumMinor, minimumPatch] = minimumVersion.split('.').map(Number);

  const [major, minor, patch] = process.versions.node.split('.').map(Number);

  if (
    major > minimumMajor ||
    (major === minimumMajor &&
      (minor > minimumMinor || (minor === minimumMinor && patch >= minimumPatch)))
  ) {
    return;
  }

  throw new Error(
    `create-vk-mini-app requires Node.js ${minimumVersion} or later. Current version: ${process.versions.node}. Update Node.js before creating a project.`,
  );
}
