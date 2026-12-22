#!/bin/zsh
cd "${0:A:h}"
nodebin="$(command -v node || echo /Applications/ChatGPT.app/Contents/Resources/node)"
ip="$(ipconfig getifaddr en0 || ipconfig getifaddr en1)"
if [[ -z "$ip" || ! -x "$nodebin" ]]; then echo "Verbind met de bedrijfswifi en controleer of Node.js aanwezig is."; exit 1; fi
echo "DMS Fighters • Sluit dit venster na het spelen. Alleen gebruiken op het vertrouwde bedrijfsnetwerk."
exec "$nodebin" local.mjs "$ip" 8732 --open
