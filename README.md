# Propuesta de web para Rincón de Potrerillos

Maqueta navegable hecha por Cumbres Digitales. **No es el sitio oficial**, no toma reservas y no envía datos a ningún lado: lo que se escribe queda en el navegador de quien la usa.

## Qué incluye

- Recorrido 3D del complejo, con verano, invierno, día y noche.
- Cabaña 3D que se abre y muestra las camas según la cantidad de personas.
- Fichas de la casona y de las cabañas, con disponibilidad de ejemplo.
- Reserva en cuatro pasos y panel del complejo (consultas, calendario y tarifas).

HTML, CSS y JavaScript sin compilación. Three.js 0.184.0 se carga desde jsDelivr. Las fotos son del complejo y se enlazan desde su ficha en Welcome Argentina.

## Verla en la computadora

```
python -m http.server 8000
```

Después, abrir `http://localhost:8000`. Con doble clic sobre `index.html` no funciona, porque usa módulos.

## Darla de baja

Si la propuesta no sigue, sacarla de internet con:

```
gh api -X DELETE repos/AlejoPalavecino/propuesta-rincon-de-potrerillos/pages
```

El repositorio sigue siendo público después de eso. Para ocultarlo también:

```
gh repo edit AlejoPalavecino/propuesta-rincon-de-potrerillos --visibility private --accept-visibility-change-consequences
```
