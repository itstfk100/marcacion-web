import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsistenciaService } from '../../services/asistencia';
import { EmpleadoService } from '../../services/empleado';
import { Planificacion, Turno } from '../../models/asistencia';
import { Empleado } from '../../models/empleado';

@Component({
  selector: 'app-planificaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planificacion.html',
  styleUrl: './planificacion.css'
})
export class Planificaciones implements OnInit {
  private asistenciaService = inject(AsistenciaService);
  private empleadoService = inject(EmpleadoService);
  private cd = inject(ChangeDetectorRef);

  listaPlanificaciones: Planificacion[] = [];
  listaEmpleados: Empleado[] = [];
  listaTurnos: Turno[] = [];
  mostrarModal = false;
  modoEdicion = false;

  // Control de filtro para la barra horizontal inferior
  filtroActual: 'todos' | 'activos' | 'inactivos' = 'todos';

  planSeleccionada: Planificacion = {
    idPlanificacion: 0,
    idEmpleado: 0,
    idTurno: 0,
    fechaInicio: '',
    fechaFin: '',
    estado: true
  };

  ngOnInit(): void {
    this.cargarPlanificaciones();
    this.cargarDatosMaestros();
  }

  cargarPlanificaciones(): void {
    this.asistenciaService.getPlanificaciones().subscribe({
      next: (data: Planificacion[]) => {
        // Forzamos un booleano estricto y ordenamos mostrando vigentes primero
        this.listaPlanificaciones = data
          .map(p => ({ ...p, estado: p.estado !== false }))
          .sort((a, b) => Number(b.estado) - Number(a.estado));
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar planificaciones:', err)
    });
  }

  // Getter dinámico para filtrar las asignaciones en la tabla maestra
  get planificacionesFiltradas(): Planificacion[] {
    if (this.filtroActual === 'activos') {
      return this.listaPlanificaciones.filter(p => p.estado);
    } else if (this.filtroActual === 'inactivos') {
      return this.listaPlanificaciones.filter(p => !p.estado);
    }
    return this.listaPlanificaciones;
  }

  get empleadosDisponibles(): Empleado[] {
    if (this.modoEdicion) {
      return this.listaEmpleados;
    }

    // Si es un nuevo registro, ocultamos a los colaboradores que ya tienen planificaciones vigentes (estado === true)
    return this.listaEmpleados.filter(emp => {
      const tienePlanActivo = this.listaPlanificaciones.some(
        p => p.idEmpleado === emp.idEmpleado && p.estado === true
      );
      return !tienePlanActivo;
    });
  }

  get turnosDisponibles(): Turno[] {
    if (this.modoEdicion) {
      return this.listaTurnos;
    }
    return this.listaTurnos.filter(t => t.estado === true);
  }

  cambiarFiltro(nuevoFiltro: 'todos' | 'activos' | 'inactivos') {
    this.filtroActual = nuevoFiltro;
  }

  cargarDatosMaestros(): void {
    this.empleadoService.listar().subscribe(data => this.listaEmpleados = data);
    this.asistenciaService.getTurnos().subscribe(data => this.listaTurnos = data);
  }

  abrirModalCrear(): void {
    this.planSeleccionada = { idPlanificacion: 0, idEmpleado: 0, idTurno: 0, fechaInicio: '', fechaFin: '', estado: true };
    this.modoEdicion = false;
    this.mostrarModal = true;
  }

  editar(p: Planificacion): void {
    // CORRECCIÓN DE FECHAS: Convierte formatos ISO de la base de datos (con marcas "T00:00:00") a cadenas reconocibles por inputs HTML5
    const formatearFechaHtml5 = (fechaStr: string | undefined | null) => {
      if (!fechaStr) return '';
      return fechaStr.split('T')[0];
    };

    this.planSeleccionada = {
      ...p,
      fechaInicio: formatearFechaHtml5(p.fechaInicio),
      fechaFin: formatearFechaHtml5(p.fechaFin)
    };

    this.modoEdicion = true;
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
  }

  guardar(): void {
    if (!this.planSeleccionada.idEmpleado || !this.planSeleccionada.idTurno || !this.planSeleccionada.fechaInicio) {
      alert('Empleado, Turno e Inicio son obligatorios.');
      return;
    }

    // VALIDACIÓN EXTRALIMITADA: Doble capa de seguridad para evitar duplicados en creación
    if (!this.modoEdicion) {
      const yaTienePlanActivo = this.listaPlanificaciones.some(
        p => p.idEmpleado === Number(this.planSeleccionada.idEmpleado) && p.estado === true
      );

      if (yaTienePlanActivo) {
        const emp = this.listaEmpleados.find(e => e.idEmpleado === Number(this.planSeleccionada.idEmpleado));
        alert(`El colaborador ${emp ? emp.nombres + ' ' + emp.apellidos : ''} ya cuenta con una planificación vigente activa.`);
        return;
      }
    }

    if (this.modoEdicion) {
      this.asistenciaService.editarPlanificacion(this.planSeleccionada.idPlanificacion!, this.planSeleccionada).subscribe({
        next: () => {
          alert('Planificación actualizada con éxito');
          this.mostrarModal = false;
          this.cargarPlanificaciones();
        },
        error: (err) => alert('Error al editar')
      });
    } else {
      this.asistenciaService.crearPlanificacion(this.planSeleccionada).subscribe({
        next: () => {
          alert('Planificación creada con éxito');
          this.mostrarModal = false;
          this.cargarPlanificaciones();
        },
        error: (err) => alert('Error al crear')
      });
    }
  }

  eliminar(id: number): void {
    if (confirm('¿Desactivar esta planificación?')) {
      this.asistenciaService.eliminarPlanificacion(id).subscribe({
        next: () => {
          alert('Asignación inactivada correctamente.');
          this.cargarPlanificaciones();
        },
        error: (err) => alert('Error al desactivar')
      });
    }
  }

  activarPlanificacion(plan: Planificacion): void {
    if (confirm(`¿Desea reactivar la asignación de turno para el colaborador?`)) {

      // VALIDACIÓN AL RE-ACTIVAR: Evita levantar un registro viejo si el usuario ya tiene otro activo actualmente
      const yaTienePlanActivo = this.listaPlanificaciones.some(
        p => p.idEmpleado === plan.idEmpleado && p.estado === true && p.idPlanificacion !== plan.idPlanificacion
      );

      if (yaTienePlanActivo) {
        alert('No se puede reactivar porque este colaborador ya tiene otra asignación vigente activa.');
        return;
      }

      const planReactivada: Planificacion = { ...plan, estado: true };
      this.asistenciaService.editarPlanificacion(plan.idPlanificacion!, planReactivada).subscribe({
        next: () => {
          alert('Asignación reactivada con éxito.');
          this.cargarPlanificaciones();
        },
        error: (err) => alert('Error al reactivar la asignación')
      });
    }
  }
}
