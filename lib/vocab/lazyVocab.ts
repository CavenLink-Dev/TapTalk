export type LazyGetter<T> = () => T;

export function createLazyGetter<T>(factory: () => T): LazyGetter<T> {
  let cached: T | undefined;
  return () => {
    if (cached === undefined) cached = factory();
    return cached;
  };
}

export function warmLazyGetters(getters: Array<LazyGetter<unknown>>): void {
  for (const getter of getters) getter();
}
