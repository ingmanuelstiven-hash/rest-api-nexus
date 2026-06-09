import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const data = await query(
      `SELECT * FROM libreria WHERE id_libreria = $1`,
      [id]
    );
    if (data.length === 0) {
      return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: data[0] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}