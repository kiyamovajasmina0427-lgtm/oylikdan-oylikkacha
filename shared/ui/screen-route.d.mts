export type Screen='overview'|'plan'|'insight'|'protection'|'support'|'transactions'|'simulator'|'calendar'|'goals'|'debts'|'analytics'|'family';
export const SCREENS:readonly Screen[];
export function screenFromHash(hash:unknown):Screen;
export function screenHref(screen:Screen):string;
