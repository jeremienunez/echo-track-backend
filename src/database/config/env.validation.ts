/**
 * Variables sans lesquelles l'API ne peut pas fonctionner.
 */
const REQUIRED_VARIABLES = ['DATABASE_URL', 'JWT_SECRET'];

/**
 * Valeurs utilisées quand la variable est absente. Sans elles, la signature
 * des jetons échoue et chaque connexion répond par une erreur 500.
 */
const DEFAULTS = {
  JWT_EXPIRATION: '1h',
  FRONTEND_URL: 'http://localhost:4000',
};

/**
 * Vérifie l'environnement au démarrage, pour échouer tout de suite avec un
 * message clair plutôt qu'à la première requête.
 */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const missing = REQUIRED_VARIABLES.filter((name) => !config[name]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')} (see .env.example)`,
    );
  }

  const defaults = Object.entries(DEFAULTS).filter(([name]) => !config[name]);
  return { ...config, ...Object.fromEntries(defaults) };
}
