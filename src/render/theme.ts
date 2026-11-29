import type { Owner } from '../sim/types';

export const theme = {
  background: '#0b0e17',
  owner: {
    player: '#3b82f6',
    enemy: '#ef4444',
    neutral: '#8b93a3',
  } satisfies Record<Owner, string>,
  text: '#ffffff',
  label: '#9aa3b5',
  font: 'system-ui, sans-serif',
};
