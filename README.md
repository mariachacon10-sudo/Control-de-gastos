# Control de Gasto

Pequeña aplicación web para llevar tus gastos usando HTML/CSS/JS y localStorage.

Archivos:
- `index.html` - interfaz principal
- `styles.css` - estilos
- `app.js` - lógica

Cómo usar:
1. Abre `index.html` en tu navegador (doble clic o servidor local).
2. Rellena descripción, monto y fecha.
3. Usa el filtro y orden para encontrar gastos.
4. Los datos se guardan en `localStorage` del navegador.

Notas:
- Proyecto minimalista pensado para uso local.
- Si quieres exportar/importar datos, puedo añadir funciones para CSV/JSON.

Importar / Exportar:
- Exportar JSON/CSV: usa los botones "Exportar JSON" y "Exportar CSV" en el formulario.
- Importar: usa el botón "Importar" y selecciona un archivo JSON o CSV. Los datos se mezclarán con los existentes y se evitarán duplicados por id.

Editar gastos:
- Haz clic en "Editar" en un elemento de la lista: los datos se cargarán en el formulario. El botón "Agregar" cambia a "Actualizar".
- Tras actualizar, el formulario volverá a su estado normal.

Gráficas y resumen:
- La aplicación ahora muestra un gráfico de pastel con distribución por categoría y un gráfico de barras para los últimos 6 meses.
- Hay una barra lateral con resumen, categorías, presupuesto y un botón para añadir gastos de ejemplo.
