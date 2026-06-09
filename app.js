const express = require('express');
const cors    = require('cors');
const db      = require('./db');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

const app = express();

app.use(cors());
app.use(express.json());

// Servir las fotos subidas como archivos estáticos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── MULTER (manejo de fotos) ─────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir); // crea la carpeta si no existe
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // Nombre único: timestamp + extensión original
    const ext      = path.extname(file.originalname);
    const filename = `mascota_${Date.now()}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    // Solo imágenes
    const permitidos = /jpeg|jpg|png|gif|webp/;
    const esValido   = permitidos.test(path.extname(file.originalname).toLowerCase());
    esValido ? cb(null, true) : cb(new Error('Solo se permiten imágenes'));
  },
  limits: { fileSize: 5 * 1024 * 1024 } // máx 5MB
});

// ─── GET TODAS LAS MASCOTAS ───────────────────────────────────────────────────
app.get('/mascotas', (req, res) => {
  db.query('SELECT * FROM mascotas', (err, resultados) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(resultados);
  });
});

// ─── GET UNA MASCOTA POR ID ───────────────────────────────────────────────────
app.get('/mascotas/:id', (req, res) => {
  const { id } = req.params;

  db.query('SELECT * FROM mascotas WHERE id = ?', [id], (err, resultados) => {
    if (err)                    return res.status(500).json({ error: err.message });
    if (resultados.length === 0) return res.status(404).json({ error: 'Mascota no encontrada' });

    res.json(resultados[0]);
  });
});

// ─── POST CREAR MASCOTA ───────────────────────────────────────────────────────
app.post('/mascotas', upload.single('foto'), (req, res) => {
  const { nombre, tipo, tamanio, edad, energia, estado, descripcion } = req.body;

  // Si se subió foto, armamos la URL; si no, queda null
  const foto_url = req.file ? `/uploads/${req.file.filename}` : null;

  const sql = `
    INSERT INTO mascotas (nombre, tipo, tamanio, edad, descripcion, estado, foto_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  // Nota: "energia" no está en tu tabla según la imagen — guardala en descripcion
  // o agregá la columna. Por ahora la incluimos en descripción si existe.
  const descripcionFinal = energia
    ? `Energía: ${energia}. ${descripcion ?? ''}`
    : (descripcion ?? null);

  const valores = [
    nombre      || null,
    tipo        || null,
    tamanio     || null,
    edad        || null,
    descripcionFinal,
    estado      || 'Disponible',
    foto_url
  ];

  db.query(sql, valores, (err, resultado) => {
    if (err) return res.status(500).json({ error: err.message });

    res.status(201).json({
      mensaje:  'Mascota creada correctamente',
      id:       resultado.insertId,
      foto_url
    });
  });
});

// ─── PUT ACTUALIZAR MASCOTA ───────────────────────────────────────────────────
app.put('/mascotas/:id', upload.single('foto'), (req, res) => {
  const { id } = req.params;
  const { nombre, tipo, tamanio, edad, energia, estado, descripcion } = req.body;

  // Primero buscamos la mascota para saber si tiene foto anterior
  db.query('SELECT foto_url FROM mascotas WHERE id = ?', [id], (err, resultados) => {
    if (err)                    return res.status(500).json({ error: err.message });
    if (resultados.length === 0) return res.status(404).json({ error: 'Mascota no encontrada' });

    const fotoAnterior = resultados[0].foto_url;

    // Si se subió nueva foto, eliminamos la anterior del disco
    let foto_url = fotoAnterior;
    if (req.file) {
      foto_url = `/uploads/${req.file.filename}`;
      if (fotoAnterior) {
        const rutaAnterior = path.join(__dirname, fotoAnterior);
        if (fs.existsSync(rutaAnterior)) fs.unlinkSync(rutaAnterior);
      }
    }

    const descripcionFinal = energia
      ? `Energía: ${energia}. ${descripcion ?? ''}`
      : (descripcion ?? null);

    const sql = `
      UPDATE mascotas
      SET nombre = ?, tipo = ?, tamanio = ?, edad = ?, descripcion = ?, estado = ?, foto_url = ?
      WHERE id = ?
    `;

    const valores = [
      nombre      || null,
      tipo        || null,
      tamanio     || null,
      edad        || null,
      descripcionFinal,
      estado      || null,
      foto_url,
      id
    ];

    db.query(sql, valores, (err) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json({ mensaje: 'Mascota actualizada correctamente', foto_url });
    });
  });
});

// ─── DELETE ELIMINAR MASCOTA ──────────────────────────────────────────────────
app.delete('/mascotas/:id', (req, res) => {
  const { id } = req.params;

  // Primero obtenemos la foto para borrarla del disco
  db.query('SELECT foto_url FROM mascotas WHERE id = ?', [id], (err, resultados) => {
    if (err)                    return res.status(500).json({ error: err.message });
    if (resultados.length === 0) return res.status(404).json({ error: 'Mascota no encontrada' });

    const foto_url = resultados[0].foto_url;

    db.query('DELETE FROM mascotas WHERE id = ?', [id], (err) => {
      if (err) return res.status(500).json({ error: err.message });

      // Borrar la imagen del disco si existe
      if (foto_url) {
        const ruta = path.join(__dirname, foto_url);
        if (fs.existsSync(ruta)) fs.unlinkSync(ruta);
      }

      res.json({ mensaje: 'Mascota eliminada correctamente' });
    });
  });
});

// ─── INICIO ───────────────────────────────────────────────────────────────────
app.listen(3000, () => {
  console.log('Servidor corriendo en http://localhost:3000');
});