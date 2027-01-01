# SITPOL · Checklist de desarrollo

Desarrollado por 8G · Actualizado: 29/12/2026 · Rama: `desarrollo`

## Reglas
- La versión oficial (`/index.html`) no se modifica sin autorización. `pruebas/oficial.test.js` falla si cambia.
- `main` publica de inmediato la oficial y la BETA. Todo cambio se prepara en `desarrollo`.
- Sin claves, datos policiales reales ni código del Worker en este repositorio, que es público.

## Etapa 1 · BETA v3.1 (publicada el 29/12/2026)
- [x] Rama de desarrollo y pruebas automáticas
- [x] Inicio con turno en vivo y accesos a ubicación, cámara y extractos
- [x] Barra de navegación inferior en teléfono; cuenta debajo de las herramientas
- [x] Mi Turno: 8×8, 12×12, 24×48 y horas propias; continental y Galápagos
- [x] Francos, vacaciones y permisos con inicio, fin e historial
- [x] Calendario mensual y detalle por día
- [x] Avisos 60/30/15 minutos de ingreso y salida, con la app abierta
- [x] Exportación de 30 días al calendario del teléfono
- [x] Borrador del extracto en el teléfono: opcional, 24 horas, sin fotografías
- [ ] Prueba en Android y iPhone reales (Android: cámara y Mi Turno en curso)
- [x] BETA v3.5 (publicada el 29/12/2026): turno de regreso del franco configurable (mismo, fijo o rotativo) y ajuste del próximo regreso
- [x] BETA v3.4 (publicada el 29/12/2026): turno y jornada independientes, vista previa al configurar, francos por fecha de calendario
- [x] BETA v3.3 (publicada el 29/12/2026): los horarios guardados reciben 9 y 3 automáticamente; selector del día de jornada
- [x] BETA v3.2 (publicada el 29/12/2026): sello fotográfico rediseñado y captura en mayor resolución
- [x] BETA v3.2 (publicada el 29/12/2026): jornada de 9 días y 3 de franco, configurable y repetida automáticamente
- [x] Autorización y publicación en BETA; oficial comprobada sin cambios

## Etapa 2
- [x] BETA v3.6: instalación como app limitada a `/SITPOL/beta/`, uso sin internet y accesos directos
- [ ] Medición de la BETA sin ubicación, nombres ni datos operativos
- [x] Avisos de Mi Turno mediante service worker (falta comprobar en Android real)
- [x] Oficial v3.7 (publicada el 29/12/2026 con autorización): instalable, con pasos para Android, iPhone y computadora
- [ ] Comprobar la instalación en un iPhone real
- [x] Oficial v3.9 (publicada el 01/01/2027 con autorización): aviso y guardado automático de fotos
- [x] BETA v3.9 (publicada el 01/01/2027): destello, vibración, aviso, desplazamiento a la foto y guardado automático
- [x] Oficial v3.8 (publicada el 01/01/2027 con autorización): cámara automática
- [x] BETA v3.8 (publicada el 01/01/2027): la cámara se abre sola al entrar en «Cámara» o «Foto con GPS»

## Etapa 3
- [ ] Revisión del Worker y de D1
- [ ] Política de seguridad de contenido y más controles antes de enviar texto a IA
- [ ] Pruebas de IA, calles y correo con cuenta de prueba

## Etapa 4
- [ ] Calculadora de antigüedad y vacaciones
- [ ] Bitácora local
- [ ] Biblioteca jurídica con fuentes oficiales y vigencia

## Cómo volver atrás
La etapa 1 está en commits propios. Para retirarla de la BETA: `git revert <commit>`; la oficial no se ve afectada.

## Pruebas
`node --test pruebas/*.test.js`

## Versión oficial v3.5 (publicada el 29/12/2026 con autorización)
- [x] Generador `herramientas/generar-oficial.js`: crea la oficial desde la BETA aprobada
- [x] Sin textos de prueba, cuenta, registro, IA ni consulta automática de calles (siguen en BETA)
- [x] Conserva las funciones de la oficial v1.1 y su medición de visitas
- [x] Autorización y publicación en el enlace oficial
- [x] Huella actualizada en `pruebas/oficial.test.js`; retorno disponible en el commit `87d58de`

## SITPOL PRO (modelo aprobado, sin cobros activos)
- [x] Básico gratis y sin cuenta; PRO a USD 1,99 por 30 días, prepago y sin renovación automática
- [ ] Medir uso y retorno de la versión gratuita durante 1 o 2 meses
- [ ] Seguridad del Worker y apertura del registro
- [ ] Subir el tope general de IA (300 al mes para todos)
- [ ] RUC, comprobantes y consulta institucional (a cargo del titular)
- [ ] Medio de cobro y confirmación automática del pago, con autorización aparte
