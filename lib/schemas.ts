import { z } from 'zod';

// Schema para crear una compra (POST /api/compras)
export const OrderSchema = z.object({
  id_usuarios: z.number().int().positive(),
  items: z.array(z.object({
    id_libreria: z.number().int().positive(),
    cantidad:    z.number().int().positive()
  })).min(1, 'Debe incluir al menos un item')
});

// Schema para crear una reserva (POST /api/coworking/reservations)
export const ReservationSchema = z.object({
  id_usuarios: z.number().int().positive(),
  id_cooworking: z.number().int().positive(),
  fecha_inicial: z.string().datetime({ message: 'Fecha inicial inválida' }),
  fecha_final:   z.string().datetime({ message: 'Fecha final inválida' }),
  cantidad_personas: z.number().int().positive()
}).refine(
  d => new Date(d.fecha_final) > new Date(d.fecha_inicial),
  { message: 'La fecha final debe ser posterior a la inicial' }
);