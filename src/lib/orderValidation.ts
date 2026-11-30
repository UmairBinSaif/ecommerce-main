export interface OrderValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    items: Array<{
      id: string;
      title: string;
      price: number;
      quantity: number;
      image: string;
    }>;
  };
}

/**
 * Validates customer checkout data and order items server-side.
 */
export function validateOrderInput(data: any): OrderValidationResult {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Request body must be a valid JSON object'] };
  }

  // 1. Customer Name Validation
  const customerName = typeof data.customerName === 'string' ? data.customerName.trim() : '';
  if (!customerName || customerName.length < 2) {
    errors.push('Full name is required (minimum 2 characters)');
  } else if (customerName.length > 100) {
    errors.push('Full name cannot exceed 100 characters');
  }

  // 2. Customer Phone Validation
  const customerPhone = typeof data.customerPhone === 'string' ? data.customerPhone.trim() : '';
  const phoneClean = customerPhone.replace(/[\s\-\(\)]/g, '');
  if (!customerPhone || customerPhone.length < 7) {
    errors.push('A valid contact or WhatsApp number is required (minimum 7 digits)');
  } else if (customerPhone.length > 25) {
    errors.push('Phone number cannot exceed 25 characters');
  } else if (!/^[\+]?[\d]{7,20}$/.test(phoneClean)) {
    errors.push('Phone number contains invalid characters');
  }

  // 3. Customer Address Validation
  const customerAddress = typeof data.customerAddress === 'string' ? data.customerAddress.trim() : '';
  if (!customerAddress || customerAddress.length < 5) {
    errors.push('A complete delivery address is required (minimum 5 characters)');
  } else if (customerAddress.length > 300) {
    errors.push('Delivery address cannot exceed 300 characters');
  }

  // 4. Items Validation
  if (!Array.isArray(data.items) || data.items.length === 0) {
    errors.push('Order must contain at least one item');
    return { valid: false, errors };
  }

  const sanitizedItems: Array<{
    id: string;
    title: string;
    price: number;
    quantity: number;
    image: string;
  }> = [];

  for (let i = 0; i < data.items.length; i++) {
    const item = data.items[i];
    if (!item || typeof item !== 'object') {
      errors.push(`Item at index ${i} is invalid`);
      continue;
    }

    const id = item.id !== undefined && item.id !== null ? item.id.toString().trim() : '';
    if (!id) {
      errors.push(`Item at index ${i} is missing a valid product ID`);
    }

    const title = typeof item.title === 'string' ? item.title.trim() : `Product ${id}`;
    const image = typeof item.image === 'string' && item.image.trim() ? item.image.trim() : '/placeholder.jpg';

    const rawQty = typeof item.quantity === 'number' ? item.quantity : parseInt(item.quantity, 10);
    const quantity = Math.floor(rawQty);
    if (isNaN(quantity) || quantity < 1) {
      errors.push(`Item "${title}" must have a valid quantity of 1 or greater`);
    } else if (quantity > 100) {
      errors.push(`Item "${title}" exceeds maximum order quantity of 100`);
    }

    const price = typeof item.price === 'number' ? item.price : parseFloat(item.price);
    const safePrice = isNaN(price) || price < 0 ? 0 : price;

    sanitizedItems.push({
      id,
      title,
      price: safePrice,
      quantity: quantity || 1,
      image,
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      customerName,
      customerPhone,
      customerAddress,
      items: sanitizedItems,
    },
  };
}

