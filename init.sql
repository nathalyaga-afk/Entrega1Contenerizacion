-- CATEGORÍAS BASE
INSERT INTO categorias (nombre, descripcion, activa, fecha_creacion, codigo, orden)
VALUES
('Bebidas', 'Productos líquidos', 1, '2026-02-27', 'BEB01', 1),
('Snacks', 'Comidas rápidas', 1, '2026-02-27', 'SNK01', 2)
ON DUPLICATE KEY UPDATE nombre=VALUES(nombre);
