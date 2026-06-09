const API = 'http://localhost:3000/mascotas';

// ─── POST ────────────────────────────────────────────────────────────────────
async function cargarMascota(event) {
  event.preventDefault();

  // La foto se envía como FormData (no como JSON)
  const formData = new FormData();
  const fotoInput = document.getElementById("foto");

  if (fotoInput.files[0]) {
    formData.append("foto", fotoInput.files[0]);
  }

  formData.append("nombre",     document.getElementById("nombre").value);
  formData.append("tipo",       document.getElementById("tipo").value);
  formData.append("tamanio",    document.getElementById("tamanio").value);
  formData.append("edad",       document.getElementById("edad").value);
  formData.append("energia",    document.getElementById("energia").value);
  formData.append("estado",     document.getElementById("estado").value);
  formData.append("descripcion",document.getElementById("descripcion").value);

  try {
    const res = await fetch(API, {
      method: 'POST',
      body: formData   // Sin Content-Type: el browser lo pone solo con el boundary
    });

    if (!res.ok) throw new Error("Error al guardar");

    alert(" Mascota agregada correctamente");
    document.querySelector("form").reset();
    getMascotas();

  } catch (error) {
    console.error("Error en cargarMascota:", error);
    alert(" No se pudo guardar la mascota");
  }
}

// ─── GET ALL ─────────────────────────────────────────────────────────────────
async function getMascotas() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error("Error al obtener mascotas");

    const mascotas = await res.json();

    const contenedor = document.getElementById("mascotas");
    contenedor.innerHTML = "";

    if (mascotas.length === 0) {
      contenedor.innerHTML = "<p class='sin-mascotas'>No hay mascotas registradas.</p>";
      return;
    }

    mascotas.forEach(m => {
      const card = document.createElement("div");
      card.className = "mascota-card";

      card.innerHTML = `
        <div class="card-foto">
          <img 
            src="${m.foto_url ? m.foto_url : '/views/Estilos/img/sin-foto.png'}" 
            alt="Foto de ${m.nombre}"
          >
        </div>
        <div class="card-info">
          <h3>${m.nombre}</h3>
          <p><span>Tipo:</span> ${m.tipo ?? '—'}</p>
          <p><span>Tamaño:</span> ${m.tamanio ?? '—'}</p>
          <p><span>Edad:</span> ${m.edad ?? '—'} años aprox.</p>
          <p><span>Energía:</span> ${m.energia ?? '—'}</p>
          <p><span>Estado:</span> <em class="estado ${estadoClase(m.estado)}">${m.estado ?? '—'}</em></p>
          <p><span>Descripción:</span> ${m.descripcion ?? '—'}</p>
        </div>
        <div class="card-acciones">
          <button class="btn-editar" onclick="abrirModalEditar(${m.id})">✏️ Editar</button>
          <button class="btn-eliminar" onclick="eliminarMascota(${m.id})">🗑️ Eliminar</button>
        </div>
      `;

      contenedor.appendChild(card);
    });

  } catch (error) {
    console.error("Error en getMascotas:", error);
  }
}

function estadoClase(estado) {
  if (!estado) return '';
  const mapa = {
    'Disponible':    'estado-disponible',
    'En tratamiento':'estado-tratamiento',
    'Adoptado':      'estado-adoptado'
  };
  return mapa[estado] ?? '';
}

// ─── GET ONE (para llenar el modal de edición) ───────────────────────────────
async function abrirModalEditar(id) {
  try {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error("No se encontró la mascota");

    const m = await res.json();

    // Llenar el modal con los datos actuales
    document.getElementById("edit-id").value          = m.id;
    document.getElementById("edit-nombre").value      = m.nombre      ?? '';
    document.getElementById("edit-tipo").value        = m.tipo        ?? '';
    document.getElementById("edit-tamanio").value     = m.tamanio     ?? '';
    document.getElementById("edit-edad").value        = m.edad        ?? '';
    document.getElementById("edit-energia").value     = m.energia     ?? '';
    document.getElementById("edit-estado").value      = m.estado      ?? '';
    document.getElementById("edit-descripcion").value = m.descripcion ?? '';

    document.getElementById("modal-editar").style.display = "flex";

  } catch (error) {
    console.error("Error al obtener mascota:", error);
    alert(" No se pudo cargar la mascota para editar");
  }
}

function cerrarModal() {
  document.getElementById("modal-editar").style.display = "none";
}

// ─── PUT ─────────────────────────────────────────────────────────────────────
async function actualizarMascota(event) {
  event.preventDefault();

  const id = document.getElementById("edit-id").value;

  const formData = new FormData();
  const fotoInput = document.getElementById("edit-foto");

  if (fotoInput && fotoInput.files[0]) {
    formData.append("foto", fotoInput.files[0]);
  }

  formData.append("nombre",      document.getElementById("edit-nombre").value);
  formData.append("tipo",        document.getElementById("edit-tipo").value);
  formData.append("tamanio",     document.getElementById("edit-tamanio").value);
  formData.append("edad",        document.getElementById("edit-edad").value);
  formData.append("energia",     document.getElementById("edit-energia").value);
  formData.append("estado",      document.getElementById("edit-estado").value);
  formData.append("descripcion", document.getElementById("edit-descripcion").value);

  try {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      body: formData
    });

    if (!res.ok) throw new Error("Error al actualizar");

    alert(" Mascota actualizada correctamente");
    cerrarModal();
    getMascotas();

  } catch (error) {
    console.error("Error en actualizarMascota:", error);
    alert(" No se pudo actualizar la mascota");
  }
}

// ─── DELETE ──────────────────────────────────────────────────────────────────
async function eliminarMascota(id) {
  if (!confirm("¿Estás seguro de que querés eliminar esta mascota?")) return;

  try {
    const res = await fetch(`${API}/${id}`, {
      method: 'DELETE'
    });

    if (!res.ok) throw new Error("Error al eliminar");

    alert(" Mascota eliminada");
    getMascotas();

  } catch (error) {
    console.error("Error en eliminarMascota:", error);
    alert(" No se pudo eliminar la mascota");
  }
}

// ─── BUSCAR ──────────────────────────────────────────────────────────────────
async function buscarMascota() {
  const query = document.getElementById("buscarMascota").value.trim().toLowerCase();

  if (!query) {
    getMascotas();
    return;
  }

  try {
    const res = await fetch(API);
    const mascotas = await res.json();

    const filtradas = mascotas.filter(m =>
      m.nombre?.toLowerCase().includes(query) ||
      m.tipo?.toLowerCase().includes(query) ||
      m.estado?.toLowerCase().includes(query)
    );

    const contenedor = document.getElementById("mascotas");
    contenedor.innerHTML = "";

    if (filtradas.length === 0) {
      contenedor.innerHTML = "<p class='sin-mascotas'>No se encontraron mascotas.</p>";
      return;
    }

    filtradas.forEach(m => {
      const card = document.createElement("div");
      card.className = "mascota-card";
      card.innerHTML = `
        <div class="card-foto">
          <img src="${m.foto_url ?? '/views/Estilos/img/sin-foto.png'}" alt="${m.nombre}">
        </div>
        <div class="card-info">
          <h3>${m.nombre}</h3>
          <p><span>Tipo:</span> ${m.tipo ?? '—'}</p>
          <p><span>Estado:</span> <em class="estado ${estadoClase(m.estado)}">${m.estado ?? '—'}</em></p>
        </div>
        <div class="card-acciones">
          <button class="btn-editar" onclick="abrirModalEditar(${m.id})">✏️ Editar</button>
          <button class="btn-eliminar" onclick="eliminarMascota(${m.id})">🗑️ Eliminar</button>
        </div>
      `;
      contenedor.appendChild(card);
    });

  } catch (error) {
    console.error("Error en buscarMascota:", error);
  }
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
window.onload = getMascotas;