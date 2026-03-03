@"
USE tienda_db;

-- TABLA PADRE: categorias 
CREATE TABLE IF NOT EXISTS categorias (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,         -- entero
  nombre VARCHAR(80) NOT NULL,                         -- carácter
  descripcion TEXT NULL,                               -- texto
  activa TINYINT(1) NOT NULL DEFAULT 1,                -- booleano
  fecha_creacion DATE NOT NULL,                        -- fecha
  codigo CHAR(5) NOT NULL UNIQUE,                      -- carácter fijo
  orden SMALLINT NOT NULL DEFAULT 1                    -- entero pequeño
);

-- TABLA HIJA: producto con FK a categorias
CREATE TABLE IF NOT EXISTS producto (
  id_producto INT AUTO_INCREMENT PRIMARY KEY,          -- entero
  id_categoria INT NOT NULL,                           -- entero (FK)
  nombre VARCHAR(120) NOT NULL,                        -- carácter
  precio DECIMAL(12,2) NOT NULL,                       -- decimal
  disponible TINYINT(1) NOT NULL DEFAULT 1,            -- booleano
  fecha_registro DATETIME NOT NULL,                    -- fecha/hora
  sku CHAR(10) NOT NULL UNIQUE,                        -- carácter fijo
  CONSTRAINT fk_producto_categoria
    FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);
"@ | docker exec -i mysql-demo mysql -uroot -pRoot123* tienda_db

@"
USE tienda_db;
INSERT INTO categorias (nombre, descripcion, activa, fecha_creacion, codigo, orden)
VALUES
('Bebidas', 'Productos líquidos', 1, '2026-02-27', 'BEB01', 1),
('Snacks', 'Comidas rápidas', 1, '2026-02-27', 'SNK01', 2);
"@ | docker exec -i mysql-demo mysql -uroot -pRoot123* tienda_db

@"
USE tienda_db;
INSERT INTO producto (id_categoria, nombre, precio, disponible, fecha_registro, sku)
VALUES
(1, 'Agua 600ml', 2500.00, 1, NOW(), 'SKU0000001'),
(2, 'Papas BBQ', 4500.50, 1, NOW(), 'SKU0000002');
"@ | docker exec -i mysql-demo mysql -uroot -pRoot123* tienda_db