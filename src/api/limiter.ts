// Contador de intentos por clave en una ventana fija (login por cuenta y por IP, cambio de
// contraseña, uso de la IA). shortcut: memoria, una sola instancia; pasar a BD o Redis si hay
// más instancias.
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  let sweptAt = 0;
  const live = (key: string) => {
    const now = Date.now();
    // Barrido de vencidas como mucho una vez por minuto: no O(n) en cada petición.
    if (now - sweptAt > 60_000) {
      sweptAt = now;
      for (const [k, entry] of hits) if (entry.resetAt <= now) hits.delete(k);
    }
    const entry = hits.get(key);
    return entry && entry.resetAt > now ? entry : undefined;
  };
  const blocked = (key: string) => (live(key)?.count ?? 0) >= max;
  const hit = (key: string) => {
    const entry = live(key) ?? { count: 0, resetAt: Date.now() + windowMs };
    hits.set(key, { ...entry, count: entry.count + 1 });
  };
  return {
    blocked,
    hit,
    /** Cuenta el intento y dice si ya estaba en el límite; sin await en medio: las peticiones simultáneas no se cuelan. */
    take(key: string) {
      if (blocked(key)) return true;
      hit(key);
      return false;
    },
    reset: (key: string) => void hits.delete(key),
  };
}
