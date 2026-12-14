import type { AccessArgs, FieldAccess } from 'payload'
import { describe, expect, it } from 'vitest'

import { hasRole, isOwner, isStaff, isStaffField, neverField, type Role } from '@/access/roles'
import { Branches } from '@/collections/Branches'
import { CashflowEntries } from '@/collections/CashflowEntries'
import { Customers } from '@/collections/Customers'
import { InStoreSales } from '@/collections/InStoreSales'
import { InventoryMovements } from '@/collections/InventoryMovements'
import { Orders } from '@/collections/Orders'
import { Products } from '@/collections/Products'
import { Users } from '@/collections/Users'
import { Settings } from '@/globals/Settings'

const asReq = (user: { id: number; role: Role } | null) => ({ user }) as unknown as AccessArgs['req']

describe('control de acceso y permisos', () => {
  it('bloquea la edición masiva o anónima de usuarios (undefined !== undefined)', () => {
    expect(Users.disableBulkEdit).toBe(true)
    const update = Users.access!.update!
    // Caso crítico: PATCH /api/users?where[...] sin sesión (user = null, id = undefined)
    expect(update({ req: asReq(null), id: undefined } as AccessArgs)).toBe(false)
    expect(update({ req: asReq(null), id: 1 } as AccessArgs)).toBe(false)
    // Un vendedor solo puede editar su propia ficha, nunca sin id ni la de otro usuario
    expect(update({ req: asReq({ id: 7, role: 'vendedor' }), id: undefined } as AccessArgs)).toBe(false)
    expect(update({ req: asReq({ id: 7, role: 'vendedor' }), id: 1 } as AccessArgs)).toBe(false)
    expect(update({ req: asReq({ id: 7, role: 'vendedor' }), id: 7 } as AccessArgs)).toBe(true)
    // El dueño puede administrar cualquier usuario
    expect(update({ req: asReq({ id: 1, role: 'dueno' }), id: 7 } as AccessArgs)).toBe(true)
  })

  it('restringe Configuración al personal y su edición solo al dueño', () => {
    expect(Settings.access!.read!({ req: asReq(null) } as AccessArgs)).toBe(false)
    expect(Settings.access!.read!({ req: asReq({ id: 2, role: 'vendedor' }) } as AccessArgs)).toBe(true)
    expect(Settings.access!.update!({ req: asReq({ id: 2, role: 'vendedor' }) } as AccessArgs)).toBe(false)
    expect(Settings.access!.update!({ req: asReq({ id: 1, role: 'dueno' }) } as AccessArgs)).toBe(true)
  })

  it('oculta borradores y visitas al público y evita que el formulario pise las visitas', () => {
    expect(Products.access!.read!({ req: asReq(null) } as AccessArgs)).toEqual({
      status: { in: ['publicado', 'agotado'] },
    })
    expect(Products.access!.read!({ req: asReq({ id: 2, role: 'vendedor' }) } as AccessArgs)).toBe(true)

    const views = Products.fields.find((f) => 'name' in f && f.name === 'views') as {
      access?: { read?: FieldAccess; update?: FieldAccess }
    }
    expect(views.access?.read?.({ req: asReq(null) } as Parameters<FieldAccess>[0])).toBe(false)
    expect(views.access?.read?.({ req: asReq({ id: 2, role: 'vendedor' }) } as Parameters<FieldAccess>[0])).toBe(true)
    expect(views.access?.update?.({ req: asReq({ id: 1, role: 'dueno' }) } as Parameters<FieldAccess>[0])).toBe(false)
  })

  it('impide modificar por API campos calculados o reservados de pedidos', () => {
    for (const name of ['orderNumber', 'stockReserved', 'accessToken']) {
      const field = Orders.fields.find((f) => 'name' in f && f.name === name) as {
        access?: { update?: FieldAccess }
      }
      expect(field.access?.update).toBe(neverField)
    }
    expect(hasRole({ role: 'dueno' }, 'dueno')).toBe(true)
    expect(isOwner({ req: asReq(null) } as AccessArgs)).toBe(false)
    expect(isStaff({ req: asReq({ id: 2, role: 'vendedor' }) } as AccessArgs)).toBe(true)
    expect(isStaffField({ req: asReq(null) } as Parameters<FieldAccess>[0])).toBe(false)
  })

  it('mantiene ventas en local, Kardex y flujo de caja estrictamente privados del negocio', () => {
    for (const col of [InStoreSales, InventoryMovements, CashflowEntries]) {
      expect(col.access!.read!({ req: asReq(null) } as AccessArgs)).toBe(false)
      expect(col.access!.create!({ req: asReq(null) } as AccessArgs)).toBe(false)
      expect(col.access!.update!({ req: asReq(null) } as AccessArgs)).toBe(false)
      expect(col.access!.delete!({ req: asReq(null) } as AccessArgs)).toBe(false)
      expect(col.access!.read!({ req: asReq({ id: 2, role: 'vendedor' }) } as AccessArgs)).toBe(true)
      expect(col.access!.delete!({ req: asReq({ id: 2, role: 'vendedor' }) } as AccessArgs)).toBe(false)
      expect(col.access!.delete!({ req: asReq({ id: 1, role: 'dueno' }) } as AccessArgs)).toBe(true)
    }
    // El Kardex de inventario es inmutable (no permite editar movimientos pasados)
    expect(InventoryMovements.access!.update!({ req: asReq({ id: 1, role: 'dueno' }) } as AccessArgs)).toBe(false)

    // Sucursales: lectura pública para disponibilidad en tienda, gestión solo para el dueño
    expect(Branches.access!.read!({ req: asReq(null) } as AccessArgs)).toBe(true)
    expect(Branches.access!.create!({ req: asReq({ id: 2, role: 'vendedor' }) } as AccessArgs)).toBe(false)
    expect(Branches.access!.create!({ req: asReq({ id: 1, role: 'dueno' }) } as AccessArgs)).toBe(true)

    // Tokens de recuperación de contraseña de clientes nunca son legibles ni editables por API
    for (const name of ['resetPasswordToken', 'resetPasswordExpires']) {
      const field = Customers.fields.find((f) => 'name' in f && f.name === name) as {
        access?: { read?: FieldAccess; update?: FieldAccess }
      }
      expect(field.access?.read).toBe(neverField)
      expect(field.access?.update).toBe(neverField)
    }
  })
})
