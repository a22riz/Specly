import { NextResponse, type NextRequest } from "next/server";
import { isAllowedRequest } from "@/lib/request-guard";

export function proxy(request: NextRequest) {
  const allowed = isAllowedRequest(
    { method: request.method, pathname: request.nextUrl.pathname, headers: request.headers },
    { HOSTNAME: process.env.HOSTNAME, SPECLY_PASSWORD: process.env.SPECLY_PASSWORD },
  );
  if (allowed) return NextResponse.next();
  return Response.json({ error: "Permintaan dari situs lain ditolak" }, { status: 403 });
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
