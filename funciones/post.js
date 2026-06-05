async function cargarLibro(event) {
  event.preventDefault();

  const libro = {
    titulo: document.getElementById("titulo").value,
    autor: document.getElementById("autor").value,
    stock: Number(document.getElementById("stock").value) || 0
  };

  try {
    const res = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(libro)
    });

    if (!res.ok) throw new Error("Error al guardar");

    alert("Libro agregado");

    document.querySelector("form").reset();

    getLibros();

  } catch (error) {
    console.error(error);
  }
}
