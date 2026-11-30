import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSession } from '@/lib/auth';

/**
 * GET /api/hero-slides (PUBLIC SHOPPING)
 */
export async function GET() {
  const slides = await prisma.heroSlide.findMany({
    orderBy: { displayOrder: 'asc' },
  });
  return NextResponse.json(slides);
}

/**
 * POST /api/hero-slides (ADMIN ONLY)
 */
export async function POST(req: Request) {
  const isAuthorized = await verifyAdminSession(req);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const { url, type, displayOrder } = await req.json();
    const slide = await prisma.heroSlide.create({
      data: { url, type, displayOrder: displayOrder || 0 },
    });
    return NextResponse.json(slide);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
