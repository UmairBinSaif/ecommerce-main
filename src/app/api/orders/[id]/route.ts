import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSession } from '@/lib/auth';

const VALID_STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

/**
 * GET /api/orders/[id] (ADMIN ONLY)
 * Fetch a single order with its items.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}

/**
 * PATCH /api/orders/[id] (ADMIN ONLY)
 * Updates order status (e.g. PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED).
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    const normalizedStatus = typeof status === 'string' ? status.trim().toUpperCase() : '';

    if (!VALID_STATUSES.includes(normalizedStatus)) {
      return NextResponse.json(
        {
          error: 'Invalid order status',
          details: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: normalizedStatus },
      include: { items: true },
    });

    return NextResponse.json(updatedOrder);
  } catch (error: any) {
    console.error('Failed to update order status:', error);
    return NextResponse.json(
      { error: 'Failed to update order status', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/orders/[id] (ADMIN ONLY)
 */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const { id } = await params;
    await prisma.order.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 404 });
  }
}
