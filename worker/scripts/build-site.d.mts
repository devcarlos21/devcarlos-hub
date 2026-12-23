// Types for the Node build script, so the Worker-typed test suite can import it
// without pulling @types/node into the Worker's type environment.
type EnvLike = Record<string, string | undefined>;
export declare const REQUIRED: Record<'SITE_URL' | 'VITE_TURNSTILE_SITE_KEY', string>;
export declare function collectEnv(processEnv: EnvLike, readDotenv?: (file: string) => string | null): Record<string, string>;
export declare function checkSiteEnv(env: EnvLike): string[];
