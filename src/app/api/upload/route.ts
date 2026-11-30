import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { verifyAdminSession } from '@/lib/auth';
import fs from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';

/**
 * POST /api/upload (ADMIN ONLY)
 */
export async function POST(request: Request): Promise<NextResponse> {
  const isAuthorized = await verifyAdminSession(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const filename = searchParams.get('filename');

    if (!filename) {
      return NextResponse.json({ error: 'Filename is missing in query string' }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      console.error('[API] No file found in FormData');
      return NextResponse.json({ error: 'Form data must contain a "file" field' }, { status: 400 });
    }

    console.log(`[API] Processing upload: ${filename} (${file.size} bytes)`);

    const token = process.env.BLOB_READ_WRITE_TOKEN;

    // Production: Use Vercel Blob if token is configured
    if (token) {
      const blob = await put(filename, file, {
        access: 'public',
        token: token,
      });

      console.log(`[API] Success (Vercel Blob): ${blob.url}`);
      return NextResponse.json({ url: blob.url });
    }

    // Local / Self-hosted Fallback: Store securely in public/images/
    console.log('[API] BLOB_READ_WRITE_TOKEN not set. Storing upload in public/images/ directory.');
    const safeFilename = `upload-${Date.now()}-${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const targetDir = path.join(process.cwd(), 'public', 'images');
    const targetPath = path.join(targetDir, safeFilename);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(targetPath, buffer);

    const localUrl = `/images/${safeFilename}`;
    console.log(`[API] Success (Local): ${localUrl}`);
    return NextResponse.json({ url: localUrl });
  } catch (error: any) {
    console.error('[API] Critical Upload Error:', error.message);
    return NextResponse.json(
      {
        error: 'Upload processing failed',
        details: error.message,
      },
      { status: 500 }
    );
  }
}
