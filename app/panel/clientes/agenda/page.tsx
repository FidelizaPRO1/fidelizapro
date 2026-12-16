SELECT
    p.proname AS funcion,
    pg_get_userbyid(p.proowner) AS propietario,
    p.prosecdef AS security_definer,
    has_function_privilege(
        'authenticated', p.oid, 'EXECUTE'
    ) AS permiso_authenticated,
    has_function_privilege(
        'anon', p.oid, 'EXECUTE'
    ) AS permiso_anon
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
AND p.proname IN (
    'agenda_duplicar_actividad',
    'agenda_crear_actividad',
    'agenda_validar_limites',
    'agenda_consultar_solicitud',
    'agenda_registrar_solicitud'
)
ORDER BY p.proname;
