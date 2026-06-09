// app/api/coworking/reserva/route.ts
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/coworking/reserva
export async function GET() {
  try {
    const rows = await query(`
      SELECT 
        r.id_reservas, r.fecha_inicial, r.fecha_final,
        r.cooworking_espacio, r.estado,
        r.id_usuarios, r.id_cooworking,
        u.nombre, u.apellido, u.email,
        c.nombre_espacio, c.tipo, c.ubicacion
      FROM reservas r
      JOIN usuarios u ON r.id_usuarios = u.id_usuarios
      JOIN cooworking c ON r.id_cooworking = c.id_cooworking
      ORDER BY r.fecha_inicial DESC
    `);
    return NextResponse.json(rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/coworking/reserva
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id_usuarios, id_cooworking, fecha_inicial, fecha_final } = body;

    if (!id_usuarios || !id_cooworking || !fecha_inicial || !fecha_final) {
      return NextResponse.json(
        { error: 'Faltan campos: id_usuarios, id_cooworking, fecha_inicial, fecha_final' },
        { status: 400 }
      );
    }

    // Verificar que el espacio existe
    const espacios = await query(
      'SELECT id_cooworking, nombre_espacio FROM cooworking WHERE id_cooworking = $1',
      [id_cooworking]
    );
    if (espacios.length === 0) {
      return NextResponse.json({ error: 'Espacio no encontrado' }, { status: 404 });
    }
    const nombre_espacio = espacios[0].nombre_espacio;

    //  Verificar que el usuario existe
    const usuarios = await query(
      'SELECT id_usuarios FROM usuarios WHERE id_usuarios = $1',
      [id_usuarios]
    );
    if (usuarios.length === 0) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    //  validar fechas
    const conflictos = await query(
      `SELECT id_reservas FROM reservas
       WHERE id_cooworking = $1
         AND estado NOT IN ('Cancelada', 'Completada')
         AND fecha_inicial <= $3 AND fecha_final >= $2`,
      [id_cooworking, fecha_inicial, fecha_final]
    );
    if (conflictos.length > 0) {
      return NextResponse.json(
        { error: 'El espacio ya tiene una reserva activa en ese rango de fechas' },
        { status: 409 }
      );
    }

    // 4. crear reserva
    const result = await query(
      `INSERT INTO reservas (fecha_inicial, fecha_final, cooworking_espacio, estado, id_usuarios, id_cooworking)
       VALUES ($1, $2, $3, 'Pendiente', $4, $5)
       RETURNING *`,
      [fecha_inicial, fecha_final, nombre_espacio, id_usuarios, id_cooworking]
    );

    const nuevaReserva = result[0];

    //Respuesta con detalles de la reserva creada
    return NextResponse.json({
      message: 'reserva exitosa',
      fecha_inicio: nuevaReserva.fecha_inicial,
      fecha_final: nuevaReserva.fecha_final,
      detalles: nuevaReserva
    }, { status: 201 });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT y DELETE se mantienen iguales...
export async function PUT(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Se requiere id' }, { status: 400 });
    const { estado } = await request.json();
    const result = await query('UPDATE reservas SET estado = $1 WHERE id_reservas = $2 RETURNING *', [estado, id]);
    if (result.length === 0) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
    return NextResponse.json(result[0]);
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Se requiere id' }, { status: 400 });
    const result = await query('DELETE FROM reservas WHERE id_reservas = $1 RETURNING *', [id]);
    if (result.length === 0) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
    return NextResponse.json({ message: 'Eliminado', reserva: result[0] });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}