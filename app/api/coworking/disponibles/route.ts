import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const ahora = new Date().toISOString();
    const data = await query(`
      SELECT c.* FROM cooworking c
      WHERE c.id_cooworking NOT IN (
        SELECT r.id_cooworking FROM reservas r
        WHERE r.fecha_inicial <= $1 AND r.fecha_final >= $1
      )
      ORDER BY c.id_cooworking ASC
    `, [ahora]);
    return NextResponse.json({ success: true, count: data.length, data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}