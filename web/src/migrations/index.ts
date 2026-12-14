import * as migration_20261205_032908_initial from './20261205_032908_initial';
import * as migration_20261205_035147_product_source_sizes_notes from './20261205_035147_product_source_sizes_notes';
import * as migration_20261205_042559_order_stock_and_access from './20261205_042559_order_stock_and_access';
import * as migration_20261205_051516_settings_low_stock_threshold from './20261205_051516_settings_low_stock_threshold';
import * as migration_20261205_051922_product_views from './20261205_051922_product_views';
import * as migration_20261205_161220_settings_notify_email from './20261205_161220_settings_notify_email';
import * as migration_20261205_171505_media_storage_fields from './20261205_171505_media_storage_fields';
import * as migration_20261205_172529_order_card_payment from './20261205_172529_order_card_payment';
import * as migration_20261205_204714_order_deuna_payment from './20261205_204714_order_deuna_payment';
import * as migration_20261207_142223_payment_proofs_collection from './20261207_142223_payment_proofs_collection';
import * as migration_20261213_023638_customer_accounts from './20261213_023638_customer_accounts';
import * as migration_20261213_180000_pos_inventory_cashflow from './20261213_180000_pos_inventory_cashflow';
import * as migration_20261213_190000_branches_and_availability from './20261213_190000_branches_and_availability';
import * as migration_20261214_162500_customer_password_reset from './20261214_162500_customer_password_reset';
import * as migration_20261214_181500_products_made_to_order from './20261214_181500_products_made_to_order';

export const migrations = [
  {
    up: migration_20261205_032908_initial.up,
    down: migration_20261205_032908_initial.down,
    name: '20261205_032908_initial',
  },
  {
    up: migration_20261205_035147_product_source_sizes_notes.up,
    down: migration_20261205_035147_product_source_sizes_notes.down,
    name: '20261205_035147_product_source_sizes_notes',
  },
  {
    up: migration_20261205_042559_order_stock_and_access.up,
    down: migration_20261205_042559_order_stock_and_access.down,
    name: '20261205_042559_order_stock_and_access',
  },
  {
    up: migration_20261205_051516_settings_low_stock_threshold.up,
    down: migration_20261205_051516_settings_low_stock_threshold.down,
    name: '20261205_051516_settings_low_stock_threshold',
  },
  {
    up: migration_20261205_051922_product_views.up,
    down: migration_20261205_051922_product_views.down,
    name: '20261205_051922_product_views',
  },
  {
    up: migration_20261205_161220_settings_notify_email.up,
    down: migration_20261205_161220_settings_notify_email.down,
    name: '20261205_161220_settings_notify_email',
  },
  {
    up: migration_20261205_171505_media_storage_fields.up,
    down: migration_20261205_171505_media_storage_fields.down,
    name: '20261205_171505_media_storage_fields',
  },
  {
    up: migration_20261205_172529_order_card_payment.up,
    down: migration_20261205_172529_order_card_payment.down,
    name: '20261205_172529_order_card_payment',
  },
  {
    up: migration_20261205_204714_order_deuna_payment.up,
    down: migration_20261205_204714_order_deuna_payment.down,
    name: '20261205_204714_order_deuna_payment',
  },
  {
    up: migration_20261207_142223_payment_proofs_collection.up,
    down: migration_20261207_142223_payment_proofs_collection.down,
    name: '20261207_142223_payment_proofs_collection',
  },
  {
    up: migration_20261213_023638_customer_accounts.up,
    down: migration_20261213_023638_customer_accounts.down,
    name: '20261213_023638_customer_accounts'
  },
  {
    up: migration_20261213_180000_pos_inventory_cashflow.up,
    down: migration_20261213_180000_pos_inventory_cashflow.down,
    name: '20261213_180000_pos_inventory_cashflow'
  },
  {
    up: migration_20261213_190000_branches_and_availability.up,
    down: migration_20261213_190000_branches_and_availability.down,
    name: '20261213_190000_branches_and_availability'
  },
  {
    up: migration_20261214_162500_customer_password_reset.up,
    down: migration_20261214_162500_customer_password_reset.down,
    name: '20261214_162500_customer_password_reset'
  },
  {
    up: migration_20261214_181500_products_made_to_order.up,
    down: migration_20261214_181500_products_made_to_order.down,
    name: '20261214_181500_products_made_to_order'
  },
];
