require("dotenv").config();
const express = require("express");
const cors = require("cors");
const conexion = require("./db"); // Importamos la conexión creada en db.js
const Resena = require("./mongo"); // Modelo de MongoDB creado en mongo.js
const {subirImagenCloudinary} = require("./cloudinary"); // Servicio de imagen en Cloudinary
 
const app = express();

function mongoEstaDisponible() {
  return Resena.db.readyState === 1;
}

// Middlewares globales
app.use(cors()); // Permitir peticiones desde el frontend

// Aplicamos el limite a 10MB para el envio de imagenes en Base64 haci Cloudinary
app.use(express.json({limit: "10mb"})); // Habilitar la lectura de datos en formato JSON en el cuerpo (req.body)

// Verificar al iniciar que la tabla de "productos" en MySQL tenga la columna imagen_url
conexion.query("SHOW COLUMNS FROM productos LIKE  'imagen_url'", 
  (err, resultados) => {
    if (!err && Array.isArray(resultados) && resultados.length === 0){
      conexion.query(
        "ALTER TABLE productos ADD COLUMN imagen_url VARCHAR(500) DEFAULT NULL",
        (errAlter) => {
          if (!errAlter){
            console.log("columna 'imagen_url' verificada/agregada en la tabla 'productos'");
          }
        }
      );
    }
  }
);






// Ruta de prueba
app.get("/", (req, res) => {
  res.send("Servidor funcionando correctamente");
});

app.get("/health/mongo", (req, res) => {
  res.status(mongoEstaDisponible() ? 200 : 503).json({
    mongodb: mongoEstaDisponible() ? "connected" : "disconnected",
  });
});

// 1. Obtener todos los productos (READ)
app.get("/productos", (req, res) => {
  const sql = "SELECT * FROM productos";

  conexion.query(sql, (error, resultados) => {
    if (error) {
      console.error("Error al consultar:", error);
      return res.status(500).json({ mensaje: "Error al consultar los productos" });
    }
    // Retornamos el array de productos como JSON al cliente
    res.json(resultados);
  });
});





// 2. Crear un nuevo producto (CREATE)
app.post("/productos", async (req, res) => {
  try {
    const { nombre, precio, stock, imagenBase64, imagen_url } = req.body;
      let urlImagenFinal = imagen_url || null;

      // si el usuario selecciono unn archivo de imagen, la subimos a Cloudinary
      if (imagenBase64){
        urlImagenFinal = await subirImagenCloudinary(imagenBase64);
      }

    // Consulta parametrizada con '?' para prevenir inyección SQL
    const sql = "INSERT INTO productos (nombre, precio, stock, imagen_url) VALUES (?, ?, ?, ?)";
    const valores = [nombre, precio, stock, urlImagenFinal];

    conexion.query(sql, valores, (error, resultado) => {
      if (error) {
        console.error("Error al insertar:", error);
        return res.status(500).json({ mensaje: "Error al crear el producto" });
      }

      res.status(201).json({
        mensaje: "Producto creado correctamente",
        id: resultado.insertId,
      });
    });
  } catch (error){
    console.error("Error al subir imagen o crear producto:", error.message);
    res.status(500).json({
      mensaje: error.message || "Error al subir la imagen a Cloudinary",
    })
  }
});





// 3. Actualizar un producto existente (UPDATE)
app.put("/productos/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const { nombre, precio, stock, imagenBase64, imagen_url } = req.body;
    let urlImagenFinal = imagen_url || null;

    // si el usuario escogio  una nueva imagen al editar, la subimos a cloudinary
    if (imagenBase64) {
      urlImagenFinal = await subirImagenCloudinary(imagenBase64)
    }

    const sql = "UPDATE productos SET nombre = ?, precio = ?, stock = ?, imagen_url = COALESCE(?, imagen_url) WHERE id = ?";
    const valores = [nombre, precio, stock, urlImagenFinal, id];

    conexion.query(sql, valores, (error, resultado) => {
      if (error) {
        console.error("Error al actualizar:", error);
        return res.status(500).json({ mensaje: "Error al actualizar el producto" });
      }
      res.json({ 
        mensaje: "Producto actualizado correctamente",
        imagen_url: urlImagenFinal,
       });
    });
  } catch (error) {
    console.error("Error al actualizar producto o imagen:", error.message);
    res.status(500).json({
      mensaje: error.message || "Error al actualizar la imagen en Cloudinary"
    });
  }
});








// 4. Eliminar un producto (DELETE)
app.delete("/productos/:id", (req, res) => {
  const id = req.params.id;
  const sql = "DELETE FROM productos WHERE id = ?";

  conexion.query(sql, [id], (error, resultado) => {
    if (error) {
      console.error("Error al eliminar:", error);
      return res.status(500).json({ mensaje: "Error al eliminar el producto" });
    }
    res.json({ mensaje: "Producto eliminado correctamente" });
  });
});






// =======================================
// CONTACTOS
// =======================================

// 1. Obtener todos los productos (READ)
app.get("/contactos", (req, res) => {
  const sql = "SELECT * FROM contactos";

  conexion.query(sql, (error, resultados) => {
    if (error) {
      console.error("Error al consultar:", error);
      return res.status(500).json({ mensaje: "Error al consultar los mensajes" });
    }
    // Retornamos el array de productos como JSON al cliente
    res.json(resultados);
  });
});


// 2. Crear un nuevo producto (CREATE)
app.post("/contactos", (req, res) => {
  const { nombre, correo, asunto, mensaje } = req.body;

  // Consulta parametrizada con '?' para prevenir inyección SQL
  const sql = "INSERT INTO contactos (nombre, correo, asunto, mensaje, fecha) VALUES (?, ?, ?, ?, CURDATE())";
  const valores = [nombre, correo, asunto, mensaje];

  conexion.query(sql, valores, (error, resultado) => {
    if (error) {
      console.error("Error al insertar:", error);
      return res.status(500).json({ mensaje: "Error al crear el producto" });
    }

    res.status(201).json({
      mensaje: "Producto creado correctamente",
      id: resultado.insertId,
    });
  });
});




// 3. Actualizar un producto existente (UPDATE)
app.put("/contactos/:id", (req, res) => {
  const id = req.params.id;
  const { nombre, correo, asunto, mensaje } = req.body;

  const sql = "UPDATE contactos SET nombre = ?, correo = ?, asunto = ?, mensaje = ?, fecha = CURDATE() WHERE id = ?";
  const valores = [nombre, correo, asunto, mensaje, id];

  conexion.query(sql, valores, (error, resultado) => {
    if (error) {
      console.error("Error al actualizar:", error);
      return res.status(500).json({ mensaje: "Error al actualizar el mensaje" });
    }
    res.json({ mensaje: "Mensaje actualizado correctamente" });
  });
});



// 4. Eliminar un producto (DELETE)
app.delete("/contactos/:id", (req, res) => {
  const id = req.params.id;
  const sql = "DELETE FROM contactos WHERE id = ?";

  conexion.query(sql, [id], (error, resultado) => {
    if (error) {
      console.error("Error al eliminar:", error);
      return res.status(500).json({ mensaje: "Error al eliminar el producto" });
    }
    res.json({ mensaje: "Mensaje eliminado correctamente" });
  });
});


// ========================================================
// RUTAS DE RESEÑAS DE PRODUCTOS (MONGODB . NoSQL)
// ========================================================

// 8. Obtener todas las reseñas (READ)
app.get("/resenas", async(req, res)=> {
  try {
    if (!mongoEstaDisponible()) {
      return res.status(503).json({
        mensaje: "MongoDB no está disponible. Verifica MONGO_URI y el acceso desde Render.",
      });
    }
    const resenas = await Resena.find().sort({ fecha: -1});
    res.json(resenas);
  } catch (error){
    console.error("Error al consultar las reseñas:", error);
    res.status(500).json({mensaje: "Error al consultar las reseñas"});
  }
});


// 9. Crear una nueva reseña (CREATE)
app.post("/resenas", async (req, res)=>{
  try {
    if (!mongoEstaDisponible()) {
      return res.status(503).json({
        mensaje: "MongoDB no está disponible. Verifica MONGO_URI y el acceso desde Render.",
      });
    }
    const {producto, cliente, calificacion, comentario, etiquetas, detalles} = req.body
    
    if (!producto || !cliente || !calificacion || !comentario) {
      return res
      .status(400)
      .json({mensaje: "Producto, cliente, calificacion y comentario son obligatorios"});
    }
    const nuevaResena = new Resena({
      producto,
      cliente,
      calificacion: Number(calificacion),
      comentario,
      etiquetas: Array.isArray(etiquetas)
        ? etiquetas
        : typeof etiquetas === "string"
          ? etiquetas.split(",").map((etiqueta) => etiqueta.trim()).filter(Boolean)
          : [],
      detalles: {
        pros: detalles?.pros || "",
        contras: detalles?.contras || "",
      },
    });
    const resenaGuardada = await nuevaResena.save();

    res.status(201).json({
      mensaje: "Reseña registrada correctamente", 
      id: resenaGuardada._id,
      documento: resenaGuardada,
    });
  } catch (error) {
    console.error("Error al crear reseña", error);
    res.status(500).json({ mensaje: "Error al guardar la reseña "})
  }
});



// 10. Actualziar una reseña existente por si _id (UPDATE)
app.put("/resenas/:id", async (req, res)=> {
  try {
    if (!mongoEstaDisponible()) {
      return res.status(503).json({
        mensaje: "MongoDB no está disponible. Verifica MONGO_URI y el acceso desde Render.",
      });
    }
    const id = req.params.id;
    const  { producto, cliente, calificacion, comentario, etiquetas, detalles} = req.body;
    
    const resernaActualizada = await Resena.findByIdAndUpdate(
      id,
      {
        producto,
        cliente,
        calificacion: Number(calificacion),
        comentario,
        etiquetas: Array.isArray(etiquetas) ? etiquetas: [],
        detalles: {
          pros: detalles?.pros || "",
          contras: detalles?.contras || "",
        },
      },
      {new: true, runValidators: true}
    );
    if (!resernaActualizada) {
      return res.status(404).json({ mensaje: "Reseña no encontrada"});
    }

    res.json({
      mensaje: "Reseña acualizada correctamente",
      documento: resernaActualizada,
    });
  } catch (error){
    console.error("Error al actualizar reseña:", error);
    res.status(500).json({ mensaje: "Erro al actualizar la reseña"});
  }
});




// 11. Eliminar una reseña por su _id (DELETE)
app.delete("/resenas/:id", async (req, res) => {
  try {
    if (!mongoEstaDisponible()) {
      return res.status(503).json({
        mensaje: "MongoDB no está disponible. Verifica MONGO_URI y el acceso desde Render.",
      });
    }
    const id = req.params.id;
    const resenasEliminada = await Resena.findByIdAndDelete(id);

    if(!resenasEliminada) {
      return res.status(404).json({mensaje: "Reseña no encontrada"});
    }
    res.json({mensaje: "Reseña eliminada correctamente"});
  }catch (error) {
    console.error("Error al eliminar reseña: ", error);
    res.status(500).json({mensaje: "Error al eliminar la reseña"});
  }
});





// Iniciar servidor en el puerto 3000
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});




