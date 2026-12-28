& {
    Write-Host "Copia el codigo ORIGINAL de FormularioProgramas.tsx desde GitHub." -ForegroundColor Cyan
    Read-Host "Regresa aqui y presiona ENTER sin pegar el codigo"
    $c = (Get-Clipboard -Raw).Replace("`r`n", "`n")

    function Cambiar($a, $b, $n = 1) {
        $a = $a.Replace("~NL~", "`n")
        $b = $b.Replace("~NL~", "`n")
        $cantidad = [regex]::Matches($script:c, [regex]::Escape($a)).Count
        if ($cantidad -ne $n) {
            throw "El archivo original no coincide. No se modificara."
        }
        $script:c = $script:c.Replace($a, $b)
    }

    $script:c = $c

    Cambiar '  eliminarProgramaAutorizado,~NL~} from "./AccionesProgramasAutorizadas";' '  eliminarProgramaAutorizado,~NL~  consultarAmpliacionAutorizada,~NL~  ampliarReclamacionAutorizada,~NL~} from "./AccionesProgramasAutorizadas";'

    Cambiar '  errorConsultaProgramas?: boolean;' '  errorConsultaProgramas?: boolean;~NL~  puedeAmpliarReclamacion?: boolean;'

    Cambiar '  errorConsultaProgramas = false,~NL~}: Props) {~NL~  const router = useRouter();' '  errorConsultaProgramas = false,~NL~  puedeAmpliarReclamacion = true,~NL~}: Props) {~NL~  const router = useRouter();~NL~  const ampliacionPermitida = puedeAmpliarReclamacion &&~NL~    negocioId === "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd";'

    Cambiar 'if (formularioBloqueado || !esHistorico(p) || !p.published_at || negocioId !== "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd") return;' 'if (!ampliacionPermitida || formularioBloqueado || !esHistorico(p) || !p.published_at) return;'

    Cambiar 'supabase.rpc("consultar_recompensas_ampliables", {' 'consultarAmpliacionAutorizada({' 2

    Cambiar 'async function enviarExtra(solicitud: SolicitudExtra) {' 'async function enviarExtra(solicitud: SolicitudExtra) {~NL~    if (!ampliacionPermitida) throw new Error("No se pudo verificar tu identidad.");'

    Cambiar 'supabase.rpc("ampliar_reclamacion_programa_segura", solicitud)' 'ampliarReclamacionAutorizada(solicitud)'

    Cambiar 'if (formularioBloqueado || ampliacion?.id !== p.id' 'if (!ampliacionPermitida || formularioBloqueado || ampliacion?.id !== p.id'

    Cambiar 'async function reintentarExtra() {' 'async function reintentarExtra() {~NL~    if (!ampliacionPermitida) return;'

    Cambiar 'disabled={ocupado || !preparado || Boolean(bloqueo)} onClick={() => void reintentarExtra()}' 'disabled={!ampliacionPermitida || ocupado || !preparado || Boolean(bloqueo)} onClick={() => void reintentarExtra()}'

    Cambiar 'disabled={formularioBloqueado || negocioId !== "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd"}' 'disabled={formularioBloqueado || !ampliacionPermitida}'

    Cambiar '{ampliacion?.id === programa.id &&' '{ampliacionPermitida && ampliacion?.id === programa.id &&'

    Set-Clipboard -Value $script:c
    Write-Host "CODIGO COMPLETO ACTUALIZADO Y LISTO PARA PEGAR EN GITHUB" -ForegroundColor Green
}
