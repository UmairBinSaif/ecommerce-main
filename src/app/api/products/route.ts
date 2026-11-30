import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getProducts } from '@/lib/data';
import { verifyAdminSession } from '@/lib/auth';
import { validateProductData } from '@/lib/productValidation';

/**
 * GET /api/products (PUBLIC SHOPPING)
 */
export async function GET() {
  const products = await getProducts();
  return NextResponse.json(products);
}

/**
 * POST /api/products (ADMIN ONLY)
 */
export async function POST(request: Request) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const rawBody = await request.json();

    // Server-side data validation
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

    const newProduct = await prisma.product.create({
      data: validation.sanitized,
    });

    return NextResponse.json(newProduct, { status: 201 });
  } catch (error: any) {
    console.error('[API Error] Product Creation Failed:', error);
    return NextResponse.json(
      {
        error: 'Failed to create product',
        message: error.message || 'Unknown database error',
      },
      { status: 500 }
    );
  }
}
