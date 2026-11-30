import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSession } from '@/lib/auth';
import { validateOrderInput } from '@/lib/orderValidation';

/**
 * Known custom commission items and their authoritative prices.
 */
const KNOWN_CUSTOM_TIERS: Record<string, { title: string; price: number; image: string }> = {
  'classic-calligraphy': {
    title: 'Custom: Classic Calligraphy',
    price: 15000,
    image: '/images/box-1.jpeg',
  },
  'modern-minimalist': {
    title: 'Custom: Modern Minimalist',
    price: 12000,
    image: '/images/box-2.jpeg',
  },
  'gold-leaf-edition': {
    title: 'Custom: Gold Leaf Edition',
    price: 25000,
    image: '/images/box-7.jpeg',
  },
  'custom-verse': {
    title: 'Custom: Custom Verse',
    price: 18000,
    image: '/images/box-9.jpeg',
  },
};

/**
 * GET /api/orders (ADMIN ONLY)
 * Returns full customer orders with PII. Protected by server-side session cookie.
 */
export async function GET(request: Request) {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const orders = await prisma.order.findMany({
      include: {
        items: true,
      },
      orderBy: {
        date: 'desc',
      },
    });
    return NextResponse.json(orders);
  } catch (error) {
    console.error('Failed to fetch orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

/**
 * POST /api/orders (PUBLIC SHOPPING)
 * Customer checkout order placement with server-side validation, price verification,
 * stock decrementing, and duplicate submission protection.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // 1. Validate customer inputs and item payload
    const validation = validateOrderInput(body);
    if (!validation.valid || !validation.sanitized) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: validation.errors.join('. '),
          errors: validation.errors,
        },
        { status: 400 }
      );
    }

    const { customerName, customerPhone, customerAddress, items } = validation.sanitized;

    // 2. Separate catalog products from custom bespoke commissions
    const catalogItems = items.filter((item) => !item.id.startsWith('custom-'));
    const customItems = items.filter((item) => item.id.startsWith('custom-'));

    // 3. Look up catalog products from the database to verify existence, real price, and stock
    const catalogIds = catalogItems.map((item) => item.id);
    const dbProducts = catalogIds.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: catalogIds } },
        })
      : [];

    const dbProductMap = new Map(dbProducts.map((p) => [p.id, p]));

    // Check each catalog item against database records
    const verifiedOrderItems: Array<{
      productId: string;
      title: string;
      price: number;
      quantity: number;
      image: string;
      isCatalog: boolean;
    }> = [];

    for (const item of catalogItems) {
      const dbProduct = dbProductMap.get(item.id);

      if (!dbProduct) {
        return NextResponse.json(
          {
            error: 'Product unavailable',
            details: `The item "${item.title}" is no longer available in our collection.`,
          },
          { status: 400 }
        );
      }

      // Check stock availability
      if (dbProduct.stock <= 0) {
        return NextResponse.json(
          {
            error: 'Out of stock',
            details: `"${dbProduct.title}" is currently out of stock.`,
          },
          { status: 400 }
        );
      }

      if (item.quantity > dbProduct.stock) {
        return NextResponse.json(
          {
            error: 'Insufficient stock',
            details: `Only ${dbProduct.stock} unit(s) available for "${dbProduct.title}" (you requested ${item.quantity}).`,
          },
          { status: 400 }
        );
      }

      // Authoritative server-verified price, title, and image
      verifiedOrderItems.push({
        productId: dbProduct.id,
        title: dbProduct.title,
        price: dbProduct.price,
        quantity: item.quantity,
        image: dbProduct.image,
        isCatalog: true,
      });
    }

    // Process custom bespoke items
    for (const item of customItems) {
      // Find matching tier if recognized
      let verifiedPrice = item.price;
      let verifiedTitle = item.title;
      let verifiedImage = item.image;

      for (const [tierKey, tierData] of Object.entries(KNOWN_CUSTOM_TIERS)) {
        if (item.id.includes(tierKey)) {
          verifiedPrice = tierData.price;
          verifiedTitle = tierData.title;
          verifiedImage = tierData.image;
          break;
        }
      }

      if (verifiedPrice <= 0) {
        return NextResponse.json(
          {
            error: 'Invalid custom item',
            details: `Custom item "${item.title}" has an invalid price.`,
          },
          { status: 400 }
        );
      }

      verifiedOrderItems.push({
        productId: item.id,
        title: verifiedTitle,
        price: verifiedPrice,
        quantity: item.quantity,
        image: verifiedImage,
        isCatalog: false,
      });
    }

    // 4. Calculate authoritative server total
    const verifiedTotal = verifiedOrderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // 5. Prevent duplicate order submissions (within 15 seconds window with same customer phone and total)
    const recentDuplicate = await prisma.order.findFirst({
      where: {
        customerPhone,
        customerAddress,
        total: verifiedTotal,
        date: {
          gte: new Date(Date.now() - 15 * 1000),
        },
      },
      include: {
        items: true,
      },
    });

    if (recentDuplicate) {
      return NextResponse.json(recentDuplicate, { status: 200 });
    }

    // 6. Consistent atomic transaction: decrement stock and create order
    const createdOrder = await prisma.$transaction(async (tx) => {
      // a. Concurrency check and stock decrement for each catalog item
      for (const item of verifiedOrderItems) {
        if (!item.isCatalog) continue;

        const currentProduct = await tx.product.findUnique({
          where: { id: item.productId },
          select: { id: true, title: true, stock: true },
        });

        if (!currentProduct || currentProduct.stock < item.quantity) {
          throw new Error(
            `Stock changed during checkout: insufficient stock for "${currentProduct?.title || item.title}". Available: ${currentProduct?.stock ?? 0}`
          );
        }

        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      // b. Create the Order with all OrderItems
      const order = await tx.order.create({
        data: {
          total: verifiedTotal,
          status: 'PENDING',
          customerName,
          customerPhone,
          customerAddress,
          items: {
            create: verifiedOrderItems.map((item) => ({
              productId: item.productId,
              title: item.title,
              price: item.price,
              quantity: item.quantity,
              image: item.image,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      return order;
    });

    return NextResponse.json(createdOrder, { status: 201 });
  } catch (error: any) {
    console.error('Order creation error:', error);
    return NextResponse.json(
      {
        error: 'Order could not be processed',
        details: error.message || error.toString(),
      },
      { status: 500 }
    );
  }
}
