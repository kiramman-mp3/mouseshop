export const PROVINCIAS = [
  'Azuay', 'Bolívar', 'Cañar', 'Carchi', 'Chimborazo', 'Cotopaxi', 'El Oro', 'Esmeraldas',
  'Galápagos', 'Guayas', 'Imbabura', 'Loja', 'Los Ríos', 'Manabí', 'Morona Santiago', 'Napo',
  'Orellana', 'Pastaza', 'Pichincha', 'Santa Elena', 'Santo Domingo de los Tsáchilas',
  'Sucumbíos', 'Tungurahua', 'Zamora Chinchipe',
] as const

export const CANTONES_TUNGURAHUA = [
  'Ambato',
  'Baños de Agua Santa',
  'Cevallos',
  'Mocha',
  'Patate',
  'Pelileo',
  'Píllaro',
  'Quero',
  'Tisaleo',
] as const

export const provinciaOptions = PROVINCIAS.map((p) => ({ label: p, value: p }))
