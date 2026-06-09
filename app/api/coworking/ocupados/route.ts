import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const hoy = new Date().toISOString().split('T')[0];

    const data = await query(`
  SELECT 
    c.id_cooworking,
    c.nombre_espacio,
    c.tipo,
    c.ubicacion,
    c.capacidad,
    'Ocupado' AS estado,
    r.fecha_inicial,
    r.fecha_final,
    u.nombre AS reservado_por
  FROM cooworking c
  INNER JOIN reservas r 
    ON r.id_cooworking = c.id_cooworking
    AND r.estado NOT IN ('Cancelada', 'Completada')
  INNER JOIN usuarios u 
    ON u.id_usuarios = r.id_usuarios
  ORDER BY r.fecha_inicial ASC
`, []);

    return NextResponse.json({ 
      success: true, 
      ocupados: data.length, 
      data 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}