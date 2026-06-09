import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/libros/top
// Top 10 publicaciones más vendidas (por unidades)
export async function GET() {
  try {
    const rows = await query<{
      id_libreria: number;
      nombre: string;
      tipo: string;
      categoria: string;
      ano: number;
      editorial: string;
      valor: number;
      imagen: string;
      unidades_vendidas: number;
      ingresos_total: number;
    }>(`
      SELECT
        l.id_libreria,
        l.nombre,
        l.tipo,
        l.categoria,
        l.ano,
        l.editorial,
        l.valor,
        l.imagen,
        COALESCE(SUM(dc.cantidad), 0) AS unidades_vendidas,
        COALESCE(SUM(dc.valor * dc.cantidad), 0) AS ingresos_total
      FROM libreria l
      LEFT JOIN d_compras dc
        ON dc.id_libreria = l.id_libreria
      GROUP BY
        l.id_libreria, l.nombre, l.tipo, l.categoria, l.ano, l.editorial, l.valor, l.imagen
      ORDER BY
        unidades_vendidas DESC,
        ingresos_total DESC,
        l.id_libreria ASC
      LIMIT 10
    `);

    return NextResponse.json(rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}