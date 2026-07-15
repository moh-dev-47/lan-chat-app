const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
const PORT = 5000;

app.use(cors());

let historiqueMessages = [];

function extraireIdentifiant(adresseIP) {
  // Retire le prefixe IPv4-mappe eventuel "::ffff:"
  const ipNettoyee = adresseIP.replace("::ffff:", "");

  // Cas particulier : test en local (loopback IPv4 ou IPv6)
  if (ipNettoyee === "127.0.0.1" || ipNettoyee === "::1") {
    return "PC-local";
  }

  // On decoupe l'IPv4 par points et on prend le dernier segment
  const segments = ipNettoyee.split(".");
  const dernierSegment = segments[segments.length - 1];

  return `PC${dernierSegment}`;
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Serveur Express opérationnel" });
});

app.get("/api/messages", (req, res) => {
  res.json(historiqueMessages);
});

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: { origin: "*" },
});

io.on("connection", (socket) => {
  const ipClient = socket.handshake.address;
  const identifiant = extraireIdentifiant(ipClient);

  console.log(`Nouvelle connexion Socket.io : ${socket.id}`);

  socket.on("message:envoyer", (data) => {
    const { contenu } = data;

    const message = {
      pseudo: identifiant,
      contenu,
      dateEnvoi: new Date().toISOString(),
      ipEmetteur: ipClient,
    };

    historiqueMessages.push(message);

    io.emit("message:recevoir", message);
  });

  socket.on("disconnect", () => {
    console.log(`Déconnexion : ${socket.id}`);
  });
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Serveur démarré sur http://0.0.0.0:${PORT}`);
});
