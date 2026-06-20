import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsistenciaService } from '../../services/asistencia';
import { Horario, Turno } from '../../models/asistencia'; // Importamos "Turno" directamente sin alias

@Component({
  selector: 'app-turnos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './turnos.html',
  styleUrl: './turnos.css'
})
export class Turnos implements OnInit {
  private asistenciaService = inject(AsistenciaService);
  private cd = inject(ChangeDetectorRef);

  listaTurnos: Turno[] = [];
  listaHorarios: Horario[] = [];
  mostrarModal = false;
  modoEdicion = false;

  // Control de filtro para la barra horizontal inferior
  filtroActual: 'todos' | 'activos' | 'inactivos' = 'todos';

  turnoSeleccionado: Turno = {
    idTurno: 0,
    nombreTurno: '',
    idHorarioLunes: null,
    idHorarioMartes: null,
    idHorarioMiercoles: null,
    idHorarioJueves: null,
    idHorarioViernes: null,
    idHorarioSabado: null,
    idHorarioDomingo: null,
    estado: true
  };

  ngOnInit(): void {
    this.cargarTurnos();
    this.cargarHorarios();
  }

  cargarTurnos(): void {
    this.asistenciaService.getTurnos().subscribe({
      next: (data: Turno[]) => {
        // Mapeamos forzando true por defecto si el campo viene ausente o nulo
        this.listaTurnos = data
          .map(t => ({ ...t, estado: t.estado !== false }))
          .sort((a, b) => Number(b.estado) - Number(a.estado));
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar turnos:', err)
    });
  }

  // Getter dinámico para filtrar los turnos en la tabla
  get turnosFiltrados(): Turno[] {
    if (this.filtroActual === 'activos') {
      return this.listaTurnos.filter(t => t.estado);
    } else if (this.filtroActual === 'inactivos') {
      return this.listaTurnos.filter(t => !t.estado);
    }
    return this.listaTurnos;
  }

  cambiarFiltro(nuevoFiltro: 'todos' | 'activos' | 'inactivos') {
    this.filtroActual = nuevoFiltro;
  }

  cargarHorarios(): void {
    this.asistenciaService.getHorarios().subscribe({
      next: (data) => this.listaHorarios = data,
      error: (err) => console.error('Error al cargar horarios:', err)
    });
  }

  abrirModalCrear(): void {
    this.resetFormulario();
    this.modoEdicion = false;
    this.mostrarModal = true;
  }

  editar(t: Turno): void {
    this.turnoSeleccionado = { ...t };
    this.modoEdicion = true;
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
  }

  guardar(): void {
    if (!this.turnoSeleccionado.nombreTurno) {
      alert('Nombre de turno es obligatorio.');
      return;
    }

    const limpiarId = (v: any) => (v === 'null' || v === null || v === '') ? null : Number(v);

    const payload: Turno = {
      ...this.turnoSeleccionado,
      idHorarioLunes: limpiarId(this.turnoSeleccionado.idHorarioLunes),
      idHorarioMartes: limpiarId(this.turnoSeleccionado.idHorarioMartes),
      idHorarioMiercoles: limpiarId(this.turnoSeleccionado.idHorarioMiercoles),
      idHorarioJueves: limpiarId(this.turnoSeleccionado.idHorarioJueves),
      idHorarioViernes: limpiarId(this.turnoSeleccionado.idHorarioViernes),
      idHorarioSabado: limpiarId(this.turnoSeleccionado.idHorarioSabado),
      idHorarioDomingo: limpiarId(this.turnoSeleccionado.idHorarioDomingo)
    };

    if (this.modoEdicion) {
      this.asistenciaService.editarTurno(payload.idTurno!, payload).subscribe({
        next: () => {
          alert('Turno actualizado');
          this.mostrarModal = false;
          this.cargarTurnos();
        },
        error: (err) => alert('Error al editar')
      });
    } else {
      this.asistenciaService.crearTurno(payload).subscribe({
        next: () => {
          alert('Turno creado');
          this.mostrarModal = false;
          this.cargarTurnos();
        },
        error: (err) => alert('Error al crear')
      });
    }
  }

  eliminar(id: number): void {
    if (confirm('¿Desactivar este turno semanal?')) {
      this.asistenciaService.eliminarTurno(id).subscribe({
        next: () => {
          alert('Turno inactivado con éxito.');
          this.cargarTurnos();
        },
        error: (err) => alert('Error al desactivar')
      });
    }
  }

  // Permite reactivar un esquema de turno inactivo
  activarTurno(turno: Turno): void {
    if (confirm(`¿Desea reactivar el turno semanal "${turno.nombreTurno}"?`)) {
      const turnoReactivado = { ...turno, estado: true };
      this.asistenciaService.editarTurno(turno.idTurno!, turnoReactivado).subscribe({
        next: () => {
          alert('Turno semanal reactivado con éxito.');
          this.cargarTurnos();
        },
        error: (err) => alert('Error al reactivar el turno')
      });
    }
  }

  resetFormulario(): void {
    this.turnoSeleccionado = {
      idTurno: 0,
      nombreTurno: '',
      idHorarioLunes: null,
      idHorarioMartes: null,
      idHorarioMiercoles: null,
      idHorarioJueves: null,
      idHorarioViernes: null,
      idHorarioSabado: null,
      idHorarioDomingo: null,
      estado: true
    };
  }
}
