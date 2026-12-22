# DMS Fighters • QR Arcade

25 vechters, twee telefoons en één groot scherm. Deze versie draait op het lokale netwerk. GitHub bewaart de bestanden. GitHub Pages kan de lokale verbindingsdienst niet uitvoeren.

## Spelen op kantoor

1. Download de repository als ZIP en pak hem uit op de computer bij het scherm.
2. Gebruik het vertrouwde bedrijfsnetwerk. Zet beide telefoons op dezelfde wifi. Het netwerk moet verkeer tussen de apparaten toestaan.
3. Start op macOS via Start.command. Als het uitvoerrecht ontbreekt, open dan Terminal in deze map en voer `zsh Start.command` uit. De starter gebruikt Node.js 20+ of de Node-runtime uit de ChatGPT-app op deze Mac.
4. Klik op Geluid aan op het scherm. Scan links voor P1 en rechts voor P2 met de telefooncamera. Draai de telefoons horizontaal.
5. Kies met de joystick, wissel met Pagina en tik allebei op Klaar. Omhoog springt, omlaag blokkeert. Bij verlies van verbinding pauzeert het spel. Scan de vrije plek opnieuw of herlaad de controller.
6. Stop na het spelen met Ctrl+C in Terminal. Vernieuwen op het grote scherm maakt nieuwe codes en verbreekt de oude sessie.

Andere computers met Node.js kunnen vanuit deze map starten met `node local.mjs 192.168.1.20 8732`. Vervang het voorbeeldadres door het eigen lokale IPv4-adres en open de afgedrukte link op dezelfde computer.

De computer bij het scherm moet tijdens het spelen aanstaan. Geen externe signaleringsdienst of accounts nodig. Het spel accepteert één scherm en twee controllers. De server deelt de controller alleen binnen het lokale subnet. Iedereen op dat subnet die een geldige QR-code ziet kan een vrije plek innemen. Gebruik alleen op vertrouwde wifi, zonder poortdoorsturing. De lokale HTTP-verbinding heeft geen TLS. De game gebruikt een rechtstreeks WebRTC-datakanaal wanneer beschikbaar en valt anders terug op de lokale server.
