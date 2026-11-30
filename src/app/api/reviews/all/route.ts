import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";

/**
 * GET /api/reviews/all (ADMIN ONLY)
 */
export async function GET(request: Request) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const reviews = await prisma.review.findMany({
      include: {
        product: {
          select: {
            title: true,
            image: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    return NextResponse.json(reviews);
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}
