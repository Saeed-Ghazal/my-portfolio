type Turnstile = {
  render: (slot: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const WAIT = 30_000;

let loading: Promise<Turnstile> | undefined;

function loadTurnstile() {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      // Lets the next try load it again.
      loading = undefined;
      script.remove();
      reject(new Error("Turnstile did not load"));
    };
    script.src = SCRIPT;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : fail();
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

/**
 * Cloudflare's check that a person is writing. It stays out of sight unless it
 * needs the visitor. `start` loads it, on the first use of the form, so that
 * other visitors never contact Cloudflare.
 */
export function createTurnstileCheck(slot: HTMLElement, siteKey: string) {
  let id: string | undefined;
  let turnstile: Turnstile | undefined;
  let token = "";
  let started: Promise<void> | undefined;
  let gone = false;
  const waiting = new Set<(token: string) => void>();

  const start = () => {
    started ??= loadTurnstile().then(
      (loaded) => {
        if (gone) return;
        turnstile = loaded;
        id = loaded.render(slot, {
          sitekey: siteKey,
          appearance: "interaction-only",
          size: slot.clientWidth < 300 ? "compact" : "flexible",
          theme:
            document.documentElement.dataset.theme === "light"
              ? "light"
              : "dark",
          callback: (value: string) => {
            token = value;
            waiting.forEach((done) => done(value));
          },
          "expired-callback": () => (token = ""),
        });
      },
      () => {
        started = undefined;
        waiting.forEach((done) => done(""));
      },
    );
  };

  return {
    start,
    /** The proof to send along, or "" when there is none in time. Each one is
        good for a single message. */
    async takeToken() {
      start();
      const value =
        token ||
        (await new Promise<string>((resolve) => {
          const done = (result: string) => {
            clearTimeout(timer);
            waiting.delete(done);
            resolve(result);
          };
          const timer = setTimeout(done, WAIT, "");
          waiting.add(done);
        }));
      token = "";
      return value;
    },
    /** Asks for a new proof, after one was used. */
    renew() {
      if (id !== undefined) turnstile?.reset(id);
    },
    remove() {
      gone = true;
      if (id !== undefined) turnstile?.remove(id);
    },
  };
}
