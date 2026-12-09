const API_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1" ||
  window.location.protocol === "file:"
    ? "http://localhost:3000"
    : "https://proyecto-bd-7.onrender.com";

const listaResenas = document.getElementById("listaResenas");
const formularioResena = document.getElementById("formularioResena");
const resenaIdInput = document.getElementById("resenaId");
const resenaProductoInput = document.getElementById("resenaProducto");
const resenaClienteInput = document.getElementById("resenaCliente");
const resenaCalificacionInput = document.getElementById("resenaCalificacion");
const resenaEtiquetasInput = document.getElementById("resenaEtiquetas");
const resenaProsInput = document.getElementById("resenasPros");
const resenaContrasInput = document.getElementById("resenasContras");
const resenaComentarioInput = document.getElementById("resenaComentario");
const btnGuardarResena = document.getElementById("btnGuardarResena");
const btnCancelarResena = document.getElementById("btnCancelarResena");
const tituloFormularioResena = document.getElementById("tituloFormularioResena");

let resenasMemoria = [];

function escaparHtml(valor) {
  const elemento = document.createElement("div");
  elemento.textContent = valor ?? "";
  return elemento.innerHTML;
}

async function cargarResenas() {
  if (!listaResenas) return;

  try {
    const respuesta = await fetch(`${API_URL}/resenas`);
    const datos = await respuesta.json().catch(() => null);
    if (!respuesta.ok) {
      throw new Error(datos?.mensaje || `HTTP ${respuesta.status}`);
    }

    const resenas = datos;
    resenasMemoria = Array.isArray(resenas) ? resenas : [];
    listaResenas.innerHTML = "";

    if (resenasMemoria.length === 0) {
      listaResenas.innerHTML =
        "<p style='color: #64748b;'>No hay reseñas registradas todavía.</p>";
      return;
    }

    resenasMemoria.forEach((resena) => {
      const calificacion = Math.min(5, Math.max(1, Number(resena.calificacion) || 1));
      const estrellas = "★".repeat(calificacion) + "☆".repeat(5 - calificacion);
      const fecha = resena.fecha
        ? new Date(resena.fecha).toLocaleString("es-ES", {
            dateStyle: "short",
            timeStyle: "short",
          })
        : "Reciente";
      const etiquetas = Array.isArray(resena.etiquetas)
        ? resena.etiquetas
            .map((tag) => `<span class="etiqueta-mongo">#${escaparHtml(tag)}</span>`)
            .join("")
        : "";

      const tarjeta = document.createElement("div");
      tarjeta.classList.add("tarjeta-resena");
      tarjeta.innerHTML = `
        <div class="resena-encabezado">
          <div>
            <div class="resena-producto">${escaparHtml(resena.producto)}</div>
            <div class="resena-cliente">Por: <strong>${escaparHtml(resena.cliente)}</strong></div>
          </div>
          <div class="resena-estrellas" title="Calificación: ${calificacion} de 5">${estrellas}</div>
        </div>
        <div class="resena-comentario">${escaparHtml(resena.comentario)}</div>
        <div class="resena-detalles">
          ${resena.detalles?.pros ? `<div class="detalle-item detalle-pros"><strong>Pros:</strong> ${escaparHtml(resena.detalles.pros)}</div>` : ""}
          ${resena.detalles?.contras ? `<div class="detalle-item detalle-contras"><strong>Contras:</strong> ${escaparHtml(resena.detalles.contras)}</div>` : ""}
        </div>
        ${etiquetas ? `<div class="resena-etiquetas">${etiquetas}</div>` : ""}
        <div class="resena-footer">
          <span class="resena-meta">Publicado: ${fecha}</span>
          <div class="acciones">
            <button type="button" class="btn-editar" onclick="cargarResenaEnFormulario('${resena._id}')">Editar</button>
            <button type="button" class="btn-eliminar" onclick="eliminarResena('${resena._id}')">Eliminar</button>
          </div>
        </div>
      `;
      listaResenas.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error al cargar las reseñas:", error);
    listaResenas.innerHTML =
      `<p style='color: #dc2626;'>${escaparHtml(error.message || "Error al conectar con el servidor para obtener las reseñas.")}</p>`;
  }
}

function cargarResenaEnFormulario(id) {
  const resena = resenasMemoria.find((item) => item._id === id);
  if (!resena) return;

  resenaIdInput.value = resena._id;
  resenaProductoInput.value = resena.producto;
  resenaClienteInput.value = resena.cliente;
  resenaCalificacionInput.value = String(resena.calificacion);
  resenaEtiquetasInput.value = Array.isArray(resena.etiquetas)
    ? resena.etiquetas.join(", ")
    : "";
  resenaProsInput.value = resena.detalles?.pros || "";
  resenaContrasInput.value = resena.detalles?.contras || "";
  resenaComentarioInput.value = resena.comentario;

  tituloFormularioResena.textContent = "Editar Reseña";
  btnGuardarResena.textContent = "Actualizar Reseña";
  btnCancelarResena.style.display = "block";
  resenaProductoInput.focus();
}

function cancelarEdicionResena() {
  if (!formularioResena) return;
  formularioResena.reset();
  resenaIdInput.value = "";
  tituloFormularioResena.textContent = "Registrar Reseña";
  btnGuardarResena.textContent = "Guardar Reseña";
  btnCancelarResena.style.display = "none";
}

if (btnCancelarResena) {
  btnCancelarResena.addEventListener("click", cancelarEdicionResena);
}

if (formularioResena) {
  formularioResena.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = resenaIdInput.value;
    const datos = {
      producto: resenaProductoInput.value.trim(),
      cliente: resenaClienteInput.value.trim(),
      calificacion: Number(resenaCalificacionInput.value),
      comentario: resenaComentarioInput.value.trim(),
      etiquetas: resenaEtiquetasInput.value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      detalles: {
        pros: resenaProsInput.value.trim(),
        contras: resenaContrasInput.value.trim(),
      },
    };

    try {
      const respuesta = await fetch(
        id ? `${API_URL}/resenas/${id}` : `${API_URL}/resenas`,
        {
          method: id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datos),
        }
      );

      const respuestaJson = await respuesta.json();
      if (!respuesta.ok) {
        alert(respuestaJson.mensaje || "No se pudo guardar la reseña.");
        return;
      }

      cancelarEdicionResena();
      await cargarResenas();
    } catch (error) {
      console.error("Error al guardar la reseña:", error);
      alert("No se pudo guardar la reseña. Verifica que el backend esté activo.");
    }
  });
}

async function eliminarResena(id) {
  if (!confirm("¿Deseas eliminar esta reseña?")) return;

  try {
    const respuesta = await fetch(`${API_URL}/resenas/${id}`, {
      method: "DELETE",
    });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

    if (resenaIdInput.value === id) cancelarEdicionResena();
    await cargarResenas();
  } catch (error) {
    console.error("Error al eliminar la reseña:", error);
    alert("No se pudo eliminar la reseña.");
  }
}

cargarResenas();