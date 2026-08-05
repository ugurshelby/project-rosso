export type DashboardAlert =
  | { kind: 'spotify_cooldown'; remainingSeconds: number }
  | { kind: 'sync_delay'; hoursSinceSync: number }
