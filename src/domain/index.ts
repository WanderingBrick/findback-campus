/**
 * Pure domain layer entry point (zero UI dependencies).
 * Types, text similarity, Haversine distance, privacy stripping and the five-factor
 * matching engine. Verification and the state machine arrive in Stage 6.
 */

export * from './types';
export * from './similarity';
export * from './geo';
export * from './privacy';
export * from './matching';
export * from './search';
export * from './publish';
export * from './verification';
export * from './stateMachine';
