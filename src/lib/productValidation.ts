export interface ProductValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: {
    title: string;
    description: string;
    price: number;
    category: string;
    stock: number;
    image: string;
    isPinned: boolean;
  };
}

export function validateProductData(data: any): ProductValidationResult {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Request body must be a valid JSON object'] };
  }

  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title || title.length < 2) {
    errors.push('Product title must be at least 2 characters long');
  } else if (title.length > 200) {
    errors.push('Product title cannot exceed 200 characters');
  }

  const description = typeof data.description === 'string' ? data.description.trim() : '';
  if (!description) {
    errors.push('Product description is required');
  }

  const price = typeof data.price === 'number' ? data.price : parseFloat(data.price);
  if (isNaN(price) || price <= 0) {
    errors.push('Product price must be a positive number (greater than 0)');
  }

  const category = typeof data.category === 'string' ? data.category.trim() : '';
  if (!category) {
    errors.push('Product category is required');
  } else if (category.length > 100) {
    errors.push('Product category cannot exceed 100 characters');
  }

  const stock = typeof data.stock === 'number' ? Math.floor(data.stock) : parseInt(data.stock, 10);
  if (isNaN(stock) || stock < 0) {
    errors.push('Stock quantity must be a non-negative integer (0 or greater)');
  }

  const image = typeof data.image === 'string' ? data.image.trim() : '';
  if (!image) {
    errors.push('Product image is required');
  }

  const isPinned = Boolean(data.isPinned);

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      title,
      description,
      price,
      category,
      stock,
      image,
      isPinned,
    },
  };
}

