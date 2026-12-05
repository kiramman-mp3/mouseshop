import * as migration_20261205_032908_initial from './20261205_032908_initial';

export const migrations = [
  {
    up: migration_20261205_032908_initial.up,
    down: migration_20261205_032908_initial.down,
    name: '20261205_032908_initial'
  },
];
