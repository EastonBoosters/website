/**
 * Environment configuration
 * Vite exposes environment variables prefixed with VITE_ to the client
 */

export type Environment = 'development' | 'staging' | 'production';

export const environment: Environment =
  (import.meta.env.VITE_ENVIRONMENT as Environment) ||
  (import.meta.env.DEV ? 'development' : 'production');

export const config = {
  apiGatewayUrl: import.meta.env.VITE_API_GATEWAY_URL || '',
  recaptchaSiteKey: import.meta.env.VITE_RECAPTCHA_SITE_KEY || '',
  environment,
  isDevelopment: environment === 'development',
  isStaging: environment === 'staging',
  isProduction: environment === 'production',
} as const;

/**
 * Validates that all required environment variables are set
 */
export function validateEnv(): { isValid: boolean; missingVars: string[] } {
  const missingVars: string[] = [];

  if (!config.apiGatewayUrl || config.apiGatewayUrl.includes('your-api-id')) {
    missingVars.push('VITE_API_GATEWAY_URL');
  }

  return {
    isValid: missingVars.length === 0,
    missingVars,
  };
}

/**
 * Get environment-specific configuration
 */
export function getEnvConfig() {
  return {
    ...config,
    logLevel: config.isDevelopment ? 'debug' : config.isStaging ? 'info' : 'error',
    enableDebugTools: config.isDevelopment || config.isStaging,
    apiTimeout: config.isDevelopment ? 30000 : 10000,
  };
}
