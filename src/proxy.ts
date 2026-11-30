import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// tRPC procedures behind the public estimate and payment pages. Each one finds its
// record by an unguessable token and validates state itself. Everything else under
// /api/trpc stays behind auth. A batch (/api/trpc/a,b) is public only if every
// procedure in it is on this list.
const TOKEN_PROCEDURE =
  "(?:estimate\\.(?:getByToken|acceptByToken|declineByToken)|invoice\\.(?:getByToken|processPaymentByToken))";
const publicTokenProcedures = new RegExp(
  `^/api/trpc/${TOKEN_PROCEDURE}(?:,${TOKEN_PROCEDURE})*$`
);

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/webhooks(.*)",
  "/estimate/(.*)",
  "/pay/(.*)",
  publicTokenProcedures,
]);

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  const { userId } = await auth();

  if (!userId) {
    const signInUrl = new URL("/sign-in", req.url);
    signInUrl.searchParams.set("redirect_url", req.url);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
