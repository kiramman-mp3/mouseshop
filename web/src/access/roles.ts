import type { Access, FieldAccess } from 'payload'

export type Role = 'dueno' | 'vendedor'

type WithRole = { role?: Role | null } | null | undefined

export const hasRole = (user: WithRole, ...roles: Role[]): boolean =>
  Boolean(user?.role && roles.includes(user.role))

/** Solo el dueño (administra todo, incluida la configuración y los usuarios). */
export const isOwner: Access = ({ req }) => hasRole(req.user as WithRole, 'dueno')

/** Dueño o vendedor (pedidos, stock, solicitudes). */
export const isStaff: Access = ({ req }) => hasRole(req.user as WithRole, 'dueno', 'vendedor')

export const isOwnerField: FieldAccess = ({ req }) => hasRole(req.user as WithRole, 'dueno')

export const anyone: Access = () => true
