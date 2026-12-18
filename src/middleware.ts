export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/discover/:path*",
    "/network/:path*",
    "/teams/:path*",
    "/events/:path*",
    "/showcase/:path*",
    "/messages/:path*",
    "/notifications/:path*",
    "/settings/:path*",
    "/profile/:path*",
  ],
};