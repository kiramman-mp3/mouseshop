import type { CollectionConfig } from 'payload'

import { isOwner, isStaff, neverField } from '../access/roles'
import { provinciaOptions } from '../lib/ecuador'

export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Cliente', plural: 'Clientes' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'email', 'hasAccount', 'city', 'province'],
    group: 'Ventas',
    listSearchableFields: ['name', 'phone', 'email', 'idNumber'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isOwner },
  fields: [
    { name: 'name', label: 'Nombre completo', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'phone', label: 'WhatsApp / teléfono', type: 'text', required: true, index: true },
        { name: 'email', label: 'Correo', type: 'email', index: true },
        { name: 'idNumber', label: 'Cédula o RUC', type: 'text', admin: { description: 'Para la factura.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'province', label: 'Provincia', type: 'select', options: provinciaOptions },
        { name: 'city', label: 'Ciudad', type: 'text' },
      ],
    },
    { name: 'address', label: 'Dirección', type: 'textarea' },
    {
      name: 'savedAddresses',
      label: 'Direcciones guardadas',
      type: 'array',
      labels: { singular: 'Dirección', plural: 'Direcciones' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', label: 'Etiqueta', type: 'text', required: true, admin: { placeholder: 'Casa, Trabajo…' } },
            { name: 'recipientName', label: 'Quién recibe', type: 'text', required: true },
            { name: 'phone', label: 'Celular', type: 'text', required: true },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'province', label: 'Provincia', type: 'select', required: true, options: provinciaOptions },
            { name: 'city', label: 'Ciudad', type: 'text', required: true },
          ],
        },
        { name: 'address', label: 'Dirección completa', type: 'textarea', required: true },
        { name: 'reference', label: 'Referencia', type: 'text' },
        { name: 'isDefault', label: 'Dirección principal', type: 'checkbox', defaultValue: false },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'preferredDeliveryMethod',
          label: 'Entrega preferida',
          type: 'select',
          options: [
            { label: 'Envío por Servientrega', value: 'servientrega' },
            { label: 'Retiro en la tienda (Quero)', value: 'retiro' },
          ],
        },
        {
          name: 'preferredPaymentMethod',
          label: 'Método de pago preferido',
          type: 'select',
          options: [
            { label: 'Contra entrega', value: 'contra-entrega' },
            { label: 'DeUna!', value: 'deuna' },
            { label: 'Transferencia', value: 'transferencia' },
            { label: 'En el local', value: 'local' },
            { label: 'Tarjeta (PayPhone)', value: 'tarjeta' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'hasAccount',
          label: 'Tiene cuenta web',
          type: 'checkbox',
          defaultValue: false,
          access: { update: neverField },
          admin: { readOnly: true },
        },
        {
          name: 'emailVerified',
          label: 'Correo confirmado',
          type: 'checkbox',
          defaultValue: false,
          access: { update: neverField },
          admin: { readOnly: true },
        },
        {
          name: 'emailVerifiedAt',
          label: 'Confirmado el',
          type: 'date',
          access: { update: neverField },
          admin: { readOnly: true },
        },
      ],
    },
    {
      name: 'passwordHash',
      type: 'text',
      access: { read: neverField, update: neverField },
      admin: { hidden: true },
    },
    {
      name: 'verificationToken',
      type: 'text',
      access: { read: neverField, update: neverField },
      admin: { hidden: true },
    },
    {
      name: 'verificationExpires',
      type: 'date',
      access: { read: neverField, update: neverField },
      admin: { hidden: true },
    },
    {
      name: 'resetPasswordToken',
      type: 'text',
      index: true,
      access: { read: neverField, update: neverField },
      admin: { hidden: true },
    },
    {
      name: 'resetPasswordExpires',
      type: 'date',
      access: { read: neverField, update: neverField },
      admin: { hidden: true },
    },
    { name: 'notes', label: 'Notas internas', type: 'textarea' },
  ],
}
