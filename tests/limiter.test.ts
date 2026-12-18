import { expect, setSystemTime, test } from "bun:test";
import { createLimiter } from "../src/api/limiter";

test("limitador: bloquea al llegar al máximo, por clave, y se libera al pasar la ventana", () => {
  const start = Date.now();
  try {
    setSystemTime(new Date(start));
    const limiter = createLimiter(2, 1000);
    expect([limiter.take("a"), limiter.take("a"), limiter.take("a")]).toEqual([false, false, true]);
    expect(limiter.take("b")).toBe(false);
    limiter.hit("c");
    limiter.hit("c");
    expect(limiter.blocked("c")).toBe(true);
    limiter.reset("c");
    expect(limiter.blocked("c")).toBe(false);
    setSystemTime(new Date(start + 1001));
    expect(limiter.blocked("a")).toBe(false);
  } finally {
    setSystemTime();
  }
});
