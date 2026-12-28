// Standalone coursework builds may use a local LAN API; never allow arbitrary HTTP hosts.
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');
module.exports = function withLanApi(config) {
  const api = new URL(process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000');
  const local =
    /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(
      api.hostname,
    );
  if (api.protocol !== 'https:' && !(api.protocol === 'http:' && local))
    throw new Error(
      'Use HTTPS for a public API; HTTP is allowed only for a local LAN development host.',
    );
  config = withAndroidManifest(config, (mod) => {
    mod.modResults.manifest.application[0].$['android:networkSecurityConfig'] =
      '@xml/cinema_network_security';
    return mod;
  });
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const folder = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      await fs.mkdir(folder, { recursive: true });
      const domain =
        api.protocol === 'http:'
          ? `\n  <domain-config cleartextTrafficPermitted="true"><domain includeSubdomains="false">${api.hostname}</domain></domain-config>`
          : '';
      await fs.writeFile(
        path.join(folder, 'cinema_network_security.xml'),
        `<?xml version="1.0" encoding="utf-8"?>\n<network-security-config>\n  <base-config cleartextTrafficPermitted="false"/>${domain}\n</network-security-config>\n`,
      );
      // Debug connects to Metro through emulator host mapping or adb reverse.
      // Release only gets the API exception above.
      const metro =
        '\n  <domain-config cleartextTrafficPermitted="true"><domain>localhost</domain><domain>127.0.0.1</domain><domain>10.0.2.2</domain></domain-config>';
      const debugDomain = ['localhost', '127.0.0.1', '10.0.2.2'].includes(api.hostname)
        ? ''
        : domain;
      for (const variant of ['debug', 'debugOptimized']) {
        const debugFolder = path.join(
          mod.modRequest.platformProjectRoot,
          'app/src',
          variant,
          'res/xml',
        );
        await fs.mkdir(debugFolder, { recursive: true });
        await fs.writeFile(
          path.join(debugFolder, 'cinema_network_security.xml'),
          `<?xml version="1.0" encoding="utf-8"?>\n<network-security-config>\n  <base-config cleartextTrafficPermitted="false"/>${debugDomain}${metro}\n</network-security-config>\n`,
        );
      }
      return mod;
    },
  ]);
};
