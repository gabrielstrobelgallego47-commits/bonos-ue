# Bonos de la UE

Web para calcular y comparar inversiones en deuda pública de la Unión Europea. Estática, sin dependencias ni compilación.

- `index.html`, `estilo.css`, `app.js`: la página, los formularios y las gráficas.
- `calculo.js`: fórmulas e impuestos. `modelo.js`: une los datos y calcula la rentabilidad por país y plazo.
- `api/datos.js`: función de Vercel que reúne los datos oficiales del Banco de España, Bundesbank, Riksbank y BCE.
- `datos.js`: copia de esos datos, para cuando no se puede consultar la función. Se regenera con `node actualizar.js`.
- `paises.js`: nombres, monedas y la cifra de los bonos comunes de la UE. `mapa.js`: contornos de Natural Earth.
- `node pruebas/run.js` comprueba fórmulas y datos.

En Vercel basta con importar el repositorio y pulsar Deploy.
