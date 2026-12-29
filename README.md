# Lupus in Fabula

Sito statico: basta pubblicare questa cartella su un indirizzo `https://`. Non serve un server.

- `index.html`: gioco, regole e schermate.
- `lib/rete.js`: collega i telefoni tramite server MQTT pubblici. I messaggi sono cifrati con la chiave contenuta nel link. L'elenco dei server è in cima al file.
- `lib/mqtt.min.js` (MQTT.js 5.18.1) e `lib/qrcode.js` (qrcode-generator 2.0.4): librerie con licenza MIT.
- `voce/`: frasi registrate con Piper, voce italiana "paola". Se cambi un testo in `index.html`, la frase nuova non ha registrazione e viene saltata.
