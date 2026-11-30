import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/settings (PUBLIC SHOPPING)
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get('key');

  if (!key) return NextResponse.json({ error: 'Key required' }, { status: 400 });

  try {
    const setting = await prisma.setting.findUnique({
      where: { key },
    });

    return NextResponse.json(setting || { key, value: '' }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json({ key, value: '' }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}

/**
 * POST /api/settings (ADMIN ONLY)
 */
export async function POST(request: Request) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const { key, value } = await request.json();
    if (typeof key !== 'string' || !key.trim()) {
      return NextResponse.json({ error: 'Valid setting key required' }, { status: 400 });
    }
    const normalizedValue = value === undefined || value === null ? '' : String(value);

    const setting = await prisma.setting.upsert({
      where: { key: key.trim() },
      update: { value: normalizedValue },
      create: { key: key.trim(), value: normalizedValue },
    });
    return NextResponse.json(setting);
  } catch {
    return NextResponse.json({ error: 'Failed to update setting' }, { status: 500 });
  }
}
