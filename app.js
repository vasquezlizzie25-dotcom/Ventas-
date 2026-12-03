
const formulario = document.getElementById("formVenta");
const listaVentas = document.getElementById("listaVentas");

const totalVendido = document.getElementById("totalVendido");
const cantidadVentas = document.getElementById("cantidadVentas");
const unidadesVendidas = document.getElementById("unidadesVendidas");
const mensajeVacio = document.getElementById("mensajeVacio");

const CLAVE = "ventas_pro_registros";

let ventas = [];

try {
    const guardadas = JSON.parse(localStorage.getItem(CLAVE) || "[]");

    if (Array.isArray(guardadas)) {
        ventas = guardadas.filter(v =>
            v &&
            typeof v.id === "string" &&
            typeof v.producto === "string" &&
            Number.isFinite(v.precio) &&
            Number.isFinite(v.cantidad) &&
            Number.isFinite(v.total) &&
            Number.isFinite(v.fecha)
        );
    }
} catch (error) {
    console.error("No se pudieron leer las ventas:", error);
}

function guardarVentas() {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(ventas));
    } catch (error) {
        alert("No se pudieron guardar los datos. Revisa el almacenamiento del navegador.");
        console.error(error);
    }
}

function formatoDinero(numero) {
    return "L. " + numero.toFixed(2);
}

function actualizarFecha() {
    const ahora = new Date();

    document.getElementById("fechaActual").textContent =
        ahora.toLocaleDateString("es-HN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

function actualizarSistema() {

    const total = ventas.reduce((suma, venta) => {
        return suma + venta.total;
    }, 0);

    const unidades = ventas.reduce((suma, venta) => {
        return suma + venta.cantidad;
    }, 0);

    totalVendido.textContent = formatoDinero(total);
    cantidadVentas.textContent = ventas.length;
    unidadesVendidas.textContent = unidades;

    listaVentas.innerHTML = "";

    mensajeVacio.style.display =
        ventas.length === 0 ? "block" : "none";

    const ordenadas = [...ventas].sort((a, b) => b.fecha - a.fecha);

    ordenadas.forEach(venta => {

        const fila = document.createElement("tr");

        const fecha = new Date(venta.fecha).toLocaleString("es-HN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

        const datos = [
            { texto: venta.producto, clase: "product-name" },
            { texto: formatoDinero(venta.precio) },
            { texto: venta.cantidad },
            { texto: formatoDinero(venta.total), clase: "total-cell" },
            { texto: fecha }
        ];

        datos.forEach(dato => {
            const celda = document.createElement("td");
            celda.textContent = dato.texto;

            if (dato.clase) {
                celda.className = dato.clase;
            }

            fila.appendChild(celda);
        });

        const celdaAccion = document.createElement("td");
        const boton = document.createElement("button");

        boton.textContent = "Eliminar";
        boton.className = "delete-button";

        boton.addEventListener("click", () => {
            eliminarVenta(venta.id);
        });

        celdaAccion.appendChild(boton);
        fila.appendChild(celdaAccion);

        listaVentas.appendChild(fila);
    });
}

formulario.addEventListener("submit", function(evento) {

    evento.preventDefault();

    const producto = document.getElementById("producto").value.trim();

    const precio = Number(document.getElementById("precio").value);

    const cantidad = Number(document.getElementById("cantidad").value);

    if (
        !producto ||
        !Number.isFinite(precio) ||
        precio <= 0 ||
        !Number.isFinite(cantidad) ||
        !Number.isInteger(cantidad) ||
        cantidad < 1
    ) {
        alert("Por favor, introduce datos válidos.");
        return;
    }

    const total = Math.round(precio * cantidad * 100) / 100;

    const nuevaVenta = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        producto: producto,
        precio: precio,
        cantidad: cantidad,
        total: total,
        fecha: Date.now()
    };

    ventas.push(nuevaVenta);

    guardarVentas();
    actualizarSistema();

    formulario.reset();

    document.getElementById("cantidad").value = 1;

    document.getElementById("producto").focus();
});

function eliminarVenta(id) {

    const confirmar = confirm("¿Estás segura de que quieres eliminar esta venta?");

    if (!confirmar) return;

    ventas = ventas.filter(venta => venta.id !== id);

    guardarVentas();
    actualizarSistema();
}

document.getElementById("exportarCSV").addEventListener("click", () => {

    if (ventas.length === 0) {
        alert("Todavía no hay ventas para descargar.");
        return;
    }

    const filas = [
        ["Producto", "Precio", "Cantidad", "Total", "Fecha"]
    ];

    ventas.forEach(venta => {

        filas.push([
            venta.producto,
            venta.precio.toFixed(2),
            venta.cantidad,
            venta.total.toFixed(2),
            new Date(venta.fecha).toLocaleString("es-HN")
        ]);
    });

    const contenido = filas.map(fila =>
        fila.map(valor =>
            '"' + String(valor).replace(/"/g, '""') + '"'
        ).join(";")
    ).join("\r\n");

    const archivo = new Blob(
        ["\uFEFF" + contenido],
        { type: "text/csv;charset=utf-8;" }
    );

    const enlace = document.createElement("a");
    const url = URL.createObjectURL(archivo);

    enlace.href = url;
    enlace.download = "historial_ventas.csv";

    enlace.click();

    URL.revokeObjectURL(url);
});

// Inicializar el programa
actualizarFecha();
actualizarSistema();

// Registrar el funcionamiento sin conexión
if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .catch(error => console.error("Error del servicio:", error));
    });
}
