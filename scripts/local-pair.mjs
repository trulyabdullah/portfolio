import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

// Public Turnstile testing secret. Never overwrite a developer's existing configuration.
if (!existsSync('.dev.vars')) {
  writeFileSync('.dev.vars', 'TURNSTILE_SECRET=1x0000000000000000000000000000000AA\nRATE_SALT='+
    randomBytes(32).toString('hex')+'\n', {flag:'wx',mode:0o600});
}
