/* eslint-disable @next/next/no-img-element -- el panel de Payload no usa next/image en sus gráficos */

/** Logo de la pantalla de ingreso del panel. */
export function AdminLogo() {
  return (
    <div className="ms-login-logo">
      <img src="/brand/mouseshop-sello-negativo-fondo.svg" alt="Mouse Shop" width={150} height={150} />
      <p>Panel de la tienda</p>
    </div>
  )
}

/** Ícono pequeño de la barra lateral del panel. */
export function AdminIcon() {
  return <img src="/brand/mouseshop-sello-negativo-fondo.svg" alt="Mouse Shop" width={32} height={32} />
}
