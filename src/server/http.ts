import { NextResponse } from "next/server";
import { verifyToken } from "@/server/jwt";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown
  ) {
    super(message);
  }
}

export function toErrorResponse(error: unknown) {
  if (error instanceof ApiError) {
    if (error.body !== undefined) {
      return NextResponse.json(error.body, { status: error.status });
    }

    return new NextResponse(error.message, {
      status: error.status,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  console.error(error);
  return new NextResponse("Internal server error", { status: 500 });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function paginationMeta(
  totalCount: number,
  pageSize: number,
  currentPage: number
) {
  const totalPages =
    pageSize > 0 ? Math.ceil(totalCount / pageSize) : 0;

  return {
    TotalCount: totalCount,
    PageSize: pageSize,
    CurrentPage: currentPage,
    TotalPages: totalPages,
    HasNext: currentPage < totalPages,
    HasPrevious: currentPage > 1,
  };
}

export function pageParams(searchParams: URLSearchParams) {
  const pageNumber = Math.max(
    1,
    Number(searchParams.get("PageNumber") ?? searchParams.get("pageNumber") ?? 1) ||
      1
  );
  let pageSize = Number(
    searchParams.get("PageSize") ?? searchParams.get("pageSize") ?? 10
  );

  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = 10;
  if (pageSize > 50) pageSize = 50;

  return { pageNumber, pageSize };
}

export async function requireUser(req: Request, roles?: string[]) {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (!token) {
    throw new ApiError("Unauthorized", 401);
  }

  const user = verifyToken(token);

  if (!user) {
    throw new ApiError("Unauthorized", 401);
  }

  if (roles && !roles.some((role) => user.roles.includes(role))) {
    throw new ApiError("Forbidden", 403);
  }

  return user;
}
