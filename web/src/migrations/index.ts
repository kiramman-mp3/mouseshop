import * as migration_20261205_032908_initial from './20261205_032908_initial';
import * as migration_20261205_035147_product_source_sizes_notes from './20261205_035147_product_source_sizes_notes';

export const migrations = [
  {
    up: migration_20261205_032908_initial.up,
    down: migration_20261205_032908_initial.down,
    name: '20261205_032908_initial',
  },
  {
    up: migration_20261205_035147_product_source_sizes_notes.up,
    down: migration_20261205_035147_product_source_sizes_notes.down,
    name: '20261205_035147_product_source_sizes_notes'
  },
];
