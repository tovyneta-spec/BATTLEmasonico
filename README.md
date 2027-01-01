# BATTLEmasonico

Battle royale 3D para 2 a 8 jugadores en la misma wifi. Funciona en el navegador y está pensado para portátiles con 4 GB de RAM y sin tarjeta gráfica.

## Jugar

1. **Solo en un portátil** (el mejor que tengáis): *Code → Download ZIP*, descomprime la carpeta y abre `JUGAR.bat`. Si no tiene Node.js, lo descarga la primera vez.
2. Si Windows pregunta por el cortafuegos, permite el acceso en **redes privadas**.
3. Crea la sala y pasa el enlace. Los demás lo abren en Chrome o Edge, sin instalar nada.

La ventana negra es el servidor: si se cierra, se acaba la partida.

**Si a los demás no les abre:** comprobad que estáis en la misma wifi (no en la de invitados) y que la red figura como *Privada* en Windows.

## Jugar por internet

El repositorio lleva un `Dockerfile`. En Northflank (o similar): servicio con construcción por Dockerfile, puerto **3000** en **HTTP** y público, y **una sola instancia**, porque las salas viven en la memoria del servidor. Cada vez que se despliega se cortan las partidas en curso.

## Controles

| Tecla | Acción |
|---|---|
| WASD, Mayús, Espacio | Moverse, correr, saltar |
| Clic / clic derecho | Disparar / apuntar |
| 1, 2, 3 o rueda | Arma 1, arma 2, mano |
| E / Q / G | Coger o cambiar / usar objeto / soltar arma |
| F | Linterna (solo de noche) |
| V / M | Primera o tercera persona / ampliar mapa |
| Esc | Ajustes |

## Reglas

- **Todos contra todos:** sin reaparecer. Gana el último en pie.
- **Parejas:** hasta cuatro equipos de dos, sin fuego amigo. Al quedarte sin vida caes al suelo 20 s; tu pareja te levanta quedándose 3 s a tu lado. Si caéis los dos, estáis fuera.
- **De noche:** hay aulas a oscuras y los bots ven menos lejos. La linterna alumbra, pero te delata.
- Si se corta la wifi, tienes 15 s para volver al mismo personaje; el juego lo intenta solo.
- El líder elige día o noche, el máximo de jugadores, si los bots completan la sala y su nivel.
- Desde el minuto 1 se cierran zonas del mapa, con 20 s de aviso. El suelo rojo quita vida. A los 3:35 se cierra todo.

| Arma | Para qué |
|---|---|
| Lanzatizas | Ráfaga rápida, poco daño |
| Grapadora | Precisa a media distancia |
| Globos de agua | Explotan y salpican |
| Balón | Rebota y empuja |
| Extintor | De cerca, y frena |
| Tirachinas | Larga distancia, con mira |

## Dónde tocar

- La decoración sigue el plano original y fotos públicas del colegio. Los interiores de los que no hay foto son inventados.
- `public/materials.js`: materiales PBR, qué material tiene cada color y modo rápido. `herramientas/texturas.py` regenera `public/tex` (no hace falta para jugar).
- Gráficos en Ajustes: «Máximos» usa siempre PBR, «Mínimos» el modo rápido (con las mismas sombras y luz indirecta, sin relieve), y «Automático» empieza en PBR y pasa al rápido si el equipo no llega.
- `public/nitidez.js`: resolución. El lienzo tiene los píxeles reales de la pantalla; si el equipo no llega, el 3D se dibuja más pequeño y se amplía perfilando bordes. En «Automático» primero se quitan los materiales caros y después baja la resolución, nunca por debajo del 60 % por lado si hay gráfica. `?bordes` fuerza este camino en equipos sin gráfica. `node pruebas/resolucion.js` lo simula.
- `public/luz.js`: sol, cielo, sombras, reflejos y exposición. `public/lamparas.js`: dónde está cada lámpara. `node herramientas/luz.mjs` recalcula la luz del día y `NOCHE=1 node herramientas/luz.mjs` la de la noche (unos 5 minutos cada una): hay que lanzarlo si cambia el mapa, sus colores o el sol, y subir `V` en `materials.js`.
- `public/menu.js` e `index.html`: menú, ajustes y estadísticas (se guardan en cada navegador). `node herramientas/iconos.cjs` rehace los iconos de `public/img` si cambian las armas.
- `public/interiores.js`: muebles, puertas, ventanas y láminas de las paredes. Solo es dibujo; lo que choca está en `map.js`.
- `public/shared/map.js`: mapa, en coordenadas del plano, y nombres de las zonas (`REG` y `sign`).
- `public/shared/sim.js`: armas, objetos y movimiento.
- `partida.js`: tiempos de la zona, botín y reglas. `bots.js`: comportamiento de los bots.
- `node pruebas/partidas.js`, `node pruebas/parejas.js`, `node pruebas/fluidez.js` y `node pruebas/red.js`: pruebas.

Incluye [three.js](https://threejs.org) y [ws](https://github.com/websockets/ws), ambas con licencia MIT. La letra es [Barlow](https://github.com/jpt/barlow), con licencia OFL.
