(function () {
  const socket = io();
  const list = document.getElementById("services-list");
  App.trackConnection(socket);

  // El servidor envía todos los servicios cada vez que cambia alguno
  socket.on("services:updated", (services) => {
    App.renderServiceList(list, services, {}, "Todavía no hay servicios.");
  });
})();
