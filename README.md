# Propuesta de web para Rincón de Potrerillos

Maqueta navegable hecha por Cumbres Digitales. **No es el sitio oficial**, no toma reservas y no envía datos a ningún lado: lo que se escribe queda en el navegador de quien la usa.

## Qué incluye

- Portada a pantalla completa con el Cordón del Plata.
- Alojamiento según quiénes vienen, paseo de fotos por los ambientes, actividades y visor con todas las fotos.
- Fichas de la casona y de las cabañas, con disponibilidad de ejemplo.
- Reserva en cuatro pasos y panel del complejo (consultas, calendario y tarifas).

HTML, CSS y JavaScript sin compilación ni librerías. Las fotos del complejo se enlazan desde su ficha en Welcome Argentina. La de portada es [Cordón del Plata](https://commons.wikimedia.org/wiki/File:Mendoza_-_Cord%C3%B3n_del_Plata.JPG), de Leandro Kibisz, con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es).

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
