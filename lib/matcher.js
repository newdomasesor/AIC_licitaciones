import clientesConfig from "../config/clientes.json" with { type: "json" };

function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // quita tildes
}

/**
 * Recibe un llamado ({ texto, ... }) y devuelve la lista de nombres de
 * clientes cuyo perfil de rubros hace match con el texto del llamado.
 */
export function clientesQueAplican(llamado) {
  const textoNormalizado = normalizar(llamado.texto);
  const coincidencias = [];

  for (const cliente of clientesConfig.clientes) {
    const rubroEncontrado = cliente.rubros.find((rubro) =>
      textoNormalizado.includes(normalizar(rubro))
    );
    if (rubroEncontrado) {
      coincidencias.push({ nombre: cliente.nombre, rubro: rubroEncontrado });
    }
  }

  return coincidencias;
}
