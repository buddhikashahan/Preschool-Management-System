import { NextResponse } from 'next/server';
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'documents';

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = path.extname(file.name) || '.file';
    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}${ext}`;

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, filename);
    await writeFile(filePath, buffer);

    const publicUrl = `/uploads/${folder}/${filename}`;

    return NextResponse.json({ success: true, url: publicUrl });
  } catch (error: any) {
    console.error('[API /api/upload POST error]', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const rawUrl = body.url || body.fileUrl;

    if (!rawUrl || typeof rawUrl !== 'string') {
      return NextResponse.json({ success: false, error: 'No URL provided' }, { status: 400 });
    }

    let cleanUrl = rawUrl.split('?')[0];
    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
      try {
        const parsed = new URL(cleanUrl);
        cleanUrl = parsed.pathname;
      } catch {}
    }

    if (!cleanUrl.includes('/uploads/')) {
      return NextResponse.json({ success: true, message: 'Non-local upload URL skipped' });
    }

    const uploadsIndex = cleanUrl.indexOf('/uploads/');
    const relativeUploadPath = cleanUrl.substring(uploadsIndex);

    const relativePath = path.normalize(relativeUploadPath).replace(/^(\.\.[\/\\])+/, '');
    const absolutePath = path.join(process.cwd(), 'public', relativePath);
    const uploadsBase = path.join(process.cwd(), 'public', 'uploads');

    if (!absolutePath.startsWith(uploadsBase)) {
      return NextResponse.json({ success: false, error: 'Invalid file path' }, { status: 400 });
    }

    try {
      await unlink(absolutePath);
      console.log(`[API /api/upload DELETE] Successfully deleted local disk file: ${absolutePath}`);
    } catch (err: any) {
      if (err.code !== 'ENOENT') {
        console.warn(`[API /api/upload DELETE] File deletion notice: ${err.message}`);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[API /api/upload DELETE error]', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
