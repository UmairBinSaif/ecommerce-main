import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getProductById } from '@/lib/data';
import { verifyAdminSession } from '@/lib/auth';
import { validateProductData } from '@/lib/productValidation';

/**
 * GET /api/products/[id] (PUBLIC SHOPPING)
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const product = await getProductById(resolvedParams.id);
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  return NextResponse.json(product);
}

/**
 * PUT /api/products/[id] (ADMIN ONLY)
 */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const rawBody = await request.json();
    const resolvedParams = await params;

    // Validate data server-side
    const validation = validateProductData(rawBody);
    if (!validation.valid || !validation.sanitized) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: validation.errors,
          message: validation.errors.join('. '),
        },
        { status: 400 }
      );
    }

    const updated = await prisma.product.update({
      where: { id: resolvedParams.id },
      data: validation.sanitized,
    });
    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('[API Error] Product Update Failed:', error);
    return NextResponse.json(
      {
        error: 'Failed to update product',
        message: error.message || 'Unknown database error',
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/products/[id] (ADMIN ONLY)
 */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    await prisma.product.delete({
      where: { id: resolvedParams.id },
    });
    return NextResponse.json({ success: true, message: 'Product deleted successfully' });
  } catch (error: any) {
    console.error('[API Error] Product Deletion Failed:', error);
    return NextResponse.json(
      {
        error: 'Failed to delete product',
        message: error.message || 'Unknown database error',
      },
      { status: 500 }
    );
  }
}
