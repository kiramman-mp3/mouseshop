import 'server-only'

import { getPayload } from 'payload'
import { cache } from 'react'

import config from '@payload-config'

/** Cliente de Payload para las páginas de la tienda (una instancia por petición). */
export const getPayloadClient = cache(async () => getPayload({ config }))
