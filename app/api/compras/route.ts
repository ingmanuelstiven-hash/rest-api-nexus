import { NextResponse } from 'next/server';
import { pool, query } from '@/lib/db';

export async function POST(request: Request) {
  // Usamos el 'pool' directamente para manejar la transacción manualmente
  const client = await pool.connect();

  try {
    const body = await request.json();
    const { id_usuarios, items } = body; 
    // 'items' debe ser un array: [{id_libreria: 1, cantidad: 2, valor: 65000}, ...]

    if (!id_usuarios || !items || !Array.isArray(items)) {
      return NextResponse.json({ error: 'Datos de compra inválidos' }, { status: 400 });
    }

    // INICIO DE LA TRANSACCIÓN
    await client.query('BEGIN');

    // 1. Crear el registro en la tabla 'compras'
    const compraRes = await client.query(
      'INSERT INTO compras (id_usuarios, fecha_de_compra) VALUES ($1, NOW()) RETURNING id_compras',
      [id_usuarios]
    );
    const id_compras = compraRes.rows[0].id_compras;

    // 2. Procesar cada item
    for (const item of items) {
      const { id_libreria, cantidad, valor } = item;

      // Verificar stock disponible antes de vender
      const stockCheck = await client.query(
        'SELECT stock, nombre FROM libreria WHERE id_libreria = $1 FOR UPDATE',
        [id_libreria] // 'FOR UPDATE' bloquea la fila para evitar que otro compre al mismo tiempo
      );

      if (stockCheck.rows.length === 0) {
        throw new Error(`El producto con ID ${id_libreria} no existe.`);
      }

      const stockActual = stockCheck.rows[0].stock;
      if (stockActual < cantidad) {
        throw new Error(`Stock insuficiente para "${stockCheck.rows[0].nombre}". Disponible: ${stockActual}`);
      }

      // A. Restar el stock en 'libreria'
      await client.query(
        'UPDATE libreria SET stock = stock - $1 WHERE id_libreria = $2',
        [cantidad, id_libreria]
      );

      // B. Insertar en 'd_compras' (Detalle)
      await client.query(
        'INSERT INTO d_compras (id_compras, id_libreria, estado_compra, valor, cantidad) VALUES ($1, $2, $3, $4, $5)',
        [id_compras, id_libreria, 'Procesando', valor, cantidad]
      );
    }

    // SI TODO SALIÓ BIEN, GUARDAMOS CAMBIOS
    await client.query('COMMIT');

    return NextResponse.json({
      message: 'Compra realizada con éxito',
      id_compra: id_compras,
      items_procesados: items.length
    }, { status: 201 });

  } catch (error: any) {
    // SI ALGO FALLÓ, HACEMOS ROLLBACK (deshacemos todo lo de la transacción)
    await client.query('ROLLBACK');
    return NextResponse.json({ error: error.message }, { status: 500 });
  } finally {  
    client.release();
  }
}