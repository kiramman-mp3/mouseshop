import type { GlobalConfig } from 'payload'

import { isOwner, isStaff, isStaffField } from '../access/roles'
import { provinciaOptions } from '../lib/ecuador'
import { CACHE_TAGS, revalidateStore } from '../lib/store/cache'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Configuración',
  admin: { group: 'Administración' },
  access: {
    read: isStaff,
    update: isOwner,
  },
  hooks: {
    afterChange: [() => revalidateStore(CACHE_TAGS.settings)],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Tienda',
          fields: [
            { name: 'whatsapp', label: 'WhatsApp de la tienda', type: 'text', defaultValue: '0996440430' },
            {
              name: 'address',
              label: 'Dirección',
              type: 'text',
              defaultValue: 'Av. Eloy Alfaro y Montalvo, a 50 m de la gasolinera Más Gas, Quero, Tungurahua',
            },
            { name: 'hours', label: 'Horario', type: 'text' },
            {
              name: 'notifyEmail',
              label: 'Correo para avisos de la tienda',
              type: 'email',
              // La configuración es pública (la web la lee); este correo no.
              access: { read: isStaffField },
              admin: { description: 'Aquí llega un aviso por cada pedido nuevo y cada solicitud de Miami. Déjalo vacío para no recibirlos.' },
            },
            {
              name: 'lowStockThreshold',
              label: 'Avisar stock bajo desde (unidades)',
              type: 'number',
              min: 0,
              defaultValue: 1,
              admin: { description: 'El inicio del panel avisa cuando a un producto le quedan estas unidades o menos, sumando todas sus tallas.' },
            },
            {
              name: 'social',
              label: 'Redes',
              type: 'group',
              fields: [
                { name: 'facebook', type: 'text' },
                { name: 'tiktok', type: 'text' },
                { name: 'instagram', type: 'text' },
              ],
            },
          ],
        },
        {
          label: 'Pagos',
          fields: [
            {
              name: 'deuna',
              label: 'DeUna!',
              type: 'group',
              fields: [
                { name: 'holder', label: 'Titular', type: 'text' },
                { name: 'phone', label: 'Número', type: 'text' },
                { name: 'qr', label: 'Código QR', type: 'upload', relationTo: 'media' },
              ],
            },
            {
              name: 'bankAccounts',
              label: 'Cuentas para transferencia',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'bank', label: 'Banco', type: 'text', required: true },
                    {
                      name: 'type',
                      label: 'Tipo',
                      type: 'select',
                      options: [
                        { label: 'Ahorros', value: 'ahorros' },
                        { label: 'Corriente', value: 'corriente' },
                      ],
                    },
                    { name: 'number', label: 'Número', type: 'text', required: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'holder', label: 'Titular', type: 'text', required: true },
                    { name: 'idNumber', label: 'Cédula / RUC', type: 'text' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Envíos',
          fields: [
            { name: 'freeShippingFrom', label: 'Envío gratis desde (USD)', type: 'number', min: 0 },
            {
              name: 'shippingZones',
              label: 'Tarifas de Servientrega',
              type: 'array',
              labels: { singular: 'Zona', plural: 'Zonas' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', label: 'Zona', type: 'text', required: true, admin: { placeholder: 'Local, Sierra centro…' } },
                    { name: 'price', label: 'Precio (USD)', type: 'number', required: true, min: 0 },
                    { name: 'days', label: 'Días estimados', type: 'text' },
                  ],
                },
                { name: 'provinces', label: 'Provincias', type: 'select', hasMany: true, options: provinciaOptions },
              ],
            },
          ],
        },
        {
          label: 'Pedidos desde Miami',
          fields: [
            {
              name: 'miami',
              type: 'group',
              admin: {
                description:
                  'Valores por defecto de la cotización. Confirma tarifas e impuestos con tu courier: cambian según las reglas vigentes.',
              },
              fields: [
                { name: 'enabled', label: 'Recibir solicitudes', type: 'checkbox', defaultValue: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'courierName', label: 'Courier', type: 'text' },
                    { name: 'courierRatePerLb', label: 'Flete por lb (USD)', type: 'number', min: 0 },
                    { name: 'usTaxPct', label: 'Impuesto EE. UU. (%)', type: 'number', min: 0, defaultValue: 7 },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'importTaxPct', label: 'Impuestos importación estimados (%)', type: 'number', min: 0 },
                    { name: 'marginPct', label: 'Margen (%)', type: 'number', min: 0 },
                    { name: 'minMargin', label: 'Ganancia mínima (USD)', type: 'number', min: 0 },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'depositPct', label: 'Anticipo (%)', type: 'number', min: 0, max: 100, defaultValue: 50 },
                    { name: 'quoteValidHours', label: 'Vigencia de la cotización (horas)', type: 'number', min: 1, defaultValue: 48 },
                    { name: 'deliveryTime', label: 'Tiempo estimado de entrega', type: 'text', admin: { placeholder: '10 a 15 días hábiles' } },
                  ],
                },
                { name: 'terms', label: 'Condiciones del servicio', type: 'textarea' },
              ],
            },
          ],
        },
      ],
    },
  ],
}
