# Maquetación estática de PetCare

Versión inicial de la interfaz elaborada únicamente con HTML y CSS.

## Pantallas

- `login.html`: selección de rol e inicio de sesión.
- `registro.html`: creación de cuenta.
- `index.html`: búsqueda y listado de proveedores.
- `detalle-proveedor.html`: información y disponibilidad.
- `solicitud.html`: creación de una solicitud.
- `confirmacion.html`: confirmación e identificador.
- `mis-solicitudes.html`: seguimiento del propietario.
- `panel-proveedor.html`: solicitudes recibidas.
- `detalle-solicitud-proveedor.html`: aceptar o rechazar.
- `perfil-proveedor.html`: edición del perfil público.
- `disponibilidad.html`: configuración de días y horarios.
- `styles.css`: estilos y adaptación responsive compartida.
- `app.js`: persistencia local de formularios, solicitudes y estados.

## Visualización

Abre `index.html` directamente en un navegador o sirve esta carpeta con cualquier servidor estático.

## Alcance

La maqueta cubre los flujos principales del propietario y del proveedor definidos para el MVP.

## Persistencia

`app.js` utiliza `localStorage` para:

- Restaurar valores de inputs, selects, textareas, checkboxes y radios.
- Guardar la solicitud `PC-2406`.
- Mostrar los datos ingresados en confirmación, seguimiento y panel del proveedor.
- Persistir los estados pendiente, aceptada y rechazada.
- Conservar el perfil público y la disponibilidad del proveedor.

Los datos permanecen guardados en el navegador hasta que se elimine el almacenamiento local.

Es una maqueta visual sin JavaScript ni conexión a datos.
