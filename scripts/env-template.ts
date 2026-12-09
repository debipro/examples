/**
 * Fills an example's `.env.example` with shared values, keeping its comments,
 * order and the variables it does not share. Only active `NAME=value` lines
 * are replaced; commented-out optional variables stay commented.
 */
export function fillEnvTemplate(template: string, values: Record<string, string>): string {
  return template
    .split('\n')
    .map((line) => {
      const match = /^([A-Z0-9_]+)=/.exec(line);
      if (!match) {
        return line;
      }
      const name = match[1];
      return name in values ? `${name}=${values[name]}` : line;
    })
    .join('\n');
}

/** Values still equal to a placeholder from the root `.env.example`. */
export function placeholderNames(values: Record<string, string>): string[] {
  return Object.entries(values)
    .filter(([, value]) => /^(sk|pk)_test_x+$/.test(value))
    .map(([name]) => name);
}
