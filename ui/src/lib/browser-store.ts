type Snapshot<T> = { value: T; ready: boolean; storageAvailable: boolean };

// A stable server snapshot keeps persisted browser state out of initial HTML.
export function createBrowserStore<T>(
  key: string,
  initial: T,
  parse: (value: unknown) => T,
  storageName: "localStorage" | "sessionStorage" = "localStorage",
) {
  const server: Snapshot<T> = {
    value: initial,
    ready: false,
    storageAvailable: true,
  };
  let current: Snapshot<T> | undefined;
  const listeners = new Set<() => void>();
  function read(): Snapshot<T> {
    try {
      const raw = window[storageName].getItem(key);
      let value: unknown = null;
      try {
        value = JSON.parse(raw ?? "null");
      } catch {
        /* Malformed saved data is reset to defaults. */
      }
      return { value: parse(value), ready: true, storageAvailable: true };
    } catch {
      return { value: initial, ready: true, storageAvailable: false };
    }
  }
  function getSnapshot() {
    if (!current) current = read();
    return current;
  }
  function notify() {
    listeners.forEach((listener) => listener());
  }
  return {
    getServerSnapshot: () => server,
    getSnapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (
          (event.key === key || event.key === null) &&
          event.storageArea === window[storageName]
        ) {
          current = read();
          notify();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    update(updater: (value: T) => T) {
      const previous = getSnapshot();
      const value = updater(previous.value);
      if (value === previous.value) return;
      let storageAvailable = true;
      try {
        window[storageName].setItem(key, JSON.stringify(value));
      } catch {
        storageAvailable = false;
      }
      current = { value, ready: true, storageAvailable };
      notify();
    },
  };
}
