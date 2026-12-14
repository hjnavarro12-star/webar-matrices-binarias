/**
 * WebAR: matrices binarias
 * Modelos de datos para el módulo AR
 */

export interface ScheduleEntry {
  day: 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado';
  start_time: string;    // "07:00"
  end_time: string;      // "09:00"
  subject: string;       // "Cálculo I"
  teacher: string;       // "Prof. García"
  teacher_email?: string; // "garcia@unipacifico.edu.co"
  group_name?: string;   // "Grupo A"
  credits?: number;      // 3
}

export interface Room {
  id: number;
  name: string;              // "Salón 201"
  pattern_marker_id: string; // "pattern-201"
  barcode_value: number | null; // legacy
  block: string;             // "Bloque 16"
  capacity?: number;
}

export interface RoomSchedule {
  room: Room;
  schedule: ScheduleEntry[];
}

export type ArState = 'idle' | 'scanning' | 'detected' | 'loading' | 'error';

export interface NearbyRoom {
  pattern_marker_id: string;
  name: string;
  position: number;
}

export interface NearbyResponse {
  current: string;
  floor: number;
  corridor: NearbyRoom[];
  nearby: NearbyRoom[];
}
