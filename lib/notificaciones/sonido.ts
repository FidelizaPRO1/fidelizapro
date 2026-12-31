"use client";

// Timbre breve de notificaciones FidelizaPRO, reutilizable en los tres paneles.
// Audio local sintetizado: no necesita descargar archivos ni acceder al microfono.
// Respeta el gesto de usuario exigido por el navegador y la preferencia local.
import { useCallback, useEffect, useRef, useState } from "react";

type AudioConstructor = new () => AudioContext;
const PREFIJO="fp-notificaciones-sonido:v1:";
const PREF_VISTOS="fp-notificaciones-recibidas:v1:";
const MAX_VISTOS=2000;

function obtenerClave(ambito:string,prefijo:string){
  return prefijo+encodeURIComponent(ambito);
}
function obtenerPreferencia(ambito:string){
  try { return localStorage.getItem(obtenerClave(ambito,PREFIJO))!=="0"; }
  catch { return true; }
}
function guardarPreferencia(ambito:string,activo:boolean){
  try { localStorage.setItem(obtenerClave(ambito,PREFIJO),activo?"1":"0"); }
  catch { /* preferencia en memoria durante la sesion */ }
}
function leerVistos(ambito:string):string[]{
  try {
    const raw:unknown=JSON.parse(localStorage.getItem(obtenerClave(ambito,PREF_VISTOS))??"[]");
    return Array.isArray(raw)?raw.filter((x):x is string=>typeof x==="string"&&x.length<=100).slice(-MAX_VISTOS):[];
  }catch{return []}
}
function guardarVistos(ambito:string,ids:string[]){
  try { localStorage.setItem(obtenerClave(ambito,PREF_VISTOS),JSON.stringify(ids.slice(-MAX_VISTOS))); }
  catch { /* el conjunto en memoria evita repeticiones en la sesion */ }
}
function constructorAudio():AudioConstructor|undefined{
  return window.AudioContext??(window as typeof window&{webkitAudioContext?:AudioConstructor}).webkitAudioContext;
}

export function useSonidoNotificaciones(ambito:string){
  const [activo,setActivo]=useState(true);
  const [listo,setListo]=useState(false);
  const [disponible,setDisponible]=useState(true);
  const audio=useRef<AudioContext|null>(null);
  const contexto=useRef("");
  const activoRef=useRef(true);
  const vistos=useRef(new Set<string>());
  const pendiente=useRef(false);
  const montado=useRef(false);

  const reproducir=useCallback(()=>{
    const ctx=audio.current;
    if(!montado.current||!contexto.current||!activoRef.current||!pendiente.current||
      !ctx||ctx.state!=="running"||document.visibilityState!=="visible")return false;
    try{
      const base=ctx.currentTime+0.015;
      // Dos pulsos discretos; ataque y salida suaves para evitar chasquidos.
      for(const [frecuencia,desfase] of [[660,0],[880,0.13]] as const){
        const inicio=base+desfase;
        const tono=ctx.createOscillator();
        const volumen=ctx.createGain();
        tono.type="sine";
        tono.frequency.setValueAtTime(frecuencia,inicio);
        volumen.gain.setValueAtTime(0,inicio);
        volumen.gain.linearRampToValueAtTime(0.065,inicio+0.018);
        volumen.gain.exponentialRampToValueAtTime(0.001,inicio+0.14);
        tono.connect(volumen);
        volumen.connect(ctx.destination);
        tono.start(inicio);
        tono.stop(inicio+0.16);
        tono.onended=()=>{tono.disconnect();volumen.disconnect()};
      }
      pendiente.current=false;
      return true;
    }catch{return false}
  },[]);

  const habilitarAudio=useCallback(()=>{
    if(!montado.current||!contexto.current||!activoRef.current)return;
    try{
      const Ctor=constructorAudio();
      if(!Ctor){setDisponible(false);return}
      const ctx=audio.current??new Ctor();
      audio.current=ctx;
      // resume() se inicia dentro del gesto de usuario, no de un temporizador.
      const listoAhora=()=>{
        if(!montado.current||audio.current!==ctx)return;
        setListo(ctx.state==="running");
        reproducir();
      };
      ctx.onstatechange=listoAhora;
      if(ctx.state==="running")listoAhora();
      else void ctx.resume().then(listoAhora).catch(()=>{if(montado.current)setListo(false)});
    }catch{if(montado.current)setListo(false)}
  },[reproducir]);

  useEffect(()=>{
    montado.current=true;
    setDisponible(!!constructorAudio());
    const gesto=(e:Event)=>{
      if(e.target instanceof Element&&e.target.closest("[data-fp-control-sonido]"))return;
      if(e.isTrusted&&activoRef.current)habilitarAudio();
    };
    document.addEventListener("pointerdown",gesto,{passive:true});
    document.addEventListener("touchend",gesto,{passive:true});
    document.addEventListener("keydown",gesto);
    const visible=()=>{if(document.visibilityState==="visible")reproducir()};
    document.addEventListener("visibilitychange",visible);
    return()=>{
      montado.current=false;
      pendiente.current=false;
      document.removeEventListener("pointerdown",gesto);
      document.removeEventListener("touchend",gesto);
      document.removeEventListener("keydown",gesto);
      document.removeEventListener("visibilitychange",visible);
      const ctx=audio.current;
      audio.current=null;
      if(ctx){ctx.onstatechange=null;void ctx.close().catch(()=>{})}
    };
  },[habilitarAudio,reproducir]);

  useEffect(()=>{
    contexto.current=ambito;
    pendiente.current=false;
    vistos.current=new Set(ambito?leerVistos(ambito):[]);
    const preferencia=ambito?obtenerPreferencia(ambito):true;
    activoRef.current=preferencia;
    setActivo(preferencia);
    setListo(audio.current?.state==="running");
  },[ambito]);

  // los ids se obtienen de respuestas autenticadas y de la primera pagina,
  // nunca de mensajes simulados, de un contador estimado o de la vista previa.
  const registrar=useCallback((ambitoEsperado:string,ids:string[])=>{
    if(!montado.current||!ambitoEsperado||contexto.current!==ambitoEsperado)return;
    const anteriores=new Set([...leerVistos(ambitoEsperado),...vistos.current]);
    const nuevos=ids.filter(x=>typeof x==="string"&&x.length<=100&&!anteriores.has(x));
    for(const id of ids){
      if(typeof id==="string"&&id.length<=100){anteriores.delete(id);anteriores.add(id)}
    }
    const limitados=Array.from(anteriores).slice(-MAX_VISTOS);
    vistos.current=new Set(limitados);
    guardarVistos(ambitoEsperado,limitados);
    if(nuevos.length&&activoRef.current){
      pendiente.current=true; // Un timbre conjunto para un lote de novedades.
      reproducir();
    }
  },[reproducir]);

  const alternar=useCallback(()=>{
    const ambitoActual=contexto.current;
    if(!ambitoActual||!constructorAudio())return;
    if(activoRef.current&&audio.current?.state==="running"){
      activoRef.current=false;pendiente.current=false;setActivo(false);
      guardarPreferencia(ambitoActual,false);
      return;
    }
    activoRef.current=true;setActivo(true);guardarPreferencia(ambitoActual,true);
    habilitarAudio();
  },[habilitarAudio]);

  return {activo,listo,disponible,registrar,alternar};
}
