# Maquetación estática de PetCare

Prototipo final elaborado con HTML, CSS y JavaScript, sin backend.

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
- Guardar varias solicitudes con identificadores independientes y asociarlas a la clínica elegida.
- Mostrar los datos ingresados en confirmación, seguimiento y panel del proveedor.
- Persistir los estados pendiente, aceptada y rechazada.
- Conservar el borrador, el perfil público y la disponibilidad por clínica.

Los datos permanecen guardados en el navegador hasta que se elimine el almacenamiento local.

## Prueba de búsqueda y seguimiento

1. En `index.html`, comprueba que se muestran tres proveedores. Busca «VetCare» o elige **Usaquén, Bogotá**: el contador debe quedar en uno. Quita el filtro con **×** y comprueba que vuelven las tres tarjetas. El rango de hasta $50.000 muestra dos clínicas con las tarifas iniciales; **Disponible hoy** muestra solo las que aún tienen horario publicado para el día.
2. Abre **VetCare Norte** y crea una solicitud en un día laborable futuro a las 10:00. Abre **Animal Center** y repite. En cada formulario, comprueba que el resumen muestra su propia clínica. Anota ambos IDs.
3. Entra como proveedor y selecciona **VetCare Norte** en **Clínica de demostración**. En **Pendientes** debe aparecer su ID, no el de Animal Center. Acepta la solicitud y comprueba que pasa a **Aceptadas**.
4. Cambia a **Animal Center**, rechaza su solicitud y comprueba que pasa a **Rechazadas**. Vuelve al rol propietario: **Mis solicitudes** debe mostrar cada ID en la pestaña correspondiente, incluso después de recargar.

El selector de clínica simula el acceso del proveedor: no hay cuentas reales ni permisos de servidor. Prueba ambos roles en el mismo navegador y origen (misma URL base).
