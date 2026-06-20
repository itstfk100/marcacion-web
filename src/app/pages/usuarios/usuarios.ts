import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UsuarioService } from '../../services/usuario';
import { EmpleadoService } from '../../services/empleado';
import { Usuario, RegistrarUsuarioDto } from '../../models/usuario';
import { Empleado } from '../../models/empleado';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css',
})
export class Usuarios implements OnInit {
  private usuarioService = inject(UsuarioService);
  private empleadoService = inject(EmpleadoService);
  private cd = inject(ChangeDetectorRef);

  listaUsuarios: Usuario[] = [];
  listaEmpleados: Empleado[] = [];

  mostrarModalCrear = false;
  mostrarModalEditar = false;

  // Control de filtro para la barra horizontal inferior
  filtroActual: 'todos' | 'activos' | 'inactivos' = 'todos';

  nuevoUsuario: RegistrarUsuarioDto = {
    idEmpleado: 0,
    usuarioNombre: '',
    clave: '',
    rol: 'Usuario'
  };

  usuarioSeleccionado: Usuario = {
    idUsuario: 0,
    usuarioNombre: '',
    clave: '',
    rol: 'Usuario',
    idEmpleado: 0,
    usuario: ''
  };

  ngOnInit(): void {
    this.cargarUsuarios();
    this.cargarEmpleados();
  }

  cargarUsuarios(): void {
    this.usuarioService.getUsuarios().subscribe({
      next: (data) => {
        // Ordenar para mostrar los accesos activos primero
        this.listaUsuarios = data.sort((a, b) => Number(b.estado) - Number(a.estado));
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar usuarios:', err)
    });
  }

  // Getter para filtrar los usuarios en la plantilla dinámicamente
  get usuariosFiltrados(): Usuario[] {
    if (this.filtroActual === 'activos') {
      return this.listaUsuarios.filter(user => user.estado);
    } else if (this.filtroActual === 'inactivos') {
      return this.listaUsuarios.filter(user => !user.estado);
    }
    return this.listaUsuarios;
  }

  cambiarFiltro(nuevoFiltro: 'todos' | 'activos' | 'inactivos') {
    this.filtroActual = nuevoFiltro;
  }

  cargarEmpleados(): void {
    this.empleadoService.listar().subscribe({
      next: (data) => {
        this.listaEmpleados = data.filter(e => e.estado === true);
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar empleados:', err)
    });
  }

  abrirModalCrear() {
    this.resetFormularioCrear();
    this.mostrarModalCrear = true;
  }

  cerrarModalCrear() {
    this.mostrarModalCrear = false;
  }

  guardarNuevoUsuario() {
    if (this.nuevoUsuario.idEmpleado === 0 || !this.nuevoUsuario.usuarioNombre || !this.nuevoUsuario.clave) {
      alert('Por favor, complete todos los campos.');
      return;
    }

    this.usuarioService.activarUsuario(this.nuevoUsuario).subscribe({
      next: (res) => {
        alert(res);
        this.mostrarModalCrear = false;
        this.cargarUsuarios();
      },
      error: (err) => alert(err.error || 'Error al registrar usuario')
    });
  }

  abrirModalEditar(user: Usuario) {
    this.usuarioSeleccionado = { ...user };
    this.mostrarModalEditar = true;
  }

  cerrarModalEditar() {
    this.mostrarModalEditar = false;
  }

  guardarCambioRol() {
    this.usuarioService.editarUsuario(this.usuarioSeleccionado.idUsuario!, this.usuarioSeleccionado).subscribe({
      next: () => {
        alert('Usuario actualizado con éxito');
        this.mostrarModalEditar = false;
        this.cargarUsuarios();
      },
      error: () => alert('Error al actualizar usuario')
    });
  }

  desactivarUsuario(idUsuario: number) {
    if (confirm('¿Está seguro de que desea desactivar el acceso al sistema para este usuario?')) {
      this.usuarioService.eliminarUsuario(idUsuario).subscribe({
        next: () => {
          alert('Acceso de usuario desactivado.');
          this.cargarUsuarios();
        },
        error: () => alert('Error al desactivar usuario')
      });
    }
  }

  // NUEVA FUNCIÓN: Permite reactivar un acceso desactivado
  reactivarUsuario(user: Usuario) {
    if (confirm(`¿Desea reactivar el acceso al sistema para el usuario ${user.usuarioNombre}?`)) {
      const usuarioReactivado = { ...user, estado: true };
      this.usuarioService.editarUsuario(user.idUsuario!, usuarioReactivado).subscribe({
        next: () => {
          alert('Acceso de usuario reactivado con éxito.');
          this.cargarUsuarios();
        },
        error: () => alert('Error al reactivar usuario')
      });
    }
  }

  resetFormularioCrear() {
    this.nuevoUsuario = {
      idEmpleado: 0,
      usuarioNombre: '',
      clave: '',
      rol: 'Usuario'
    };
  }
}
