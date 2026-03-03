const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT || 3000;

const DB_HOST = process.env.DB_HOST || "mysql-demo";
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "Root123*";
const DB_NAME = process.env.DB_NAME || "tienda_db";

let pool;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function initDbWithRetry() {
  for (let attempt = 1; attempt <= 20; attempt++) {
    try {
      pool = await mysql.createPool({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
      });
      await pool.query("SELECT 1");
      console.log("✅ Conectado a MySQL");
      return;
    } catch {
      console.log(`⏳ Esperando MySQL... intento ${attempt}/20`);
      await sleep(1500);
    }
  }
  throw new Error("No fue posible conectar a MySQL");
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// FORMULARIO
app.get("/", async (req, res) => {
  const [cats] = await pool.query(
    "SELECT id_categoria, nombre FROM categorias ORDER BY orden, nombre"
  );

  const options = cats
    .map(
      (c) =>
        `<option value="${c.id_categoria}">${escapeHtml(c.nombre)} (ID ${c.id_categoria})</option>`
    )
    .join("");

  res.send(`
    <html>
      <head><meta charset="utf-8"/><title>Crear Producto</title></head>
      <body style="font-family: Arial; padding: 24px;">
        <h1>Crear producto</h1>

        <form method="POST" action="/guardar-producto">
          <div style="margin-bottom:10px;">
            <label>Categoría:</label><br/>
            <select name="id_categoria" required style="width: 380px; padding:8px;">
              <option value="">-- Seleccione --</option>
              ${options}
            </select>
          </div>

          <div style="margin-bottom:10px;">
            <label>Nombre:</label><br/>
            <input name="nombre" required style="width: 360px; padding:8px;" />
          </div>

          <div style="margin-bottom:10px;">
            <label>Precio:</label><br/>
            <input name="precio" type="number" step="0.01" required style="width: 360px; padding:8px;" />
          </div>

          <div style="margin-bottom:10px;">
            <label>Disponible:</label><br/>
            <select name="disponible" required style="width: 380px; padding:8px;">
              <option value="1">Sí</option>
              <option value="0">No</option>
            </select>
          </div>

          <div style="margin-bottom:10px;">
            <label>SKU:</label><br/>
            <input name="sku" maxlength="10" required style="width: 360px; padding:8px;" />
          </div>

          <button style="padding:10px 16px;">Guardar en BD</button>
        </form>

        <hr style="margin: 18px 0;" />
        <a href="/productos">Ver productos guardados</a> |
        <a href="/categorias">Ver categorías</a>
      </body>
    </html>
  `);
});

// INSERT SOLO EN producto
app.post("/guardar-producto", async (req, res) => {
  try {
    const id_categoria = parseInt(req.body.id_categoria, 10);
    const nombre = (req.body.nombre || "").trim();
    const precio = Number(req.body.precio);
    const disponible = parseInt(req.body.disponible, 10);
    const sku = (req.body.sku || "").trim();

    if (!id_categoria || !nombre || !sku || Number.isNaN(precio)) {
      return res.status(400).send('❌ Datos inválidos. <a href="/">Volver</a>');
    }

    await pool.execute(
      `INSERT INTO producto 
       (id_categoria, nombre, precio, disponible, fecha_registro, sku)
       VALUES (?, ?, ?, ?, NOW(), ?)`,
      [id_categoria, nombre, precio, disponible, sku]
    );

    res.send(`
      <html><body style="font-family: Arial; padding:24px;">
        <h2>✅ Producto guardado correctamente</h2>
        <a href="/">Ingresar otro</a><br/>
        <a href="/productos">Ver productos</a>
      </body></html>
    `);
  } catch (err) {
    console.error(err);
    res.status(500).send("❌ Error guardando producto. Puede ser SKU duplicado.");
  }
});

// LISTAR PRODUCTOS
app.get("/productos", async (req, res) => {
  const [rows] = await pool.query(`
    SELECT p.id_producto, p.nombre, p.precio, p.disponible, p.fecha_registro, p.sku,
           c.nombre AS categoria
    FROM producto p
    JOIN categorias c ON c.id_categoria = p.id_categoria
    ORDER BY p.id_producto DESC
  `);

  const trs = rows.map(r => `
    <tr>
      <td>${r.id_producto}</td>
      <td>${escapeHtml(r.categoria)}</td>
      <td>${escapeHtml(r.nombre)}</td>
      <td>${r.precio}</td>
      <td>${r.disponible ? "Sí" : "No"}</td>
      <td>${escapeHtml(r.sku)}</td>
      <td>${r.fecha_registro ?? ""}</td>
    </tr>
  `).join("");

  res.send(`
    <html>
      <body style="font-family: Arial; padding:24px;">
        <h1>Productos guardados</h1>
        <a href="/">Volver</a>
        <table border="1" cellpadding="6" cellspacing="0" style="margin-top:15px;">
          <tr>
            <th>ID</th><th>Categoría</th><th>Nombre</th>
            <th>Precio</th><th>Disponible</th><th>SKU</th><th>Fecha</th>
          </tr>
          ${trs}
        </table>
      </body>
    </html>
  `);
});

app.get("/categorias", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM categorias ORDER BY orden");

  const trs = rows.map(r => `
    <tr>
      <td>${r.id_categoria}</td>
      <td>${escapeHtml(r.nombre)}</td>
      <td>${escapeHtml(r.codigo)}</td>
    </tr>
  `).join("");

  res.send(`
    <html>
      <body style="font-family: Arial; padding:24px;">
        <h1>Categorías</h1>
        <a href="/">Volver</a>
        <table border="1" cellpadding="6" cellspacing="0" style="margin-top:15px;">
          <tr><th>ID</th><th>Nombre</th><th>Código</th></tr>
          ${trs}
        </table>
      </body>
    </html>
  `);
});

initDbWithRetry()
  .then(() => app.listen(PORT, () => console.log("✅ App escuchando en puerto " + PORT)))
  .catch((err) => {
    console.error("❌ No se pudo conectar a MySQL", err);
    process.exit(1);
  });