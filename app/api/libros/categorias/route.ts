import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const data = await query(`
      SELECT DISTINCT categoria 
      FROM libreria 
      WHERE categoria IS NOT NULL
      ORDER BY categoria ASC
    `);
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}