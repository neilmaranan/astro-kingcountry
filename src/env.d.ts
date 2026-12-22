/// <reference types="astro/client" />
/// <reference types="@cloudflare/workers-types" />

type Runtime = import('@astrojs/cloudflare').Runtime;

declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
  }
}

declare namespace App {
  interface Locals extends Runtime {}
}
